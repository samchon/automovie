import { AutoMovieEngineVector3, AutoMovieEngineRigidTransform, AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieVector3, IAutoMovieRigidTransform, IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { placeHumanKeys } from "../prepared-tracks/placeHumanKeys";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import type { IHumanLimbBeneathGoal } from "../reach-placement/IHumanLimbBeneathGoal";
import { prepareHumanNaturalBend } from "../body-kinematics/prepareHumanNaturalBend";

import type { IHeld } from "./IHeld";
import type { IGiven } from "./IGiven";
import type { IGiveSample } from "./IGiveSample";

/**
 * Prepare the displaced goal in its holding frame. Its position curve can
 * refine the response without fitting the arm again between its landmarks.
 */
export function prepareGiven(
  context: IAutoMovieMotionHumanActionContext,
  hand: IHeld,
  shiftAt: (t: number) => IAutoMovieVector3,
): IGiven {
  const hanging: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
    context.body,
    hand.side,
  )(context.entry.posture);
  const natural: (wrist: IAutoMovieVector3) => IAutoMovieVector3 | null =
    prepareHumanNaturalBend(context, hand.side);
  const samples: Map<number, IGiveSample> = new Map();
  function at(t: number): IGiveSample {
    const prepared: IGiveSample | undefined = samples.get(t);
    if (prepared !== undefined) return prepared;
    const held: IHumanLimbBeneathGoal = hand.beneath.goal(t);
    const shift: IAutoMovieVector3 = shiftAt(t);
    const sample: IGiveSample = {
      held,
      shift,
      point: AutoMovieEngineVector3.add(
        held.point,
        held.frame === undefined
          ? shift
          : AutoMovieEngineRigidTransform.prepareLocalDirection(held.frame)(
              shift,
            ),
      ),
    };
    samples.set(t, sample);
    return sample;
  }
  return {
    key(t: number, first: boolean): IHumanLimbKey {
      const { held, point, shift }: IGiveSample = at(t);
      const frame: IAutoMovieRigidTransform | undefined = held.frame;
      // A catch declares no pole of its own at a singular natural bend.
      const bend: IAutoMovieVector3 =
        natural(AutoMovieEngineVector3.add(held.world, shift)) ?? hanging;
      return {
        type: first ? "pass" : "stop",
        time: t,
        goal: {
          point,
          rotation: held.rotation,
          bend:
            frame === undefined
              ? bend
              : AutoMovieEngineRigidTransform.prepareLocalPoint(frame)(bend),
        },
        pose: context.entry.pose,
        ...(frame === undefined ? {} : { frame }),
      };
    },
    position(
      times: readonly number[],
      end: number,
    ): IAutoMovieMotionHumanPreparedCurve {
      const stops: ReadonlySet<number> = new Set([...times.slice(1), end]);
      let curve!: IAutoMovieMotionHumanPreparedCurve;
      placeHumanKeys({
        times: times.at(-1) === end ? times : [...times, end],
        error: (keys: readonly number[]): ((t: number) => number) => {
          curve = prepareHumanCurve({
            type: "vector",
            keys: keys.map(
              (time: number): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
                type: stops.has(time) ? "stop" : "pass",
                time,
                value: at(time).point,
              }),
            ),
          });
          const read: (t: number) => IAutoMovieVector3 =
            prepareReadPreparedVector(curve);
          return (t: number): number =>
            AutoMovieEngineVector3.distance(read(t), at(t).point) /
            AutoMovieEngineFilmTolerance.REFINEMENT;
        },
      });
      return curve;
    },
  };
}
