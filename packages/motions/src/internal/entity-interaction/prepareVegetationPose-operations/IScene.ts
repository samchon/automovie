import type { AutoMovieMotionProp } from "../../../primitives/entity/prop/AutoMovieMotionProp";

export type IScene<Link extends string> = Omit<
  AutoMovieMotionProp.IVegetationPose<Link>,
  "link" | "branch"
>;
