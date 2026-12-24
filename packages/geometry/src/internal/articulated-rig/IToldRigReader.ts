import type {
  IAutoMovieArticulatedRigReader,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ArticulatedRotation } from "./ArticulatedRotation";
import type { TellPose } from "./TellPose";

/** A rig's reader that also takes a pose as it was asked for, and tells what the rig does not allow of it. */
export interface IToldRigReader<
  Bone extends string,
> extends IAutoMovieArticulatedRigReader<Bone> {
  demand(only?: readonly Bone[]): IToldRigReader.IDemand;
}
export namespace IToldRigReader {
  export interface IDemand extends IAutoMovieArticulatedRigReader.IDemand {
    /**
     * Place the links as asked. A joint beyond its range stands beyond it. A follower that its
     * leader cannot follow leaves the coupling and has its own value.
     *
     * @param joints Angles of spherical links alone, by place.
     * @param order Places of the one-axis links that have a travel, in the order in which they were given.
     */
    place(
      joints: readonly (ArticulatedRotation | undefined)[],
      root: IAutoMovieTransform,
      travels: readonly (number | undefined)[],
      order: readonly number[],
      tell: TellPose,
    ): readonly (IAutoMovieTransform | undefined)[];
  }
}
