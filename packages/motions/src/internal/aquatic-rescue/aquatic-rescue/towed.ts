import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanTrunkRegion } from "../../trunk-pose/prepareHumanTrunkRegion";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import { partnerOf as aquaticRescuePartnerOf } from "./partnerOf";
import type { ITow } from "./ITow";
import { plan as aquaticRescuePlan } from "./plan";
import { edgeOf as aquaticRescueEdgeOf } from "./edgeOf";
import { prepareAlong as aquaticRescuePrepareAlong } from "./prepareAlong";
import { prepareKey as aquaticPosturePrepareKey } from "../../aquatic-support/aquatic-posture/prepareKey";
import { blend as aquaticPostureBlend } from "../../aquatic-support/aquatic-posture/blend";
import { GRIP as AQUATIC_RESCUE_BOUNDS_GRIP } from "../aquatic-rescue-bounds/GRIP";
import { CLEAR as AQUATIC_RESCUE_BOUNDS_CLEAR } from "../aquatic-rescue-bounds/CLEAR";
import { translate as aquaticPostureTranslate } from "../../aquatic-support/aquatic-posture/translate";

/**
 * The victim: face up, carried along the tow from the rescuer's hold.
 */
export function towed(
  context: AquaticPostureContext,
  water: number,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry } = context;
  aquaticRescuePartnerOf(context);
  const tow: ITow = aquaticRescuePlan(entry.posture.root, aquaticRescueEdgeOf(context));
  const along: ReturnType<typeof aquaticRescuePrepareAlong> = aquaticRescuePrepareAlong(tow);
  const back: IAutoMovieMotionHumanPosture = aquaticPosturePrepareKey(
    entry.posture,
  )(
    prepareExerciseKeyFrom(body)(
      { pitch: -60, neck: 10 },
      { hip: 20, knee: 20, shoulder: 14, raise: 8, elbow: 70 },
    ),
  );
  const lie: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    entry.posture,
    back,
  );
  const sternumAt = prepareHumanTrunkRegion({ body, region: "sternum" });
  const mouthAt = prepareHumanTrunkRegion({ body, region: "mouth" });
  const first = sternumAt(lie(0)).point;
  const settled = lie(1);
  const settledMouth: number = mouthAt(settled).point.y;
  const settledSternum: IAutoMovieVector3 = sternumAt(settled).point;
  const end: number = tow.end;
  return {
    end,
    contacts: [],
    events: [
      { name: "held", time: 0 },
      { name: "arrive", time: end },
    ],
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      t = Math.max(0, Math.min(end, t));
      const settling: boolean = t < AQUATIC_RESCUE_BOUNDS_GRIP;
      const ratio: number = t / AQUATIC_RESCUE_BOUNDS_GRIP;
      const shape = lie(ratio);
      // Leave the distress arm press as the hold closes. The wrists drop
      // before the trunk rolls, then travel with its chest as it reclines.
      const arms = settling ? lie(3 * ratio).joints : shape.joints;
      const shaped: IAutoMovieMotionHumanPosture = {
        ...shape,
        joints: {
          ...shape.joints,
          leftUpperArm: arms.leftUpperArm,
          rightUpperArm: arms.rightUpperArm,
          leftLowerArm: arms.leftLowerArm,
          rightLowerArm: arms.rightLowerArm,
          leftHand: arms.leftHand,
          rightHand: arms.rightHand,
        },
      };
      const where: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        { ...tow.from, y: 0 },
        AutoMovieEngineVector3.scale(tow.toward, along(t)),
      );
      const lift: number =
        water +
        AQUATIC_RESCUE_BOUNDS_CLEAR -
        (settling ? mouthAt(shaped).point.y : settledMouth);
      // The torso tilts about the hold instead of taking the sternum off
      // the planned horizontal tow path. The mouth still sets the height.
      const sternum: IAutoMovieVector3 = settling
        ? sternumAt(shaped).point
        : settledSternum;
      return aquaticPostureTranslate(shaped, {
        x: where.x + first.x - sternum.x,
        y: shaped.root.y + lift,
        z: where.z + first.z - sternum.z,
      });
    },
  };
}
