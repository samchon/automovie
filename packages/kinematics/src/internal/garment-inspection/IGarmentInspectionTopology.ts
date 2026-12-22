import type { IAutoMovieGarmentTopology } from "@automovie/interface";

export type IGarmentInspectionTopology = Pick<
  IAutoMovieGarmentTopology,
  "flat" | "panels" | "particles" | "indices" | "rims"
>;
