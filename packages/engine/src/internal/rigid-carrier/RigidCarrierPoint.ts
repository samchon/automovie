import type { IAutoMovieTransform } from "@automovie/interface";

export type RigidCarrierPoint = (
  part: string,
) => (
  t: number,
  state: Readonly<Record<string, number>>,
) => IAutoMovieTransform;
