import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
  type AutoMovieCoreMotionKeyCurve,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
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
  const relative: ReturnType<typeof AutoMovieCoreRigidTransform.prepareRelative> =
    AutoMovieCoreRigidTransform.prepareRelative(frame);
  const point: ReturnType<typeof AutoMovieCoreRigidTransform.prepareLocalPoint> =
    AutoMovieCoreRigidTransform.prepareLocalPoint(frame);
  const down: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(frame.rotation),
    { x: 0, y: -context.body.measure.forearm, z: 0 },
  );
  return { defaults: [peak.use, setback.use], hand };

  function hand(
    side: AutoMovieHumanSide,
    site: IAutoMovieAffordance,
    wrist: IAutoMovieRigidTransform,
  ): IHelmetHandApproach {
    const entry: IAutoMovieRigidTransform = relative(
      AutoMovieCoreRigidTransform.bone(
        bones[AutoMovieCoreBoneIndex[`${side}Hand`]]!,
      ),
    );
    const elbow: IAutoMovieVector3 =
      point(bones[AutoMovieCoreBoneIndex[`${side}LowerArm`]]!.worldPosition);
    const outward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      site.frame.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const outside: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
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
            bend: AutoMovieCoreVector3.add(outside, down),
            reach: "exact",
          },
        },
      ],
      fingers: (
        bone,
        closed,
      ): readonly AutoMovieCoreMotionKeyCurve.IVectorKey[] => [
        digitKey(0, entered[bone] ?? STILL_FINGERS),
        digitKey(ready, open[bone] ?? STILL_FINGERS),
        digitKey(capture, closed),
      ],
    };
  }
}
