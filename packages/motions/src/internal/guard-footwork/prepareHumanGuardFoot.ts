import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { IHumanGuardFoot } from "./IHumanGuardFoot";
import { prepareHumanFootSwing } from "../foot-support/prepareHumanFootSwing";
import { prepareSwingAnkle } from "../action-preparation/prepareSwingAnkle";
import type { IHumanLegKey } from "../prepared-tracks/IHumanLegKey";
import { prepareHumanPathKeys } from "../prepared-tracks/prepareHumanPathKeys";
import type { IHumanPathKey } from "../prepared-tracks/IHumanPathKey";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import {
  prepareReadPreparedVector,
} from "../prepared-track-sampling/prepareReadPreparedVector";
import {
  prepareReadPreparedRotation,
} from "../prepared-track-sampling/prepareReadPreparedRotation";
import {
  preparePlacePreparedBone,
} from "../prepared-track-sampling/preparePlacePreparedBone";
import { prepareHumanLegTrack } from "../prepared-tracks/prepareHumanLegTrack";
import { AutoMovieEngineRigidTransform } from "@automovie/engine";

/** Prepare the named foot's planted and swinging phases. */
export function prepareHumanGuardFoot(
  context: IAutoMovieMotionHumanActionContext,
  { side, leaves, lands, step }: IHumanGuardFoot,
  root: IAutoMovieMotionHumanPreparedRoot,
  clearance: number,
): IAutoMovieMotionHumanPreparedTrack {
  const swing: ReturnType<typeof prepareHumanFootSwing> | undefined =
    step === undefined
      ? undefined
      : prepareHumanFootSwing(context.body, side, leaves, lands, clearance);
  const range: ReturnType<typeof prepareSwingAnkle> = prepareSwingAnkle(
    context,
    side,
    root,
  );
  const stops: number[] = [root.start];
  if (step !== undefined && step.start > root.start) stops.push(step.start);
  if (step !== undefined) stops.push(step.end);
  if (root.end > stops.at(-1)!) stops.push(root.end);
  const keys: readonly IHumanLegKey[] = prepareHumanPathKeys(
    (time: number): IAutoMovieRigidTransform => {
      const foot: IAutoMovieMotionHumanFoot.IPlacement =
        step === undefined || time <= step.start
          ? leaves
          : time >= step.end
            ? lands
            : range(swing!((time - step.start) / (step.end - step.start)), time, step);
      return { position: foot.ankle, rotation: foot.rotation };
    },
    stops,
  ).map(
    ({ type, time, point, rotation }: IHumanPathKey): IHumanLegKey => ({
      type,
      time,
      ankle: point,
      rotation,
    }),
  );
  const position: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: keys.map(
      ({ type, time, ankle }: IHumanLegKey): AutoMovieEngineMotionKeyCurve.IVectorKey =>
        ({ type, time, value: ankle }),
    ),
  });
  const rotation: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "rotation",
    keys: keys.map(
      ({ type, time, rotation }: IHumanLegKey): AutoMovieEngineMotionKeyCurve.IRotationKey =>
        ({ type, time, value: rotation }),
    ),
  });
  const readRoot: ReturnType<typeof prepareReadPreparedVector> =
    prepareReadPreparedVector(root.position);
  const readHeading: ReturnType<typeof prepareReadPreparedRotation> =
    prepareReadPreparedRotation(root.rotation);
  const parent: IAutoMovieRigidTransform = preparePlacePreparedBone(
    context.body,
    context.body.chains[`${side}Leg`]!.parent!,
  )({
    ...context.entry.posture,
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
  });
  return prepareHumanLegTrack(
    context,
    { side, keys, start: root.start, end: root.end },
    {
      position,
      rotation,
      parent: (time: number): IAutoMovieRigidTransform =>
        AutoMovieEngineRigidTransform.prepareCompose({
          position: readRoot(time),
          rotation: readHeading(time),
        })(parent),
    },
  );
}
