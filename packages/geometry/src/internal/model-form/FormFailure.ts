import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { findingSegments } from "../family/findingSegments";

/** Keep the originating surface or region's premise instead of reclassifying a failure at the part. */
export class FormFailure extends RangeError {
  public readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<"closure" | "range">[];

  public constructor(
    producer: string,
    errors: readonly IAutoMovieGeometryError[],
  ) {
    super(errors.map((item) => item.reason).join(" / "));
    this.errors = errors.map((item) => familyFinding(producer,
      item.kind === "measurement" || item.kind === "surface" ? "range" : "closure",
      findingSegments(item.path), typeof item.value === "number" && Math.abs(item.value) !== Infinity ? item.value : null,
      item.reason, item.fix, item.expected));
  }
}
