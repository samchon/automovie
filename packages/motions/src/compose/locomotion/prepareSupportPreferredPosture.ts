import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersLowest } from "../../internal/collider-placement/bounds/prepareHumanCollidersLowest";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import type { ISupportContactPlaced } from "../../internal/support-contacts/ISupportContactPlaced";
import type { ISupportContactStance } from "../../internal/support-contacts/ISupportContactStance";
import type { SupportContactForm } from "../../internal/support-contacts/SupportContactForm";
import type { SupportContactPlace } from "../../internal/support-contacts/SupportContactPlace";
import { prepareSupportContactForm } from "../../internal/support-contacts/prepareSupportContactForm";
import { supportContactOnFloor } from "../../internal/support-contacts/supportContactOnFloor";

/*
 * The posture a support stance prefers over a key: its stated shape placed
 * above the key's current contact targets and root, or the entry's joints when
 * the stance states none.
 * Parameter body: The stance's fixed performer.
 * Parameter base: The action's joint-space entry.
 * Returns: By the stance whose preference is placed, the placed preference over a
 * key by the key's actual contact targets, world metres.
 */
export function prepareSupportPreferredPosture(
  body: IAutoMovieMotionHumanBody,
  base: IAutoMovieMotionHumanPosture,
): (
  stance: ISupportContactStance,
) => (
  from: IAutoMovieMotionHumanPosture,
  place: SupportContactPlace,
) => IAutoMovieMotionHumanPosture {
  const form: SupportContactForm = prepareSupportContactForm(body, false);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const lowestOf: ReturnType<typeof prepareHumanCollidersLowest> =
    prepareHumanCollidersLowest(body);
  return (stance) => {
    const preferred: ISupportContactStance["prefer"] = stance.prefer;
    if (preferred === undefined) return (): IAutoMovieMotionHumanPosture => base;
    const shape: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0, z: 0 },
      yaw: base.yaw + (stance.turn ?? 0),
      pitch: preferred.pitch,
      roll: preferred.roll,
      joints: { ...base.joints, ...body.relaxed, ...preferred.joints },
      limbs: {},
    };
    const frames: IAutoMovieResolvedBones = bonesOf(resolve(shape).pose);
    const lowest: number = lowestOf(frames);
    const forms: readonly IForm[] = stance.contacts.map(
      (contact: ISupportContactPlaced): IForm => ({
        contact,
        form: form(contact),
      }),
    );
    return (from, place) => {
      const placed: readonly IPlaced[] = forms.map(
        ({ contact, form }: IForm): IPlaced => ({ at: place(contact), form }),
      );
      const points: readonly (IAutoMovieVector3 | null)[] = placed.map(
        ({ at }: IPlaced): IAutoMovieVector3 | null => at,
      );
      const anchors: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[] =
        placed.flatMap(
          ({
            at,
            form,
          }: IPlaced): IAutoMovieMotionHumanBodyFitTypes.ITarget[] =>
            at === null ? [] : [form(at).target],
        );
      const shift: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const target of anchors) {
        const bone: IAutoMovieResolvedBone =
          frames[AutoMovieEngineBoneIndex[target.bone]]!;
        const relative: IAutoMovieVector3 =
          target.point === undefined
            ? bone.worldPosition
            : AutoMovieEngineVector3.add(
                bone.worldPosition,
                AutoMovieEngineQuaternion.rotateVector(
                  bone.worldRotation,
                  target.point,
                ),
              );
        shift.x +=
          (target.goal.x - (relative.x + from.root.x)) / anchors.length;
        if (target.goal.y > 0)
          shift.y +=
            (target.goal.y - (relative.y + from.root.y)) / anchors.length;
        shift.z +=
          (target.goal.z - (relative.z + from.root.z)) / anchors.length;
      }
      const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        from.root,
        shift,
      );
      const grounded: boolean = points.some(supportContactOnFloor);
      const low: number = lowest + root.y;
      return {
        ...shape,
        root: { ...root, y: root.y - (grounded ? low : Math.min(0, low)) },
      };
    };
  };
}

/*
 * A stance's contact and its form.
 */
interface IForm {
  contact: ISupportContactPlaced;
  form: ReturnType<SupportContactForm>;
}

/*
 * A form and where its contact is placed on a key, null for an unnamed place.
 */
interface IPlaced {
  at: IAutoMovieVector3 | null;
  form: ReturnType<SupportContactForm>;
}
