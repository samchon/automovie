import { AutoMovieCorePhysics } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HUMAN_ARM_CLEARANCE_DIGITS } from "../arm-clearance/HumanArmClearance";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";

/** Bind the free arm's obstacles or just the forearm against an inserting leg. */
export function prepareWardrobeFootArmRoom(
  body: IAutoMovieMotionHumanBody,
  hand: AutoMovieHumanSide,
  inserting?: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => number {
  const { segments } = body.colliders;
  const { related } = body.tangle;
  const indexed = segments.map(({ bone }, index) => ({ bone, index }));
  const active = indexed.filter(
    ({ bone }) => bone === `${hand}LowerArm` ||
      (inserting === undefined && (
        bone === `${hand}UpperArm` ||
        bone === `${hand}Hand` ||
        (bone.startsWith(hand) && HUMAN_ARM_CLEARANCE_DIGITS.test(bone))
      )),
  );
  const obstacles = indexed.filter(({ bone }) =>
    inserting === undefined
      ? /^(hips|spine|chest|upperChest|neck|head|(left|right)(UpperLeg|LowerLeg|Foot))$/.test(
          bone,
        )
      : bone === `${inserting}UpperLeg` || bone === `${inserting}LowerLeg`,
  );
  const used = [...active, ...obstacles].map(({ index }) => index);
  const place = prepareHumanColliderPlacementPlace(
    used.map((index) => segments[index]!),
    (_segment, index) => used[index]!,
  );
  const pairs = active.flatMap(({ index: arm }) =>
    obstacles.flatMap(({ index: other }) =>
      inserting === undefined && related[arm]?.[other] === true
        ? []
        : [
            {
              arm,
              other,
              distance: segments[arm]!.shapes.flatMap((first) =>
                segments[other]!.shapes.map((second) =>
                  AutoMovieCorePhysics.preparePhysicalShapePairDistance(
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
      for (const distance of pair.distance) room = distance(arm, other, room);
    }
    return room;
  };
}
