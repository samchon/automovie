import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanColliderPlacementPlace } from "../../collider-placement/prepareHumanColliderPlacementPlace";
import type { IHumanPairState } from "./IHumanPairState";

/**
 * Place the collider segments that some margins read, once per second sampled.
 *
 * @param parts The segments' places in the body's list.
 * @param read The posture at a second.
 * @param display The pose a posture shows.
 */
export function prepareHumanPairState(
  body: IAutoMovieMotionHumanBody,
  parts: ReadonlySet<number>,
  read: (time: number) => IAutoMovieMotionHumanPosture,
  display: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose,
): (time: number) => IHumanPairState {
  const { segments } = body.colliders;
  const order: readonly number[] = [...parts].sort((a, b) => a - b);
  const selected: readonly IAutoMovieMotionHumanColliders.ISegment[] =
    order.map((part: number) => segments[part]!);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    selected.map(({ bone }) => bone as AutoMovieHumanoidBone),
  );
  const place = prepareHumanColliderPlacementPlace(
    selected,
    (_segment, index: number): number => order[index]!,
  );
  return (time: number): IHumanPairState => {
    const posture: IAutoMovieMotionHumanPosture = read(time);
    const placed: (IAutoMovieRigidTransform | undefined)[] = [];
    for (const one of place(bones(display(posture))))
      placed[one.prepared] = one.pose;
    return { posture, placed };
  };
}
