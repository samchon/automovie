import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { readProp } from "../grip/readProp";
import { readHumanPerformerBinding } from "../human-performance-reading/readHumanPerformerBinding";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import type { ISolids } from "./ISolids";
import { digitBones } from "./digitBones";
import { placed } from "./placed";

export function prepareSolidsAt(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetSite,
  side: AutoMovieHumanSide,
  t: number,
): IAutoMovieResult<ISolids, IAutoMovieMotionError, null> {
  const entity: string = target.entity ?? context.subject;
  if (entity === context.subject) {
    const beneath: ReturnType<ReturnType<typeof prepareHumanBeneathObservation>> =
      context.beneath?.length
        ? prepareHumanBeneathObservation(context)(t)
        : { success: true, value: context.entry.posture };
    if (!beneath.success) return beneath;
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(context.body);
    // The wrist still drives the closing chain, but none of this hand's
    // digits or forearm can be a contact obstacle for its own closure.
    const hand: AutoMovieHumanoidBone = `${side}Hand`;
    const own: ReadonlySet<string> = new Set([
      hand,
      `${side}LowerArm`,
      ...digitBones(side),
    ]);
    const names: Set<AutoMovieHumanoidBone> = new Set([hand]);
    const place: ReturnType<typeof prepareHumanColliderPlacementPlace<undefined>> =
      prepareHumanColliderPlacementPlace(
        context.body.colliders.segments,
        undefined,
        (bone: AutoMovieHumanoidBone): boolean => {
          if (own.has(bone)) return false;
          names.add(bone);
          return true;
        },
      );
    const pose: ReturnType<typeof preparePoseBones> =
      preparePoseBones(context.body, [...names]);
    const index: number = AutoMovieCoreBoneIndex[hand];
    const bones: IAutoMovieResolvedBones = pose(resolve(beneath.value).pose);
    const wrist: IAutoMovieResolvedBone = bones[index]!;
    return {
      ...beneath,
      value: {
        grip: "power",
        colliders: placed(place(bones)),
        wrist: { point: wrist.worldPosition, rotation: wrist.worldRotation },
      },
    };
  }
  const bound: ReturnType<typeof readHumanValidation<IAutoMovieMotionHumanPropReader | undefined>> =
    readHumanValidation(context, () => readProp(context, entity), t);
  if (!bound.success) return bound;
  const prop: IAutoMovieMotionHumanPropReader | undefined = bound.value;
  if (prop !== undefined) {
    const shapes: readonly IAutoMoviePhysicalShape[] = prop.prop.shapes ?? [];
    if (shapes.length === 0)
      return refuseHumanMotion({
        kind: "affordance",
        axis: "target",
        value: entity,
        reason: "the prop has no solid for the digits to close on",
        fix: "give the prop its physical shapes, or hold a hand shape with `shape`",
      }, context.offset + t);
    const grip: AutoMovieGripKind =
      prop.prop.affordances?.find(
        (a: IAutoMovieAffordance): boolean => a.id === target.site,
      )?.grip ?? "power";
    return readHumanValidation(context, (): ISolids => {
      const frame: IAutoMovieRigidTransform = prop.frame(context.offset + t);
      return {
        grip,
        colliders: shapes.map(
          (
            shape: IAutoMoviePhysicalShape,
          ): IAutoMovieCurlChainUntilContact.ICollider => ({ shape, frame }),
        ),
      };
    }, t);
  }
  const partner: ReturnType<typeof readHumanPerformerBinding> =
    readHumanPerformerBinding(context, entity, t);
  if (!partner.success) return partner;
  const performer: IAutoMovieMotionHumanPerformerReader = partner.value;
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(performer.body);
  const bones: ReturnType<IAutoMovieMotionHumanPerformerReader["prepareBones"]> =
    performer.prepareBones();
  return readHumanValidation(
    context,
    (): ISolids => ({
      grip: "power",
      colliders: placed(place(bones(context.offset + t))),
    }),
    t,
  );
}
