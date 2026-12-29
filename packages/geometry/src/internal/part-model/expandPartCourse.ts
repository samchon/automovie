import type {
  IAutoMovieModelRepeat,
  IAutoMoviePartCourse,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ModelIssues } from "../model-runtime/ModelIssues";
import { courseStations } from "../model-runtime/courseStations";
import { modelCourse } from "../model-runtime/modelCourse";
import { identity } from "../rigid-transforms/transform/identity";
import { scatterPartFace } from "./scatterPartFace";

/**
 * Expand a bound `IAutoMoviePartCourse` into deterministic copy keys, rest frames, and
 * optional travel station generators using the shared `modelCourse` engine or keyed
 * surface scatter (`scatterPartFace`, #8832).
 */
export function expandPartCourse(
  spec: IAutoMoviePartCourse,
  path: readonly (string | number)[],
  issues: ModelIssues,
  surface?: {
    readonly triangles: readonly {
      readonly p0: IAutoMovieVector3;
      readonly p1: IAutoMovieVector3;
      readonly p2: IAutoMovieVector3;
    }[];
    readonly seed: number;
    readonly scopeKey: string;
  },
): {
  readonly count: number;
  readonly closed: boolean;
  readonly keys: readonly string[];
  readonly frames: readonly IAutoMovieTransform[];
  readonly stationsOf: (
    copy: number,
  ) => readonly { readonly steps: number; readonly frame: IAutoMovieTransform }[];
} | null {
  if (spec.ordinal !== undefined && !spec.ordinal) {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "ordinal"],
      "Course ordinal dimension name cannot be empty.",
      spec.ordinal,
    );
    return null;
  }
  const minCount: number = spec.least ?? 1;
  if (!Number.isSafeInteger(minCount) || minCount < 0 || minCount > 0xffff_ffff) {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "least"],
      `Course least count must be a nonnegative 32-bit integer; received ${minCount}.`,
      minCount,
    );
    return null;
  }
  if (spec.count !== undefined) {
    const rawCount: number = spec.count;
    if (!Number.isSafeInteger(rawCount) || rawCount < minCount || rawCount > 0xffff_ffff) {
      const reason: string =
        !Number.isSafeInteger(rawCount)
          ? `Course copy count must be a whole number (at least ${minCount}); received ${rawCount}.`
          : rawCount < minCount
            ? `Course copy count ${rawCount} is below the least count ${minCount}.`
            : `Course copy count ${rawCount} exceeds the limit 4294967295.`;
      issues.tell("model.assembly", "range", path, reason, rawCount);
      return null;
    }
    if (rawCount === 0) {
      if (spec.first !== undefined) {
        const conflict = spec.keys !== undefined;
        if (conflict || !Number.isSafeInteger(spec.first) || spec.first < 0) {
          issues.tell(
            "model.assembly",
            conflict ? "conflict" : "range",
            [...path, "first"],
            conflict
              ? "A numbered course cannot also state copy keys."
              : "Every course number from the first to the last must be a nonnegative safe integer.",
            spec.first,
          );
          return null;
        }
      }
      if (spec.keys !== undefined && spec.keys.length !== 0) {
        issues.tell(
          "model.assembly",
          "range",
          [...path, "keys"],
          `Course keys length ${spec.keys.length} must match generated copy count 0.`,
          spec.keys.length,
        );
        return null;
      }
      return {
        count: 0,
        closed: false,
        keys: [],
        frames: [],
        stationsOf: () => [],
      };
    }
  }
  if (spec.scatter !== undefined) {
    if (!surface) {
      issues.tell(
        "model.assembly",
        "reference",
        [...path, "scatter"],
        `Surface scatter on "${spec.scatter.on}" face "${spec.scatter.face}" requires resolved face geometry.`,
        spec.scatter.face,
      );
      return null;
    }
    return scatterPartFace(
      surface.triangles,
      spec,
      surface.seed,
      surface.scopeKey,
      path,
      issues,
    );
  }
  if (spec.shape === undefined) {
    if (spec.chain === undefined) {
      issues.tell(
        "model.assembly",
        "range",
        path,
        "A course requires either a shape or a predecessor chain.",
        null,
      );
      return null;
    }
    if (spec.count === undefined) {
      issues.tell(
        "model.assembly",
        "range",
        [...path, "count"],
        "A chained course without a shape requires an explicit count.",
        null,
      );
      return null;
    }
    if (spec.travels !== undefined) {
      issues.tell(
        "model.assembly",
        "unsupported",
        [...path, "travels"],
        "A chained course without a shape cannot declare course travel.",
        spec.travels.by,
      );
      return null;
    }
    const count: number = spec.count;
    const keys = buildCourseKeys(spec, count, path, issues);
    if (!keys) return null;
    const frames: IAutoMovieTransform[] = Array.from({ length: count }, () => identity());
    return {
      count,
      closed: false,
      keys,
      frames,
      stationsOf: () => [],
    };
  }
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

  const keys = buildCourseKeys(spec, count, path, issues);
  if (!keys) return null;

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

function buildCourseKeys(
  spec: IAutoMoviePartCourse,
  count: number,
  path: readonly (string | number)[],
  issues: ModelIssues,
): readonly string[] | null {
  const keys: string[] = [];
  if (spec.first !== undefined) {
    const conflict = spec.keys !== undefined;
    if (
      conflict ||
      !Number.isSafeInteger(spec.first) ||
      spec.first < 0 ||
      spec.first > Number.MAX_SAFE_INTEGER - (count - 1)
    ) {
      issues.tell(
        "model.assembly",
        conflict ? "conflict" : "range",
        [...path, "first"],
        conflict
          ? "A numbered course cannot also state copy keys."
          : "Every course number from the first to the last must be a nonnegative safe integer.",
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
  return keys;
}
