import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
} from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { prepareBeyond as autoMovieMotionHumanAuditTangleModelPrepareBeyond } from "../body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareBeyond";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareMotionHumanAuditDepths } from "../collider-audit/prepareMotionHumanAuditDepths";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import {
  prepareHumanLinkCertificateClearance,
} from "../limb-chain-placement/prepareHumanLinkCertificateClearance";
import type { IHumanClearance } from "../pose-clearance/IHumanClearance";
import type { IHumanClearancePair } from "../pose-clearance/IHumanClearancePair";

/**
 * The room between each of a limb's parts and each part of the rest of the body
 * in one pose, as the tangle audit reads them: the exact distance of two parts
 * that stand apart, with the skin's give, or what the give leaves of the
 * deepest probe past its reference depth. A hand's or a foot's own parts are of
 * their limb. Pairs that are one part or share a joint, and the bones the limb
 * touches by intent, are left out.
 */
export function prepareMeasureHumanClearance(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  touches: readonly AutoMovieHumanoidBone[],
): IHumanClearance {
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const hand: string = limb.replace("Arm", "Hand");
  const sided: readonly { mine: boolean; touched: boolean }[] = model.parts.map(
    ({ bone }) => ({
      mine:
        motionHumanChannel(bone) === limb || motionHumanChannel(bone) === hand,
      touched: touches.includes(bone),
    }),
  );
  const pairs: IHumanClearancePair[] = [];
  const held: boolean[] = sided.map((): boolean => false);
  sided.forEach((own, part: number): void =>
    sided.forEach((rest, other: number): void => {
      if (!own.mine || rest.mine || model.related[part]![other]!) return;
      if (rest.touched) return;
      pairs.push({ part, other });
      held[part] = true;
      held[other] = true;
    }),
  );
  const rooms: readonly IRoom[] = pairs.map(
    (pair: IHumanClearancePair): IRoom => prepareRoom(model, pair),
  );
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  return {
    pairs,
    held,
    rooms: (pose: IAutoMoviePose): readonly number[] => {
      const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] = place(
        bones(pose),
      );
      return rooms.map((room: IRoom): number => room(placed));
    },
  };
}

/**
 * A pair's room with the parts placed.
 */
type IRoom = (
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
) => number;

/**
 * A pair's room.
 */
function prepareRoom(
  model: IAutoMovieMotionHumanAuditTangleModel.IModel,
  { part, other }: IHumanClearancePair,
): IRoom {
  const clearance: ReturnType<typeof prepareHumanLinkCertificateClearance> =
    prepareHumanLinkCertificateClearance(
      model.parts[part]!,
      model.parts[other]!,
    );
  const into: ReturnType<
    typeof autoMovieMotionHumanAuditTangleModelPrepareBeyond
  > = autoMovieMotionHumanAuditTangleModelPrepareBeyond(model, part, other);
  const onto: ReturnType<
    typeof autoMovieMotionHumanAuditTangleModelPrepareBeyond
  > = autoMovieMotionHumanAuditTangleModelPrepareBeyond(model, other, part);
  const mine: ReturnType<typeof prepareMotionHumanAuditDepths> =
    prepareMotionHumanAuditDepths(model.parts[part]!.shapes);
  const theirs: ReturnType<typeof prepareMotionHumanAuditDepths> =
    prepareMotionHumanAuditDepths(model.parts[other]!.shapes);
  return (
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ): number => {
    const a: IAutoMovieMotionHumanColliders.IPlaced = placed[part]!;
    const b: IAutoMovieMotionHumanColliders.IPlaced = placed[other]!;
    const apart: number = clearance(a, b);
    const depth: number =
      apart > 0
        ? -apart
        : Math.max(0, ...into(a, theirs(b)), ...onto(b, mine(a)));
    return AutoMovieEngineFilmTolerance.SELF - depth;
  };
}
