import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { ICrutchStairsFlightClimb } from "./ICrutchStairsFlightClimb";
import type { ICrutchStairsFlightMove } from "./ICrutchStairsFlightMove";
import { crutchStairsFlightLevel } from "./crutchStairsFlightLevel";

/**
 * A crutch's frame at a second.
 *
 *   The crutch is planted at its level, or on its move's path, up first and
 *   then over going up, over first and then down going down, clearing the
 *   nosing by `LIFT`.
 *
 * @param climb The climb.
 * @param start The crutch's staged frame.
 * @returns The reader of the frame, world metres, from the seconds since the
 *   climb's start.
 */
export function prepareCrutchStairsFlightFrameAt(
  climb: ICrutchStairsFlightClimb,
  start: IAutoMovieRigidTransform,
): (t: number) => IAutoMovieRigidTransform {
  const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    ...AutoMovieEngineQuaternion.rotateVector(start.rotation, {
      x: 0,
      y: 0,
      z: 1,
    }),
    y: 0,
  });
  function place(offset: IAutoMovieVector3): IAutoMovieRigidTransform {
    return {
      position: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          start.position,
          AutoMovieEngineVector3.scale(forward, offset.z),
        ),
        AutoMovieEngineVector3.scale(UP, offset.y),
      ),
      rotation: start.rotation,
    };
  }
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function clamp(v: number): number {
    return share(Math.min(1, Math.max(0, v)));
  }
  // Each move's window, its two levels and the frame its crutch rests in
  // after it.
  const legs: readonly ICrutchStairsFlightLeg[] = climb.moves.map((move: ICrutchStairsFlightMove): ICrutchStairsFlightLeg => {
    const a: IAutoMovieVector3 = crutchStairsFlightLevel(climb, move.level);
    const b: IAutoMovieVector3 = crutchStairsFlightLevel(climb, move.level + 1);
    return {
      start: move.start,
      end: move.end,
      duration: move.end - move.start,
      a,
      run: b.z - a.z,
      rested: place(b),
    };
  });
  const planted: IAutoMovieRigidTransform = place(crutchStairsFlightLevel(climb, 0));
  const lift: number = climb.riser + LIFT;
  const holding: ReturnType<
    typeof AutoMovieEngineKeyframeSearch.prepareFirstContaining<ICrutchStairsFlightLeg>
  > = AutoMovieEngineKeyframeSearch.prepareFirstContaining(legs);
  const ended: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      legs.length,
      (index: number): number => legs[index]!.end,
    );
  return (t: number): IAutoMovieRigidTransform => {
    const leg: ICrutchStairsFlightLeg | undefined = holding(t);
    if (leg === undefined) {
      const done: number = ended(t);
      return done === 0 ? planted : legs[done - 1]!.rested;
    }
    const s: number = (t - leg.start) / leg.duration;
    const along: number =
      climb.sign > 0 ? clamp((s - 0.3) / 0.7) : clamp(s / 0.6);
    const rise: number =
      climb.sign > 0
        ? lift * clamp(s / 0.5) - LIFT * clamp((s - 0.6) / 0.4)
        : LIFT * clamp(s / 0.3) - lift * clamp((s - 0.4) / 0.6);
    return place({
      x: 0,
      y: leg.a.y + rise,
      z: leg.a.z + leg.run * along,
    });
  };
}

/**
 * One crutch move: its window, its first level, the run to its second and
 * the frame after it.
 */
interface ICrutchStairsFlightLeg {
  start: number;
  end: number;
  duration: number;
  a: IAutoMovieVector3;
  run: number;
  rested: IAutoMovieRigidTransform;
}

/**
 * World vertical.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * How high a crutch tip clears a nosing as it moves, metres (provisional, as
 * the crutch walk's lift).
 */
const LIFT: number = 0.04;
