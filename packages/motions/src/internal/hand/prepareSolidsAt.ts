import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionFrameTargetSite, AutoMovieHumanSide, AutoMovieHumanoidBone, IAutoMovieMotionHumanPosture, IAutoMovieResolvedBones, IAutoMovieResolvedBone, IAutoMovieMotionHumanPropReader, IAutoMoviePhysicalShape, AutoMovieGripKind, IAutoMovieAffordance, IAutoMovieRigidTransform, IAutoMovieCurlChainUntilContact, IAutoMovieMotionHumanPerformerReader } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanColliderPlacementPlaced } from "../collider-placement/IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { prepareHumanPostureBones } from "../reference-frames/prepareHumanPostureBones";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";

import type { ISolids } from "./ISolids";
import { digitBones } from "./digitBones";
import { placed } from "./placed";
import { readProp } from "../grip/readProp";

export function prepareSolidsAt(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetSite,
  side: AutoMovieHumanSide,
): (t: number) => ISolids {
  const entity: string = target.entity ?? context.subject;
  if (entity === context.subject) {
    const own: readonly AutoMovieHumanoidBone[] = [
      `${side}Hand`,
      `${side}LowerArm`,
      ...digitBones(side),
    ];
    const beneath: (t: number) => IAutoMovieMotionHumanPosture =
      context.beneath?.length
        ? prepareHumanBeneath(context)
        : () => context.entry.posture;
    const pose: ReturnType<typeof prepareHumanPostureBones> =
      prepareHumanPostureBones(context.body);
    const place: ReturnType<typeof prepareHumanColliderPlacement> =
      prepareHumanColliderPlacement(context.body);
    const index: number = AutoMovieEngineBoneIndex[`${side}Hand`];
    return (t: number): ISolids => {
      const bones: IAutoMovieResolvedBones = pose(beneath(t));
      const wrist: IAutoMovieResolvedBone = bones[index]!;
      return {
        grip: "power",
        colliders: placed(
          place(bones).filter(
            (part: IHumanColliderPlacementPlaced): boolean =>
              !own.includes(part.bone),
          ),
        ),
        wrist: { point: wrist.worldPosition, rotation: wrist.worldRotation },
      };
    };
  }
  const prop: IAutoMovieMotionHumanPropReader | undefined = readProp(
    context,
    entity,
  );
  if (prop !== undefined) {
    const shapes: readonly IAutoMoviePhysicalShape[] = prop.prop.shapes ?? [];
    if (shapes.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "target",
        value: entity,
        reason: "the prop has no solid for the digits to close on",
        fix: "give the prop its physical shapes, or hold a hand shape with `shape`",
      });
    const grip: AutoMovieGripKind =
      prop.prop.affordances?.find(
        (a: IAutoMovieAffordance): boolean => a.id === target.site,
      )?.grip ?? "power";
    return (t: number): ISolids => {
      const frame: IAutoMovieRigidTransform = prop.frame(context.offset + t);
      return {
        grip,
        colliders: shapes.map(
          (
            shape: IAutoMoviePhysicalShape,
          ): IAutoMovieCurlChainUntilContact.ICollider => ({ shape, frame }),
        ),
      };
    };
  }
  const performer: IAutoMovieMotionHumanPerformerReader =
    context.performer(entity);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(performer.body);
  const bones: ReturnType<IAutoMovieMotionHumanPerformerReader["prepareBones"]> =
    performer.prepareBones();
  return (t: number): ISolids => ({
    grip: "power",
    colliders: placed(place(bones(context.offset + t))),
  });
}
