import type {
  IAutoMovieModelRepeat,
  IAutoMoviePartCourse,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { courseStations } from "../model-runtime/courseStations";
import { fillLine } from "../model-runtime/fillLine";
import { modelCourse } from "../model-runtime/modelCourse";
import { identity } from "../rigid-transforms/transform/identity";
import { scatterPartFace } from "./scatterPartFace";

/**
 * Expand a bound `IAutoMoviePartCourse` into deterministic copy keys, rest frames,
 * optional fill interval/cell lengths, and optional travel station generators using the
 * shared `modelCourse` engine or keyed surface scatter (`scatterPartFace`, #8832).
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
  readonly copyLengths?: readonly number[];
  readonly stationsOf: (
    copy: number,
  ) => readonly { readonly steps: number; readonly frame: IAutoMovieTransform }[];
  /** States that every copy after the first travels hinged to the one before it. */
  readonly linked?: true;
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
  if (spec.fill !== undefined) {
    return expandFillCourse(spec, minCount, path, issues);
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

  return { count, closed, keys, frames, stationsOf, ...(way?.chain && { linked: true as const }) };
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

function expandFillCourse(
  spec: IAutoMoviePartCourse,
  minCount: number,
  path: readonly (string | number)[],
  issues: ModelIssues,
): {
  readonly count: number;
  readonly closed: boolean;
  readonly keys: readonly string[];
  readonly frames: readonly IAutoMovieTransform[];
  readonly copyLengths: readonly number[];
  readonly stationsOf: (
    copy: number,
  ) => readonly { readonly steps: number; readonly frame: IAutoMovieTransform }[];
} | null {
  const fill = spec.fill!;
  const fillPath: readonly (string | number)[] = [...path, "fill"];
  let valid: boolean = true;

  if (!fill.length) {
    issues.tell(
      "model.assembly",
      "range",
      [...fillPath, "length"],
      "Course fill length dimension name cannot be empty.",
      fill.length,
    );
    valid = false;
  } else if (spec.ordinal !== undefined && fill.length === spec.ordinal) {
    issues.tell(
      "model.assembly",
      "duplicate",
      [...fillPath, "length"],
      `Course fill length "${fill.length}" cannot duplicate course ordinal "${spec.ordinal}".`,
      fill.length,
    );
    valid = false;
  }
  if (spec.count !== undefined) {
    issues.tell(
      "model.assembly",
      "conflict",
      [...path, "count"],
      "A filled line course determines its copy count from remaining intervals and cannot state `count`.",
      spec.count,
    );
    valid = false;
  }
  if (spec.pattern !== undefined) {
    issues.tell(
      "model.assembly",
      "conflict",
      [...path, "pattern"],
      "A filled line course cannot state `pattern`.",
      spec.pattern.length,
    );
    valid = false;
  }
  if (spec.chain !== undefined) {
    issues.tell(
      "model.assembly",
      "conflict",
      [...path, "chain"],
      "A filled line course cannot state `chain`.",
      spec.chain.from,
    );
    valid = false;
  }
  if (spec.scatter !== undefined) {
    issues.tell(
      "model.assembly",
      "conflict",
      [...path, "scatter"],
      "A filled line course cannot state `scatter`.",
      spec.scatter.on,
    );
    valid = false;
  }
  if (spec.travels !== undefined) {
    issues.tell(
      "model.assembly",
      "conflict",
      [...path, "travels"],
      "A filled line course cannot state `travels`.",
      spec.travels.by,
    );
    valid = false;
  }
  if (spec.shape?.type !== "line") {
    issues.tell(
      "model.assembly",
      "unsupported",
      [...path, "shape"],
      "Course `fill` requires a straight `line` shape.",
      spec.shape?.type ?? null,
    );
    return null;
  }
  const line = spec.shape;
  if (line.space !== undefined) {
    issues.tell(
      "model.assembly",
      "conflict",
      [...path, "shape", "space"],
      "A filled line course cannot state `space`.",
      typeof line.space === "string" ? line.space : "octave",
    );
    valid = false;
  }
  const lineLength: number | undefined = line.length;
  if (lineLength === undefined || lineLength <= 0 || lineLength === Infinity) {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "shape", "length"],
      "A filled line course requires a positive finite `length`.",
      lineLength ?? null,
    );
    valid = false;
  }

  let most: number | undefined;
  if (spec.spacing !== undefined) {
    if (typeof spec.spacing === "object" && "most" in spec.spacing) {
      most = spec.spacing.most;
      if (most <= 0 || most === Infinity) {
        issues.tell(
          "model.assembly",
          "range",
          [...path, "spacing", "most"],
          `Filled line course spacing.most must be finite and positive; received ${most}.`,
          most,
        );
        valid = false;
      }
    } else {
      issues.tell(
        "model.assembly",
        "unsupported",
        [...path, "spacing"],
        "A filled line course accepts only `spacing: { most }`.",
        typeof spec.spacing === "number" ? spec.spacing : "least",
      );
      valid = false;
    }
  }

  const rawExcludes = fill.exclude ?? [];
  const validExcludes: (readonly [number, number])[] = [];
  for (let i: number = 0; i < rawExcludes.length; ++i) {
    const pair = rawExcludes[i]!;
    const low: number = pair[0];
    const high: number = pair[1];
    // A calculated cut may have overflowed.
    if (low > high || overflowsBinary64(low) || overflowsBinary64(high)) {
      issues.tell(
        "model.assembly",
        "range",
        [...fillPath, "exclude", i],
        `Exclude interval [${low}, ${high}] must be finite with low <= high.`,
        low,
      );
      valid = false;
      continue;
    }
    // Equal endpoints remove no length and must not split a continuous remainder.
    if (low < high) validExcludes.push([low, high]);
  }

  let intervalMode: "only" | "except" | undefined;
  let intervalSet: Set<number> | undefined;
  if (fill.intervals !== undefined) {
    const rawIntervals = fill.intervals as {
      readonly only?: readonly number[];
      readonly except?: readonly number[];
    };
    const hasOnly: boolean = rawIntervals.only !== undefined;
    const hasExcept: boolean = rawIntervals.except !== undefined;
    if (hasOnly && hasExcept) {
      issues.tell(
        "model.assembly",
        "conflict",
        [...fillPath, "intervals"],
        "Filled line course intervals cannot state both `only` and `except`.",
        null,
      );
      valid = false;
    } else if (!hasOnly && !hasExcept) {
      issues.tell(
        "model.assembly",
        "range",
        [...fillPath, "intervals"],
        "Filled line course intervals must state either `only` or `except`.",
        null,
      );
      valid = false;
    } else {
      intervalMode = hasOnly ? "only" : "except";
      const list: readonly number[] = hasOnly ? rawIntervals.only! : rawIntervals.except!;
      intervalSet = new Set();
      for (let i: number = 0; i < list.length; ++i) {
        const index: number = list[i]!;
        if (!Number.isSafeInteger(index) || index < 0) {
          issues.tell(
            "model.assembly",
            "range",
            [...fillPath, "intervals", intervalMode, i],
            `Filled line course interval index must be a nonnegative safe integer; received ${index}.`,
            index,
          );
          valid = false;
          continue;
        }
        intervalSet.add(index);
      }
    }
  }
  if (!valid || lineLength === undefined) return null;

  const filled = issues.attempt("model.assembly", fillPath, () =>
    fillLine(lineLength, line.align, validExcludes, intervalMode, intervalSet, most),
  );
  if (!filled) return null;
  const { centers, copyLengths } = filled;

  const count: number = centers.length;
  if (count < minCount || count > 0xffff_ffff) {
    issues.tell(
      "model.assembly",
      "range",
      path,
      count < minCount
        ? `Filled line course produced ${count} copies, below the least count ${minCount}.`
        : `Filled line course copy count ${count} exceeds the limit 4294967295.`,
      count,
    );
    return null;
  }
  if (count === 0) {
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
      copyLengths: [],
      stationsOf: () => [],
    };
  }

  const keys = buildCourseKeys(spec, count, path, issues);
  if (!keys) return null;

  const frames: IAutoMovieTransform[] = centers.map((center): IAutoMovieTransform => ({
    ...identity(),
    translation: {
      x: line.along === "x" ? center : 0,
      y: line.along === "y" ? center : 0,
      z: line.along === "z" ? center : 0,
    },
  }));
  return {
    count,
    closed: false,
    keys,
    frames,
    copyLengths,
    stationsOf: () => [],
  };
}

