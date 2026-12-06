import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";

export type IScene<Link extends string> = Omit<
  AutoMovieMotionProp.IVegetationPose<Link>,
  "link" | "branch"
>;
