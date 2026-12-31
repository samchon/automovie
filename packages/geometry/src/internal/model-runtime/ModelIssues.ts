import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { FormFailure } from "../model-form/FormFailure";
import { SolverRefusal } from "../refusal/SolverRefusal";
import { LeftOut } from "./LeftOut";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Path = readonly (string | number)[];

/**
 * What differs from the declaration while a model is built. Only relative data leaves
 * this evaluation. A failed statement is left out with what can only be read through
 * it, and the rest is built.
 */
export class ModelIssues extends Error {
  public readonly errors: Finding[] = [];
  public readonly warnings: Finding[] = [];
  /** The finding for which each part was left out. */
  public readonly blocked: Map<string, Finding | undefined> = new Map();
  private formFindings?: Set<string>;

  /** A single question can visit many poses with the same defect of one form. */
  public firstFormFinding(
    id: string, severity: "errors" | "warnings", kind: IAutoMovieModelReader.Finding,
    segments: Path, reason: string,
  ): boolean {
    this.formFindings ??= new Set<string>();
    const known = this.formFindings;
    const key: string = JSON.stringify([id, severity, kind, segments, reason]);
    if (known.has(key)) return false;
    known.add(key);
    return true;
  }

  /** Tell a difference and go on. */
  public tell(
    producer: string, kind: IAutoMovieModelReader.Finding, segments: Path,
    reason: string, value: string | number | null = null, cause?: Finding,
  ): void {
    this.errors.push({
      ...familyFinding(producer, kind, segments, value, reason,
        "Correct the indicated model input and its declared references."),
      ...(cause && { causes: [cause] }),
    });
  }

  /** Tell what is left out of a value that is right without it. */
  public warn(
    producer: string, kind: IAutoMovieModelReader.Finding, segments: Path,
    reason: string, value: string | number | null, fix: string,
  ): void {
    this.warnings.push({
      ...familyFinding(producer, kind, segments, value, reason, fix),
      severity: "warning",
    });
  }

  public fail(
    producer: string, kind: IAutoMovieModelReader.Finding, segments: Path,
    reason: string, value: string | number | null = null,
  ): never {
    this.tell(producer, kind, segments, reason, value);
    throw this;
  }

  /** Read one statement. What stops it is told at its place, and it gives nothing. */
  public attempt<Value>(
    producer: string,
    segments: Path,
    read: () => Value,
  ): Value | undefined {
    try {
      return read();
    } catch (error) {
      this.collect(error, producer, segments);
      return undefined;
    }
  }

  /** Leave a part out for the first finding told since there were `from` of them. */
  public block(part: string, from: number): LeftOut {
    if (!this.blocked.has(part))
      this.blocked.set(part, this.errors[from] ?? this.errors.at(-1));
    return this.lost(part);
  }

  public lost(part: string): LeftOut {
    return new LeftOut("part", part, this.blocked.get(part));
  }

  public collect(error: unknown, producer: string, segments: Path): void {
    if (error === this) return;
    if (error instanceof LeftOut) {
      this.tell(
        producer,
        "reference",
        segments,
        error.message,
        error.id,
        error.cause,
      );
      return;
    }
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
    if (error instanceof SolverRefusal) {
      this.tell(
        producer,
        error.termination === "nonfinite" || error.termination === "invalidInput" ? "range" : "undecided",
        segments,
        error.message,
        error.termination,
      );
      return;
    }
    if (!(error instanceof RangeError)) throw error;
    this.errors.push(
      familyFinding(
        producer,
        "range",
        segments,
        null,
        error.message,
        "Correct the dimensions or placement at this model input.",
      ),
    );
  }

  /**
   * Go on with the value of a result, telling its findings at `segments`. A value read
   * from the `dependency` stands for itself, since that model tells its own findings.
   */
  public take<Value>(
    result: IAutoMovieResult<Value, Finding, Value | null>, segments: Path = [], dependency?: string,
  ): Value {
    const hop = dependency === undefined
      ? segments
      : [...segments, "model", "draw"];
    const at = (item: Finding): Finding => !hop.length
      ? item
      : { ...item, via: [{ segments: hop }, ...(item.via ?? [])] };
    if (result.warnings) this.warnings.push(...result.warnings.map(at));
    if (result.success) return result.value;
    if (dependency === undefined) this.errors.push(...result.errors.map(at));
    if (result.value !== null) return result.value;
    if (dependency !== undefined) this.errors.push({
      ...familyFinding("model.bind", "reference", segments, dependency,
        "The referenced model could not supply this dimension.", "Correct the referenced draw."),
      causes: result.errors.map(at),
    });
    throw this;
  }
}
