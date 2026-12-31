import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type {
  AutoMoviePhysicsInfluencePreparing,
  AutoMoviePhysicsLooseSimulation,
} from "@automovie/physics";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { standCurve } from "../curve-writing/standCurve";
import { placeFinding } from "../finding-placing/placeFinding";
import { WORLD } from "../frame-moving/WORLD";
import { isSameFrame } from "../frame-moving/isSameFrame";
import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import { trackStated } from "../frame-moving/trackStated";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { groupsOfMass } from "../mass-leading/groupsOfMass";
import { massesOfLinks } from "../mass-leading/massesOfLinks";
import { framesOfLaw } from "../outside-influence/framesOfLaw";

/**
 * Prepare the writing of the ends of holds and of ways between loose things.
 *
 * An end is written as a frame of a law is, by its rule and with all that bears
 * it, so what pulls it is shared as the simulation finds these. A frame that
 * nothing in the simulation carries comes as a link of its own with its finished
 * movement.
 *
 * @param props.runs What ran in the finished movement.
 * @param props.interval Seconds for which they are written. A common mass has the
 *   same bodies over all of them.
 * @param props.begin Second from which the simulation finds its movement.
 * @param props.moves Whether a part moves by itself.
 * @param props.leads Whether the simulation gets the finished movement of a link.
 * @param props.tell Takes the findings, each at its statement.
 */
export function endsOfLoose(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly runs: IMovement["runs"];
  readonly interval: IAutoMovieMotionInterval;
  readonly begin: number;
  readonly moves: (part: IPart) => boolean;
  readonly leads: (body: number, link: number) => boolean;
  readonly tell: IPasses["tell"];
}): IEnds {
  const { timed, pieces, runs, interval, begin, moves, leads } = props;
  const { staging, schedule: { seconds } } = timed;
  const led: ILed[] = [];
  const known: IFollowed[] = [];
  const moveToBody: Map<IRootCurves, number> = new Map();
  let madeCount: number = 0;
  let hasGround: boolean = false;

  /** Follow a frame that nothing in the simulation carries. */
  function follow(
    frame: IAutoMovieResolvedFrame,
    segments: IPasses.IFinding["segments"],
    tell: IPasses["tell"],
  ): IRootCurves | null {
    const same = known.find((one) => isSameFrame(one.frame, frame));
    if (same !== undefined) return same.move;
    const life: IAutoMovieMotionInterval | null = lifeOfFrames(
      staging,
      seconds,
      [frame],
      interval,
    );
    if (life === null) return null;
    const move: IRootCurves | null = trackStated({
      timed,
      pieces,
      runs,
      frame,
      finds: moves,
      begin,
      interval: life,
      name: "The frame of a hold",
      segments,
      tell,
    });
    if (move !== null) known.push({ frame, move });
    return move;
  }

  /** Give the number of the body that stands for a finished movement. */
  function standFor(move: IRootCurves): number {
    const same: number | undefined = moveToBody.get(move);
    if (same !== undefined) return same;
    const body: number = staging.bodies.length + madeCount++;
    moveToBody.set(move, body);
    led.push({ body, link: 0, solid: null, material: null, move });
    return body;
  }

  /** Give the link that stands for the world. */
  function ground(): number {
    if (!hasGround) {
      hasGround = true;
      led.push({
        body: -1,
        link: GROUND,
        solid: null,
        material: null,
        move: {
          place: standCurve("place", [0, 0, 0], interval),
          attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        },
      });
    }
    return GROUND;
  }

  function endOf(frame: IFrame): IEnd | null {
    switch (frame.type) {
      case "points":
        return frame;
      case "link":
        return frame.body === -1 ? { ...frame, link: ground() } : frame;
      case "moves":
        return {
          type: "link",
          body: standFor(frame.move),
          link: 0,
          at: WORLD.at,
        };
      case "told":
        return null;
      case "made": {
        const { members, rule, at } = frame;
        const [first] = members;
        // A place in a finished movement is a place on what stands for it.
        if (
          rule === undefined &&
          members.length === 1 &&
          first!.frame.type === "moves"
        )
          return {
            type: "link",
            body: standFor(first!.frame.move),
            link: 0,
            at,
          };
        const ends: { readonly end: IEnd; readonly weight: number }[] = [];
        for (const { frame: own, weight } of members) {
          const end: IEnd | null = endOf(own);
          if (end === null) return null;
          ends.push({ end, weight });
        }
        return {
          type: "made",
          members: ends,
          at,
          ...(rule === undefined ? {} : { rule }),
        };
      }
    }
  }

  return {
    led,
    write: (statement, segments, frame, inside) => {
      const tell = (finding: IPasses.IFinding): void =>
        props.tell(placeFinding(staging, statement, finding));
      const written: IFrame | null = framesOfLaw({
        staging,
        finds: (part) =>
          part.body === -1 ||
          moves(part) ||
          (part.link !== null && leads(part.body, part.link)),
        carries: () => false,
        groupOf: (bodies) => [
          ...new Set([
            ...bodies,
            ...groupsOfMass(timed, bodies, interval).flatMap(({ on }) => on),
          ]),
        ],
        weigh: (body) => massesOfLinks(staging, pieces, body, begin, timed.passes.weighRig?.(staging.bodies[body]!.rig).masses),
        track: (one) => follow(one, segments, tell),
      }).bear(frame, inside);
      return written === null ? null : endOf(written);
    },
  };
}
type IEnd = AutoMoviePhysicsLooseSimulation.IEnd;
type IFrame = AutoMoviePhysicsInfluencePreparing.IFrame;
type ILed = AutoMoviePhysicsLooseSimulation.ILed;
type IPart = AutoMoviePhysicsLooseSimulation.IPart;

/** The link number of the world. It stands under body -1. */
const GROUND: number = -2;

/** A frame with its finished movement. */
interface IFollowed {
  readonly frame: IAutoMovieResolvedFrame;
  readonly move: IRootCurves;
}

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

  /**
   * The world and the frames that nothing in the simulation carries, as far as an
   * end needed them so far. The numbers of the bodies that stand for such frames
   * follow those of the staging, and what they receive belongs to nobody.
   */
  readonly led: readonly ILed[];
}
