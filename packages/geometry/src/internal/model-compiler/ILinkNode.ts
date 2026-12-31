import type { IAutoMovieRigJointBall, IAutoMovieTransform } from "@automovie/interface";

/** Joint coordinates in the link's local frame. */
interface IPartJointInfo {
  readonly id: string;
  readonly kind: "hinge" | "slide" | "ball";
  readonly unit: "deg" | "m";
  readonly range: readonly [number, number] | null;
  readonly home: number;
  readonly motion?: IAutoMovieRigJointBall;
  readonly drive: "independent" | "follower" | "passive";
  readonly explicitDrive?: "independent" | "follower" | "passive";
  readonly path: readonly (string | number)[];
}

/** A fixed root or a link moving relative to its parent. */
export interface ILinkNode {
  readonly parent: string | null;
  readonly restInParent: IAutoMovieTransform;
  readonly joint?: IPartJointInfo;
}
