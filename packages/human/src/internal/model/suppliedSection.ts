import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentSection,
  IAutoMovieGeometryError,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { garmentWearerSection } from "../garment-wearer/garmentWearerSection";
import { humanFinding } from "./humanFinding";

/** Cut only the declared region, keeping physical seam copies connected. */
export function suppliedSection(
  wearer: IAutoMovieModelProducts["wearer"],
  vertices: readonly number[] | undefined,
  name: string,
  center: IAutoMovieVector3,
): IAutoMovieResult<IAutoMovieGarmentSection, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const accepted: Set<number> | undefined = vertices && new Set(vertices);
  const cut: ReturnType<typeof garmentWearerSection> = garmentWearerSection(
    accepted
      ? { ...wearer, accepts: (row: number): boolean => accepted.has(row) }
      : wearer,
    name === "chest" ? "thorax" : "pelvis",
  );
  const result: ReturnType<typeof cut> = cut(center);
  if (result.success) return { success: true, value: result.value };
  return {
    success: false,
    value: null,
    errors: result.errors.map(
      (
        error: IAutoMovieGeometryError,
      ): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding> =>
        humanFinding(
          "human.section",
          "closure",
          ["wearer", "sections", name],
          error.expected,
          error.reason,
        ),
    ),
  };
}
