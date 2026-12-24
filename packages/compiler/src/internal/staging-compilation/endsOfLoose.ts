import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedFrameLoose,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { IPasses } from "./IPasses";
import type { IRootCurves } from "./IRootCurves";
import type { ITimed } from "./ITimed";
import { WORLD } from "./WORLD";
import { lifeOfFrames } from "./lifeOfFrames";
import { movesFrame } from "./movesFrame";
import { placeFinding } from "./placeFinding";
import { rigidFrame } from "./rigidFrame";
import { stagingFinding } from "./stagingFinding";
import { standCurve } from "./standCurve";
import { trackFrames } from "./trackFrames";

/**
 * Prepare the writing of the ends of holds and of ways between loose things.
 *
 * A site on the points of a loose part has the axes that its matter tells, as a link has its own. A frame
 * between others is made of their ends, so what pulls it is shared by them as the simulation finds
 * them. Any other frame that several things make is followed on its finished movement.
 *
 * @param props.moves Whether a part moves by itself.
 * @param props.tell Takes the findings, each at its statement.
 */
export function endsOfLoose(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly interval: IAutoMovieMotionInterval;
  readonly moves: (part: IPart) => boolean;
  readonly tell: IPasses["tell"];
}): IEnds {
  const { timed, pieces, interval, moves } = props;
  const { staging, schedule: { seconds } } = timed;
  const led: ILed[] = [];
  const made: Map<number, IAutoMovieResolvedFrame> = new Map();
  const { prepareCompose } = AutoMovieGeometryRigidTransform;

  /** Write a frame on the points of a loose part. */
  function gather(
    frame: IAutoMovieResolvedFrameLoose,
    inside: IAutoMovieRigidTransform,
  ): IEnd | null {
    const { rig } = staging.bodies[frame.body]!;
    const { on } = rig.rig.sites![frame.site]!;
    if (on.type !== "loose") return null;
    const site: IAutoMovieRigidTransform = {
      position: WORLD.at.position,
      rotation: on.rotation ?? WORLD.at.rotation,
    };
    return {
      type: "points",
      body: frame.body,
      part: rig.sites[frame.site]!.loose,
      at: prepareCompose(prepareCompose(site)(frame.transform))(inside),
      points: Uint32Array.from(on.points, ({ index }) => index),
      weights: Float64Array.from(on.points, ({ weight }) => weight),
    };
  }

  /** Write a frame that one link or the world carries. */
  function fasten(
    { body, link, transform }: IAutoMovieResolvedFrameFixed,
    inside: IAutoMovieRigidTransform,
  ): IEnd {
    const at: IAutoMovieRigidTransform = prepareCompose(transform)(inside);
    if (body !== -1) return { type: "link", body, link, at };
    if (!led.some((one) => one.link === GROUND))
      led.push({
        body: -1, link: GROUND, solid: null, material: null,
        move: { place: standCurve("place", [0, 0, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval) },
      });
    return { type: "link", body: -1, link: GROUND, at };
  }

  /** Write a frame that is made of others, of which something moves by itself. */
  function join(
    statement: number,
    segments: readonly (string | number)[],
    { of, rule }: IAutoMovieResolvedFrameDerived,
    inside: IAutoMovieRigidTransform,
  ): IEnd | null {
    if (rule.type === "offset" && rule.scatter === undefined) {
      const { by, shift } = rule;
      const position = AutoMovieGeometryVector3.add(by.position, {
        x: shift?.x ?? 0,
        y: shift?.y ?? 0,
        z: shift?.z ?? 0,
      });
      return write(
        statement,
        segments,
        of[0]!,
        prepareCompose({ position, rotation: by.rotation })(inside),
      );
    }
    if (rule.type === "between") {
      const members: { readonly end: IEnd; readonly weight: number }[] = [];
      for (const [index, { weight }] of rule.members.entries()) {
        if (weight === 0) continue;
        const end: IEnd | null = write(
          statement,
          segments,
          of[index]!,
          WORLD.at,
        );
        if (end === null) return null;
        members.push({ end, weight });
      }
      return { type: "made", members, at: inside };
    }
    // @todo It waits for an end in the simulation that a rule of another kind makes: one that points at a
    // place, that lies on what is below, that follows the mass of a body, that stays where it was at a
    // moment, or that is drawn beside. Then it is handed over with its rule.
    props.tell(placeFinding(staging, statement, stagingFinding({
      kind: "uncalculated",
      segments,
      value: rule.type,
      expected: "A frame on links, on sites or between such frames",
      reason: `One of its frames is made by the rule "${rule.type}" from something that moves by itself, and the engine does not follow such a frame yet. It holds nothing.`,
      fix: "Name a link, a site or a frame between some of these.",
    })));
    return null;
  }

  /** Write a frame whose movement is finished, though no single link carries it. */
  function follow(
    statement: number,
    frame: IAutoMovieResolvedFrameDerived,
    inside: IAutoMovieRigidTransform,
  ): IEnd | null {
    const life: IAutoMovieMotionInterval | null = lifeOfFrames(
      staging,
      seconds,
      [frame],
      interval,
    );
    if (life === null) return null;
    const track: IAutoMovieStagingResult<readonly IRootCurves[]> = trackFrames({
      timed,
      pieces,
      frames: [frame],
      within: null,
      interval: life,
      name: "The frame of a hold",
      tell: (finding) => props.tell(placeFinding(staging, statement, finding)),
    });
    if (!track.success) {
      track.errors.forEach((error) =>
        props.tell(placeFinding(staging, statement, { ...error, segments: [] })),
      );
      return null;
    }
    const body: number = staging.bodies.length + made.size;
    made.set(body, frame);
    led.push({
      body,
      link: 0,
      solid: null,
      material: null,
      move: track.value[0]!,
    });
    return { type: "link", body, link: 0, at: inside };
  }

  function write(
    statement: number,
    segments: readonly (string | number)[],
    frame: IAutoMovieResolvedFrame,
    inside: IAutoMovieRigidTransform,
  ): IEnd | null {
    if (frame.type === "loose") return gather(frame, inside);
    const rigid: IAutoMovieResolvedFrameFixed | null = rigidFrame(frame);
    if (rigid !== null) return fasten(rigid, inside);
    if (frame.type === "fixed") return fasten(frame, inside);
    return movesFrame(staging, frame, moves)
      ? join(statement, segments, frame, inside)
      : follow(statement, frame, inside);
  }
  return { write, led, made };
}
type IEnd = AutoMoviePhysicsLooseSimulation.IEnd;
type ILed = AutoMoviePhysicsLooseSimulation.ILed;

type IPart = AutoMoviePhysicsLooseSimulation.IPart;

/** The link number of the world. It stands under body -1. */
const GROUND: number = -2;

/** The ends of what holds loose things over some seconds. */
interface IEnds {
  /**
   * Write a frame as an end, with another frame inside it.
   *
   * @param statement Number of the statement that names it.
   * @param segments Where in that statement, from its own fields on.
   * @returns `null` when it cannot be followed, which is told.
   */
  readonly write: (
    statement: number,
    segments: readonly (string | number)[],
    frame: IAutoMovieResolvedFrame,
    inside: IAutoMovieRigidTransform,
  ) => IEnd | null;

  /** The world and frames that no link carries, as far as an end needed them so far. */
  readonly led: readonly ILed[];

  /**
   * The frames that no single link carries, by the number of a body that stands for each among `led`. These
   * numbers follow those of the staging. What such a body receives belongs to the links that make its frame.
   */
  readonly made: ReadonlyMap<number, IAutoMovieResolvedFrame>;
}
