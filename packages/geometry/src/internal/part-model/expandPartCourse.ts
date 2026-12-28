import type {
  IAutoMovieModelRepeat,
  IAutoMoviePartCourse,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ModelIssues } from "../model-runtime/ModelIssues";
import { courseStations } from "../model-runtime/courseStations";
import { modelCourse } from "../model-runtime/modelCourse";
import { identity } from "../rigid-transforms/transform/identity";

/**
 * Expand a bound `IAutoMoviePartCourse` into deterministic copy keys, rest frames, and
 * optional travel station generators using the shared `modelCourse` engine.
 */
export function expandPartCourse(
  spec: IAutoMoviePartCourse,
  path: readonly (string | number)[],
  issues: ModelIssues,
): {
  readonly count: number;
  readonly closed: boolean;
  readonly keys: readonly string[];
  readonly frames: readonly IAutoMovieTransform[];
  readonly stationsOf: (
    copy: number,
  ) => readonly { readonly steps: number; readonly frame: IAutoMovieTransform }[];
} | null {
  const repeatSpec: IAutoMovieModelRepeat = {
    course: spec.shape,
    ...(spec.count !== undefined ? { count: spec.count } : {}),
    ...(spec.spacing !== undefined ? { spacing: spec.spacing } : {}),
    ...(spec.pattern !== undefined ? { pattern: spec.pattern } : {}),
  };
  const copies: ReturnType<typeof modelCourse> | undefined = issues.attempt(
    "model.assembly",
    path,
    () => modelCourse(repeatSpec),
  );
  if (!copies) return null;

  const { count, path: way } = copies;
  const closed: boolean = copies.closed || Boolean(spec.travels?.closed);

  const keys: string[] = [];
  if (spec.first !== undefined) {
    const conflict = spec.keys !== undefined;
    if (conflict || !Number.isSafeInteger(spec.first) || spec.first < 0 ||
        spec.first > Number.MAX_SAFE_INTEGER - (count - 1)) {
      issues.tell(
        "model.assembly", conflict ? "conflict" : "range", [...path, "first"],
        conflict ? "A numbered course cannot also state copy keys." :
          "Every course number from the first to the last must be a nonnegative safe integer.",
        spec.first,
      );
      return null;
    }
  }
  if (spec.keys !== undefined) {
    if (spec.keys.length !== count) {
      issues.tell(
        "model.assembly",
        "range",
        [...path, "keys"],
        `Course keys length ${spec.keys.length} must match generated copy count ${count}.`,
        spec.keys.length,
      );
      return null;
    }
    const seen: Set<string> = new Set();
    for (const [i, key] of spec.keys.entries()) {
      if (!key) {
        issues.tell(
          "model.assembly",
          "range",
          [...path, "keys", i],
          `Course copy key cannot be empty.`,
          key,
        );
        return null;
      }
      if (seen.has(key)) {
        issues.tell(
          "model.assembly",
          "duplicate",
          [...path, "keys", i],
          `Duplicate course copy key "${key}".`,
          key,
        );
        return null;
      }
      seen.add(key);
      keys.push(key);
    }
  } else {
    const first = spec.first ?? 0;
    for (let i: number = 0; i < count; ++i) keys.push(String(first + i));
  }

  const resolve = (): IAutoMovieTransform => identity();
  const frames: IAutoMovieTransform[] = [];
  for (let i: number = 0; i < count; ++i) {
    const frame: IAutoMovieTransform | undefined = issues.attempt(
      "model.assembly",
      path,
      () => copies.frame(i, resolve),
    );
    if (!frame) return null;
    frames.push(frame);
  }

  const stationsOf = spec.travels
    ? courseStations(way
        ? { path: way, closed, count, spacing: copies.step, copyFrame: (i) => frames[i]!,
            frame: (at) => copies.frameAt(at, resolve) }
        : { places: frames, closed, linear: copies.linear }, spec.travels.step === "distance")
    : () => [];

  return { count, closed, keys, frames, stationsOf };
}
