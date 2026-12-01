import type {
  IAutoMovieMotionHumanConversation,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionTarget,
  IAutoMovieRandom,
} from "@automovie/interface";

import { HumanProxemics } from "../../everyday/internal/HumanProxemics";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanDefaults } from "../AutoMovieMotionHumanDefaults";

/*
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
  const draws: (turn: IAutoMovieMotionHumanConversation.ITurn) => IDraws =
    prepareDraws(props.random, props.subject);
  return props.turns.flatMap(
    (
      turn: IAutoMovieMotionHumanConversation.ITurn,
    ): IAutoMovieMotionHumanGaze.ILayer[] => planTurn(props, turn, draws(turn)),
  );
}

/* Every anchor is nonempty and names one turn. */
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

/*
 * The draws of each turn: an anchored turn's from streams of its own, the
 * others' in order from the participant's stream.
 */
function prepareDraws(
  random: IAutoMovieRandom,
  subject: string,
): (turn: IAutoMovieMotionHumanConversation.ITurn) => IDraws {
  let drawn: number = 0;
  function sequential(): number {
    return random.float(drawn++);
  }
  return (turn: IAutoMovieMotionHumanConversation.ITurn): IDraws => {
    if (turn.anchor === undefined)
      return { duration: sequential, direction: sequential, side: sequential };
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
    };
  };
}

/* One turn's glances on the partner's face and away, until the turn ends. */
function planTurn(
  props: IAutoMovieMotionHumanLook.IGlances,
  turn: IAutoMovieMotionHumanConversation.ITurn,
  draws: IDraws,
): IAutoMovieMotionHumanGaze.ILayer[] {
  // A span must end: its glances are drawn until its end.
  AutoMovieMotionHumanRefusal.Bound.within(
    "turns.to",
    turn.to,
    turn.from,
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
  let from: number = turn.from;
  for (let index: number = 0; from < turn.to; ++index) {
    const on: boolean = index % 2 === 0;
    const target: IAutoMovieMotionTarget = on
      ? face
      : away(
          props.eyes,
          speaking ? aversion(draws.direction(index)) : "diagonal",
          draws.side(index) < 0.5 ? 1 : -1,
        );
    const next: number =
      from -
      (on ? mean.on : mean.away) *
        Math.log(Math.max(1e-12, 1 - draws.duration(index)));

    // If rounding makes a draw shorter than the clock can express, hold the
    // request to the span end to keep its starts strictly ordered.
    const last: boolean = next >= turn.to || next <= from;
    layers.push({
      target,
      from,
      with: "head",
      ...(props.release === true && last ? { to: turn.to } : {}),
    });
    if (last) break;
    from = next;
  }
  return layers;
}

/* Where a speaker's look away goes, by a draw in [0, 1). */
function aversion(share: number): Aversion {
  let sum: number = 0;
  const found: IAversionShare | undefined = AVERSIONS.find(
    (entry: IAversionShare): boolean => {
      sum += entry.share;
      return share < sum;
    },
  );
  return found?.direction ?? "right";
}

/* The point a look away turns to, in the performer's frame. */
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

/* The unit turn, left and up, of a look away. */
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

/* The directions a look away takes. */
type Aversion = "right" | "left" | "down" | "diagonal" | "up";

/* A direction and the share of a speaker's aversions that take it. */
interface IAversionShare {
  direction: Aversion;
  share: number;
}

/* Mean seconds on the partner's face and away from it. */
interface IGlanceMeans {
  on: number;
  away: number;
}

/* One turn's uniform draws in [0, 1), each by the glance's index. */
interface IDraws {
  duration: (index: number) => number;
  direction: (index: number) => number;
  side: (index: number) => number;
}

/* The speaking interviewee's means (Acarturk et al. 2021, Table 3). */
const SPEAKING: IGlanceMeans = { on: 1.82, away: 0.83 };

/* The listening interviewer's means (Acarturk et al. 2021, Table 3). */
const LISTENING: IGlanceMeans = { on: 3.89, away: 0.29 };

/* A speaker's aversions after a look at the face (Table 5). */
const AVERSIONS: readonly IAversionShare[] = [
  { direction: "right", share: 0.39 },
  { direction: "left", share: 0.19 },
  { direction: "down", share: 0.2 },
  { direction: "diagonal", share: 0.19 },
  { direction: "up", share: 0.03 },
];

/*
 * How far ahead a look-away point lies, metres: the personal gap people
 * converse at (Hall 1966), the partner's distance, so the eyes keep the
 * vergence they had on the partner's face.
 */
const AWAY_RANGE: number = HumanProxemics.GAPS.personal;

/*
 * How far an aversion turns the eyes, radians: the eye-in-head eccentricity
 * under which the head stays put. A conversation is a film-wide gaze layer
 * with no action occurrence to override or report a default in.
 */
const EYE_SHARE: number =
  ((AutoMovieMotionHumanDefaults.ENTRIES["gaze.eyeShare"].value as number) *
    Math.PI) /
  180;
