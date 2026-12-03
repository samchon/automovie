import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HumanArmClearance } from "../../posture/internal/HumanArmClearance";
import { prepareHumanColliderPlacementPlace } from "../../posture/internal/prepareHumanColliderPlacementPlace";

/** Bind the physical pairs used to choose a free transport's elbow guide. */
export function prepareWardrobeFootArmRoom(
  body: IAutoMovieMotionHumanBody,
  hand: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => number {
  const { segments } = body.colliders;
  const { related } = body.tangle;
  const indexed = segments.map(({ bone }, index) => ({ bone, index }));
  const active = indexed.filter(
    ({ bone }) =>
      bone === `${hand}UpperArm` ||
      bone === `${hand}LowerArm` ||
      bone === `${hand}Hand` ||
      (bone.startsWith(hand) && HumanArmClearance.DIGITS.test(bone)),
  );
  const obstacles = indexed.filter(({ bone }) =>
    /^(hips|spine|chest|upperChest|neck|head|(left|right)(UpperLeg|LowerLeg|Foot))$/.test(
      bone,
    ),
  );
  const used = [...active, ...obstacles].map(({ index }) => index);
  const place = prepareHumanColliderPlacementPlace(
    used.map((index) => segments[index]!),
    (_segment, index) => used[index]!,
  );
  const pairs = active.flatMap(({ index: arm }) =>
    obstacles.flatMap(({ index: other }) =>
      related[arm]?.[other] === true
        ? []
        : [
            {
              arm,
              other,
              distance: segments[arm]!.shapes.flatMap((first) =>
                segments[other]!.shapes.map((second) =>
                  AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
                    first,
                    second,
                  ),
                ),
              ),
            },
          ],
    ),
  );
  return (bones) => {
    const frames = new Map(
      place(bones).map(({ prepared, pose }) => [prepared, pose]),
    );
    let room: number = Infinity;
    for (const pair of pairs) {
      const arm = frames.get(pair.arm);
      const other = frames.get(pair.other);
      if (arm === undefined || other === undefined) continue;
      for (const distance of pair.distance)
        room = Math.min(room, distance(arm, other));
    }
    return room;
  };
}
