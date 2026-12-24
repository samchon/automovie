import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IGarmentInspectionTopology } from "./IGarmentInspectionTopology";

export interface IGarmentInspectionReader {
  readonly topology: IGarmentInspectionTopology;
  extension(positions: ArrayLike<number>): number;
  clearance(
    positions: ArrayLike<number>,
    body: readonly { pose: IAutoMovieRigidTransform; shapes: readonly IAutoMoviePhysicalShape[] }[],
  ): number;
  drop(positions: ArrayLike<number>, from: string, to: string): number;
  rise(positions: ArrayLike<number>, opening: string): number;
  fold(
    positions: ArrayLike<number>,
    band: { readonly panel: string; readonly height: number; readonly reach: number },
  ): { readonly span: number; readonly area: number };
}
