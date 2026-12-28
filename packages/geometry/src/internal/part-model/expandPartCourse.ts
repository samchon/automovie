import type {
  IAutoMovieModelRepeat,
  IAutoMoviePartCourse,
  IAutoMovieTransform,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { ICoursePath } from "../model-runtime/ICoursePath";
import type { ModelIssues } from "../model-runtime/ModelIssues";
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
    for (let i: number = 0; i < count; ++i) keys.push(String(i));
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

  const stationsOf = way
    ? alongPath(way, copies.step, (at) => copies.frameAt(at, resolve))
    : placeToPlace(frames, closed);

  return { count, closed, keys, frames, stationsOf };
}

interface IStation {
  readonly steps: number;
  readonly frame: IAutoMovieTransform;
}

function alongPath(
  path: ICoursePath,
  spacing: number,
  frame: (way: number) => IAutoMovieTransform,
): (copy: number) => readonly IStation[] {
  const { length, closed } = path;
  const turning: ReadonlyMap<number, IAutoMovieTransform> = new Map(
    path.ways.map((way): [number, IAutoMovieTransform] => [way, frame(way)]),
  );
  const same: number = weldDistance(length);
  return (copy: number): readonly IStation[] => {
    const own: number = Math.min(length, copy * spacing);
    const rest: IAutoMovieTransform = frame(own);
    const rows: IStation[] = [{ steps: 0, frame: rest }];
    for (const [way, place] of turning) {
      if (closed && way === length) continue;
      const on: number = closed && way <= own + same ? way + length : way;
      if (Math.abs(on - own) > same && !(closed && on > own + length - same))
        rows.push({ steps: (on - own) / spacing, frame: place });
    }
    if (closed) rows.push({ steps: length / spacing, frame: rest });
    return rows.sort((a, b) => a.steps - b.steps);
  };
}

function placeToPlace(
  places: readonly IAutoMovieTransform[],
  closed: boolean,
): (copy: number) => readonly IStation[] {
  const size: number = places.length;
  return (copy: number): readonly IStation[] => {
    if (size < 2)
      throw new RangeError("Copies travel between two places at least.");
    return Array.from(
      { length: closed ? size + 1 : size },
      (_, j): IStation =>
        closed
          ? { steps: j, frame: places[(copy + j) % size]! }
          : { steps: j - copy, frame: places[j]! },
    );
  };
}
