import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { holdingRelations } from "../statement-measuring/holdingRelations";
import type { IMovingPlace } from "./IMovingPlace";
import type { IPlaceState } from "./IPlaceState";
import { curveKnots } from "./curveKnots";
import { frameLeaves } from "./frameLeaves";
import { joinedRelations } from "./joinedRelations";
import { poseBody } from "./poseBody";
import { readsMass } from "./readsMass";

/** The movement that is laid already. */
interface IGround {
  readonly staging: IAutoMovieResolvedStaging;
  readonly schedule: IAutoMovieResolvedSchedule;

  /** Curves of every body that the frame reads. */
  readonly pieces: readonly IAutoMovieResolvedPieces[];
}

/**
 * Follow any frame through a movement that is laid already.
 *
 * It is read in the world with its velocity, by the service that says what a frame means.
 * What stays from another moment is read there. This movement is the one of the bases, so a
 * frame that asks for the bases alone is the frame that it names.
 */
export function movingFrame(ground: IGround, named: IAutoMovieResolvedFrame): IMovingPlace {
  const { staging, schedule, pieces } = ground;
  const frame: IAutoMovieResolvedFrame | string = withoutBases(named);
  if (typeof frame === "string") return { read: (): string => frame, knots: [] };
  const kept: AutoMovieKinematicsFrameReading.IKept[] | string = keepFrames(ground, frame);
  if (typeof kept === "string") return { read: (): string => kept, knots: [] };

  const bodies: ReadonlySet<number> = new Set(frameLeaves(staging, joinedRelations(staging), frame).map(({ body }): number => body));
  return {
    knots: pieces
      .filter(({ body }: IAutoMovieResolvedPieces): boolean => bodies.has(body))
      .flatMap(({ place, attitude, coordinates }: IAutoMovieResolvedPieces): number[] =>
        [place, attitude, ...coordinates].flatMap((curve): number[] => (curve === null ? [] : curveKnots(curve)))),
    read: (second: number, side: AutoMovieCompilerSide): IPlaceState | string => {
      const mass: boolean = readsMass(frame);
      const relations = mass ? holdingRelations(staging, schedule.seconds, second, side) : [];
      const links: (AutoMovieKinematicsTreeSweep.ISweep | null)[] = staging.bodies.map((): null => null);
      const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
      for (const { body } of frameLeaves(staging, relations, frame)) {
        if (body < 0 || links[body] !== null) continue;
        const pose: IAutoMovieResolvedPose.IBody | string = poseBody(staging, pieces, body, second, side, seen);
        if (typeof pose === "string") return pose;
        const swept = AutoMovieKinematicsTreeSweep.sweep({ rig: staging.bodies[body]!.rig, pose, want: { velocities: true, mass } });
        if (!swept.success) return swept.errors[0]!.reason;
        links[body] = swept.value;
      }
      const placed = AutoMovieKinematicsFrameReading.place({ bodies: staging.bodies, relations, loose: [], frames: [frame], links, bases: null, kept });
      if (!placed.success) return placed.errors[0]!.reason;
      const { at, velocity }: AutoMovieKinematicsFrameReading.IPlaced = placed.value[0]!;
      return velocity === null ? "How fast the frame moves is not known." : { at, velocity };
    },
  };
}

/** Name the frame that a base alone gives by itself, or say why it has none here. */
function withoutBases(frame: IAutoMovieResolvedFrame): IAutoMovieResolvedFrame | string {
  if (frame.type !== "derived") return frame;
  if (frame.rule.type === "base")
    return frame.rule.without === undefined ? withoutBases(frame.of[0]!) : `The frame is read from the movement without ${frame.rule.without.join(", ")}, which is known only behind the bases.`;
  const of: IAutoMovieResolvedFrame[] = [];
  for (const one of frame.of) {
    const plain: IAutoMovieResolvedFrame | string = withoutBases(one);
    if (typeof plain === "string") return plain;
    of.push(plain);
  }
  return { ...frame, of };
}

/** Read each frame that stays where it was, at its own moment. */
function keepFrames(ground: IGround, frame: IAutoMovieResolvedFrame): AutoMovieKinematicsFrameReading.IKept[] | string {
  const kept: AutoMovieKinematicsFrameReading.IKept[] = [];
  for (const one of heldFrames(frame)) {
    const second: number | undefined = ground.schedule.seconds[one.moment];
    if (second === undefined || Number.isNaN(second)) return "The frame stays where it was at a moment that never comes.";
    const before: IPlaceState | string = movingFrame(ground, one.of[0]!).read(second, "right");
    if (typeof before === "string") return before;
    kept.push({ frame: one, at: before.at });
  }
  return kept;
}

function heldFrames(frame: IAutoMovieResolvedFrame): readonly IAutoMovieResolvedFrameDerived[] {
  if (frame.type !== "derived") return [];
  return frame.rule.type === "held" ? [frame] : frame.of.flatMap(heldFrames);
}
