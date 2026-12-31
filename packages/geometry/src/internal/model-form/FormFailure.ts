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
    private readonly producer: string,
    private readonly faults: readonly IAutoMovieGeometryError[],
  ) {
    super(faults.map((item) => item.reason).join(" / "));
    this.errors = faults.map((item) => familyFinding(producer,
      item.kind === "measurement" || item.kind === "surface" ? "range" : "closure",
      findingSegments(item.path), typeof item.value === "number" && Math.abs(item.value) !== Infinity ? item.value : null,
      item.reason, item.fix, item.expected));
  }

  /** The same failure of a form that another one holds at `place`, such as `bodies[2].form`. */
  public within(place: string): FormFailure {
    return new FormFailure(this.producer, this.faults.map((fault) =>
      ({ ...fault, path: fault.path.replace("$input", `$input.${place}`) })));
  }
}
