import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../../authoring/AutoMovieMotionHumanDefaults";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";
import { prepareHumanGripFingers } from "../../partner-exchange/prepareHumanGripFingers";
import type { IHelmetHandApproach } from "./IHelmetHandApproach";
import { HANDS } from "./prepare-human-helmet-approach/HANDS";
import type { IHelmetApproach } from "./prepare-human-helmet-approach/IHelmetApproach";
import { STILL_FINGERS } from "./prepare-human-helmet-approach/STILL_FINGERS";
import { digitKey } from "./prepare-human-helmet-approach/digitKey";

/** Bind the open side approaches to the same keys as the subsequent grip. */
export function prepareHumanHelmetApproach(
  context: IAutoMovieMotionHumanActionContext,
  frame: IAutoMovieRigidTransform,
  capture: number,
): IHelmetApproach {
  const peak: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "grip.preshapePeak" });
  const setback: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "place.setback" });
  const ready: number = capture * peak.value;
  const pose: typeof context.entry.pose = context.entry.pose;
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body, HANDS)(
    pose,
  );
  const relative: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
    AutoMovieEngineRigidTransform.prepareRelative(frame);
  const point: ReturnType<typeof AutoMovieEngineRigidTransform.prepareLocalPoint> =
    AutoMovieEngineRigidTransform.prepareLocalPoint(frame);
  const down: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(frame.rotation),
    { x: 0, y: -context.body.measure.forearm, z: 0 },
  );
  return { defaults: [peak.use, setback.use], hand };

  function hand(
    side: AutoMovieHumanSide,
    site: IAutoMovieAffordance,
    wrist: IAutoMovieRigidTransform,
  ): IHelmetHandApproach {
    const entry: IAutoMovieRigidTransform = relative(
      AutoMovieEngineRigidTransform.bone(
        bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!,
      ),
    );
    const elbow: IAutoMovieVector3 =
      point(bones[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition);
    const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      site.frame.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const outside: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      wrist.position,
      outward,
      setback.value,
    );
    const entered: ReturnType<ReturnType<typeof prepareHumanGripFingers>> =
      prepareHumanGripFingers(side)(pose);
    const open: ReturnType<typeof HumanHandShape> = HumanHandShape(
      side,
      "flat",
    );
    return {
      keys: [
        {
          type: "stop",
          time: 0,
          pose,
          frame,
          goal: {
            point: entry.position,
            rotation: entry.rotation,
            bend: elbow,
            reach: "exact",
          },
        },
        {
          type: "stop",
          time: ready,
          pose,
          frame,
          goal: {
            point: outside,
            rotation: wrist.rotation,
            bend: AutoMovieEngineVector3.add(outside, down),
            reach: "exact",
          },
        },
      ],
      fingers: (bone, closed): readonly AutoMovieEngineMotionKeyCurve.IVectorKey[] => [
        digitKey(0, entered[bone] ?? STILL_FINGERS),
        digitKey(ready, open[bone] ?? STILL_FINGERS),
        digitKey(capture, closed),
      ],
    };
  }
}
