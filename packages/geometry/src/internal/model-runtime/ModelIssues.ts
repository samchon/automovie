import type {
  IAutoMovieCompilerRegistry, IAutoMovieModelReader, IAutoMovieResult,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { FormFailure } from "../model-form/FormFailure";

/** Only relative data leaves this evaluation. A failed input blocks just its dependants. */
export class ModelIssues {
  public readonly errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  public readonly warnings: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  public readonly blocked: Set<string> = new Set();

  public fail(
    producer: string, kind: IAutoMovieModelReader.Finding, segments: readonly (string | number)[],
    reason: string, value: string | number | null = null,
  ): never {
    this.errors.push(familyFinding(producer, kind, segments, value, reason,
      "Correct the indicated model input and its declared references."));
    throw this;
  }

  public collect(error: unknown, producer: string, segments: readonly (string | number)[]): void {
    if (error === this) return;
    if (error instanceof ModelIssues) {
      this.errors.push(...error.errors);
      this.warnings.push(...error.warnings);
      return;
    }
    if (error instanceof FormFailure) {
      for (const item of error.errors)
        this.errors.push({ ...item, via: [{ segments }, ...(item.via ?? [])] });
      return;
    }
    if (!(error instanceof RangeError)) throw error;
    this.errors.push(familyFinding(producer, "range", segments, null, error.message,
      "Correct the dimensions or placement at this model input."));
  }

  public take<Value>(
    result: IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>,
    segments: readonly (string | number)[] = [], dependency?: string,
  ): Value {
    type Relative = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
    const hop = dependency === undefined ? segments : [...segments, "model", "draw"];
    const at = (item: Relative): Relative => !hop.length ? item
      : { ...item, via: [{ segments: hop }, ...(item.via ?? [])] };
    if (result.warnings) this.warnings.push(...result.warnings.map(at));
    if (result.success) return result.value;
    if (dependency === undefined) this.errors.push(...result.errors.map(at));
    else this.errors.push({
      ...familyFinding("model.bind", "reference", segments, dependency,
        "The referenced model could not supply this dimension.", "Correct the referenced draw."),
      causes: result.errors.map(at),
    });
    throw this;
  }
}
