import type {
  IAutoMovieMotionHumanConversation,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionTarget,
  IAutoMovieRandom,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { HUMAN_GAPS } from "../approach-placement/HUMAN_GAPS";

/**
 * Where a person in a conversation looks: at the partner's face for seeded
 * glances, away between them, more while listening than while speaking.
 *
 * Acarturk et al. (2021, J Eye Mov Res 14(1):1, mobile eye tracking of mock job
 * interviews) measured both parties (Tables 3 and 5). Both durations are drawn
 * from exponential distributions of the study's means, its standard deviations
 * being about their means. Each aversion turns the gaze by the eyes' own share
 * of a gaze shift (`gaze.eyeShare`, under which the head stays put, Freedman
 * 2008), split evenly between aside and down on a diagonal. A turn boundary
 * starts a new glance at the partner, as speakers look up at the end of their
 * turn (Kendon 1967).
 */
export function planGlances(
  props: IAutoMovieMotionHumanLook.IGlances,
): IAutoMovieMotionHumanGaze.ILayer[] {
  admitAnchors(props.turns);
  return props.turns.reduce(
    (
      planned: IPlanned,
      turn: IAutoMovieMotionHumanConversation.ITurn,
    ): IPlanned => {
      const glances: IPlanned = planTurn(
        props,
        turn,
        drawsOf(props.random, props.subject, turn),
        planned.drawn,
      );
      return {
        layers: [...planned.layers, ...glances.layers],
        drawn: glances.drawn,
      };
    },
    { layers: [], drawn: 0 },
  ).layers;
}

/** Every anchor is nonempty and names one turn. */
function admitAnchors(
  turns: readonly IAutoMovieMotionHumanConversation.ITurn[],
): void {
  const anchors: readonly string[] = turns.flatMap(
    (turn: IAutoMovieMotionHumanConversation.ITurn): string[] =>
      turn.anchor === undefined ? [] : [turn.anchor],
  );
  const refused: string | undefined = anchors.find(
    (anchor: string, i: number): boolean =>
      anchor.length === 0 || anchors.indexOf(anchor) !== i,
  );
  if (refused !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "turns.anchor",
      value: refused,
      reason:
        "a turn anchor must be nonempty and unique within the conversation",
      fix: "give this turn a distinct anchor",
    });
}

/**
 * A turn's draws: an anchored turn's from streams of its own, the others' in
 * order from the participant's stream.
 */
function drawsOf(
  random: IAutoMovieRandom,
  subject: string,
  turn: IAutoMovieMotionHumanConversation.ITurn,
): IDraws {
  if (turn.anchor === undefined) {
    const next = (_index: number, drawn: number): number => random.float(drawn);
    return { duration: next, direction: next, side: next, taken: 1 };
  }
  const stream: IAutoMovieRandom = random.stream(
    "conversation.gaze",
    subject,
    turn.anchor,
  );
  const duration: IAutoMovieRandom = stream.stream("duration");
  const direction: IAutoMovieRandom = stream.stream("direction");
  const side: IAutoMovieRandom = stream.stream("side");
  return {
    duration: (index: number): number => duration.float(index),
    direction: (index: number): number => direction.float(index),
    side: (index: number): number => side.float(index),
    taken: 0,
  };
}

/**
 * One turn's glances on the partner's face and away, until the turn ends, after
 * the draws already taken from the participant's stream.
 */
function planTurn(
  props: IAutoMovieMotionHumanLook.IGlances,
  turn: IAutoMovieMotionHumanConversation.ITurn,
  draws: IDraws,
  before: number,
): IPlanned {
  // A span must end: its glances are drawn until its end.
  AutoMovieMotionHumanRefusal.Bound.within(
    "turns.end",
    turn.end,
    turn.start,
    Infinity,
    "s",
    "both",
  );
  const speaking: boolean = turn.speaker === props.subject;
  const mean: IGlanceMeans = speaking ? SPEAKING : LISTENING;
  const face: IAutoMovieMotionTarget = {
    kind: "person",
    subject: props.partner(turn),
    region: "face",
  };
  const layers: IAutoMovieMotionHumanGaze.ILayer[] = [];
  const end: number = turn.end;
  let start: number = turn.start;
  let drawn: number = before;
  for (let index: number = 0; start < end; ++index) {
    const on: boolean = index % 2 === 0;
    // A look away draws its direction where it has several, then its side; a
    // glance draws its length last.
    const sideAt: number = drawn + (!on && speaking ? draws.taken : 0);
    const durationAt: number = sideAt + (on ? 0 : draws.taken);
    const target: IAutoMovieMotionTarget = on
      ? face
      : away(
          props.eyes,
          speaking ? drawAversion(draws.direction(index, drawn)) : "diagonal",
          draws.side(index, sideAt) < 0.5 ? 1 : -1,
        );
    const next: number =
      start -
      (on ? mean.on : mean.away) *
        Math.log(Math.max(1e-12, 1 - draws.duration(index, durationAt)));
    drawn = durationAt + draws.taken;

    // If rounding makes a draw shorter than the clock can express, hold the
    // request to the span end to keep its starts strictly ordered.
    const last: boolean = next >= end || next <= start;
    layers.push({
      target,
      start,
      with: "head",
      ...(props.release === true && last ? { end } : {}),
    });
    if (last) break;
    start = next;
  }
  return { layers, drawn };
}

