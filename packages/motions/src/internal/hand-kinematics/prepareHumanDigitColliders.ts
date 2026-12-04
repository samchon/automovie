import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { HUMAN_HAND_OWN_BONES } from "./HUMAN_HAND_OWN_BONES";
import type {
  IHumanDigitColliderShape as IDigitShape,
} from "./IHumanDigitColliderShape";
import type {
  IHumanDigitSegmentRead as IDigitSegmentRead,
} from "./IHumanDigitSegmentRead";
import type { PlaceHumanDigitColliders } from "./PlaceHumanDigitColliders";
import {
  prepareHumanColliderPlacementPlace,
} from "../../internal/collider-placement/prepareHumanColliderPlacementPlace";
import {
  prepareHumanShapeFramingSphere,
} from "../pose-clearance/prepareHumanShapeFramingSphere";

/* The digit query's prepared geometry follows its segment through placement. */
export function prepareHumanDigitColliders(
  body: IAutoMovieMotionHumanBody,
): (requested?: readonly AutoMovieHumanoidBone[]) => PlaceHumanDigitColliders {
  const records: readonly IDigitSegment[] = body.colliders.segments.map(
    (segment: IAutoMovieMotionHumanColliders.ISegment): IDigitSegment => ({
      segment,
      read: {
        left: beside("left", segment.bone),
        right: beside("right", segment.bone),
        shapes: segment.shapes.map(
          (shape: IAutoMoviePhysicalShape): IDigitShape => ({
            sphere: prepareHumanShapeFramingSphere(shape),
            distance:
              AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape),
          }),
        ),
      },
    }),
  );
  return (
    requested?: readonly AutoMovieHumanoidBone[],
  ): PlaceHumanDigitColliders => {
    const selected: readonly IDigitSegment[] =
      requested === undefined
        ? records
        : records.filter(({ segment }: IDigitSegment): boolean =>
            requested.some(
              (bone: AutoMovieHumanoidBone): boolean => bone === segment.bone,
            ),
          );
    return prepareHumanColliderPlacementPlace(
      selected.map(
        ({ segment }: IDigitSegment): IAutoMovieMotionHumanColliders.ISegment =>
          segment,
      ),
      (
        _segment: IAutoMovieMotionHumanColliders.ISegment,
        place: number,
      ): IDigitSegmentRead => selected[place]!.read,
    );
  };
}

function beside(side: AutoMovieHumanSide, bone: string): boolean {
  return (
    !bone.startsWith(side) ||
    !(
      HUMAN_HAND_OWN_BONES.test(bone.slice(side.length)) ||
      bone === `${side}LowerArm`
    )
  );
}

interface IDigitSegment {
  segment: IAutoMovieMotionHumanColliders.ISegment;
  read: IDigitSegmentRead;
}
