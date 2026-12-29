import type { drawPartForm } from "../internal/part-model/drawPartForm";

/**
 * Optional per-request visual detail overrides for realizing a compiled part-model's
 * appearance without recomputing or mutating its physical, mass or kinematic tables.
 */
export interface IAutoMovieGeometryPartAppearanceOptions {
  /**
   * Optional root detail override applied to every occurrence unless overridden more
   * specifically by `detailByOccurrence`.
   */
  readonly detail?: "low" | "high";

  /**
   * Optional per-occurrence detail overrides keyed by `JSON.stringify(occurrence.path)`.
   */
  readonly detailByOccurrence?: Readonly<Record<string, "low" | "high">>;

  /**
   * Supply the mesh of one bound drawing that reads no part under it, for a caller that
   * keeps such meshes. It answers as `AutoMovieGeometryModel.drawForm` does, and its answer
   * is only read. Absent, the mesh is drawn here.
   */
  readonly drawingOf?: (
    form: Parameters<typeof drawPartForm>[0],
  ) => ReturnType<typeof drawPartForm>;

  /**
   * Suppress the cascading `"No part of the model ... is drawn."` finding when an
   * enclosing stage already reported why every drawn member was omitted (for example,
   * a refused whole-number count draw on a frame-only assembly).
   */
  readonly allowEmpty?: boolean;
}