/**
 * Where a speaker's look away goes, by a draw in [0, 1): the first aversion
 * whose summed share passes the draw.
 */
function drawAversion(draw: number): Aversion {
  for (const [direction, upTo] of AVERSION_BOUNDS)
    if (draw < upTo) return direction;
  return "right";
}

/** The point a look away turns to, in the performer's frame. */
function away(
  eyes: number,
  direction: Aversion,
  side: number,
): IAutoMovieMotionTarget {
  const [left, up]: readonly [number, number] = turned(direction, side);
  return {
    kind: "point",
    at: {
      x: AWAY_RANGE * Math.sin(EYE_SHARE) * left,
      y: eyes + AWAY_RANGE * Math.sin(EYE_SHARE) * up,
      z: AWAY_RANGE * Math.cos(EYE_SHARE),
    },
    frame: "performer",
  };
}

/** The unit turn, left and up, of a look away. */
function turned(direction: Aversion, side: number): readonly [number, number] {
  switch (direction) {
    case "right":
      return [-1, 0];
    case "left":
      return [1, 0];
    case "down":
      return [0, -1];
    case "up":
      return [0, 1];
    case "diagonal":
      return [side * Math.SQRT1_2, -Math.SQRT1_2];
  }
}

/** The directions a look away takes. */
type Aversion = "right" | "left" | "down" | "diagonal" | "up";

/** Glances in order, and the draws taken from the participant's stream. */
interface IPlanned {
  layers: IAutoMovieMotionHumanGaze.ILayer[];
  drawn: number;
}

/** Mean seconds on the partner's face and away from it. */
interface IGlanceMeans {
  on: number;
  away: number;
}

/**
 * One turn's uniform draws in [0, 1), each by the glance's index and the draws
 * taken before it.
 */
interface IDraws {
  duration: (index: number, drawn: number) => number;
  direction: (index: number, drawn: number) => number;
  side: (index: number, drawn: number) => number;

  /** What one draw takes from the participant's stream. */
  taken: number;
}

/** The speaking interviewee's means (Acarturk et al. 2021, Table 3). */
const SPEAKING: IGlanceMeans = { on: 1.82, away: 0.83 };

/** The listening interviewer's means (Acarturk et al. 2021, Table 3). */
const LISTENING: IGlanceMeans = { on: 3.89, away: 0.29 };

/**
 * A speaker's aversions after a look at the face, each with its share of the
 * looks away (Acarturk et al. 2021, Table 5), in the order a draw reads them.
 */
const AVERSION_SHARES: readonly (readonly [Aversion, number])[] = [
  ["right", 0.39],
  ["left", 0.19],
  ["down", 0.2],
  ["diagonal", 0.19],
  ["up", 0.03],
];

/**
 * Each aversion with the shares summed in order up to its own, the bound a
 * draw stays under, summed once.
 */
const AVERSION_BOUNDS: readonly (readonly [Aversion, number])[] =
  AVERSION_SHARES.reduce(
    (
      bounds: (readonly [Aversion, number])[],
      [direction, share]: readonly [Aversion, number],
    ): (readonly [Aversion, number])[] => [
      ...bounds,
      [direction, (bounds.at(-1)?.[1] ?? 0) + share],
    ],
    [],
  );

/**
 * How far ahead a look-away point lies, metres: the personal gap people
 * converse at (Hall 1966), the partner's distance, so the eyes keep the
 * vergence they had on the partner's face.
 */
const AWAY_RANGE: number = HUMAN_GAPS.personal;

/**
 * How far an aversion turns the eyes, radians: the eye-in-head eccentricity
 * under which the head stays put. A conversation is a film-wide gaze layer
 * with no action occurrence to override or report a default in.
 */
const EYE_SHARE: number =
  ((AutoMovieMotionHumanDefaults.ENTRIES["gaze.eyeShare"].value as number) *
    Math.PI) /
  180;
