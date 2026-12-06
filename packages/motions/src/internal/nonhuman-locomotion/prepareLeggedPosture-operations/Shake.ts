import type { IAutoMovieQuaternion } from "@automovie/interface";

export type Shake<Link extends string> = (
  t: number,
  poses: Partial<Record<Link, IAutoMovieQuaternion>>,
) => void;
