import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelRepeat,
  IAutoMovieTransform,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { compose, identity, of } from "../rigid-transforms/transform";
import { prepareAxisAngle } from "../rotation/quaternion";
import { add, scale, subtract } from "../vectors/vector3";
import type { ICoursePath } from "./ICoursePath";
import { coursePath } from "./coursePath";
import { courseShare } from "./courseShare";

/** Prepare copy numbers and spacing without visiting any part. Resolve the course's frame on first use. */
export function modelCourse(spec: IAutoMovieModelRepeat): {
  count: number;
  closed: boolean;
  /** Every frame is a uniform translation from the preceding one. */
  linear: boolean;
  /** The straights and arcs on which the copies stand, if the course is made of them. */
  path: ICoursePath | null;
  /** Metres from one copy to the next along `path`, 0 without one. */
  step: number;
  suffix(index: number): string;
  frame(
    index: number,
    resolve: (at: IAutoMovieModelAnchor) => IAutoMovieTransform,
  ): IAutoMovieTransform;
  /** The frame at a way along `path`, metres. */
  frameAt(
    way: number,
    resolve: (at: IAutoMovieModelAnchor) => IAutoMovieTransform,
  ): IAutoMovieTransform;
} {
  const { course, spacing, numbers, pattern } = spec;
  let count: number | undefined = spec.count;
  const path: ICoursePath | null =
    course.type === "oval" || course.type === "path"
      ? coursePath(course)
      : null;
  const closed: boolean = course.type === "circle" || !!path?.closed;
  if (spacing !== undefined) {
    const size = typeof spacing === "number" ? spacing : "most" in spacing ? spacing.most : spacing.least;
    // Spacing must be strictly positive and bounded.
    if (size > 0 && size < Infinity) {
      // Valid positive spacing.
    } else
      throw new RangeError("A repeat needs a positive spacing");
  }
  let step: number = 0;
  if (path) {
    const { length } = path;
    if (typeof spacing === "number") {
      if (path.closed && count !== undefined)
        throw new RangeError("A distance gives the number of copies on a closed path");
      count ??= path.closed
        ? wholeAboveSteps(length, spacing)
        : wholeBelowSteps(length, spacing) + 1;
      if (!path.closed && count - 1 > wholeBelowSteps(length, spacing))
        throw new RangeError(`${count} copies do not fit on a path of ${length} m`);
      step = spacing;
    } else {
      if ((spacing === undefined) === (count === undefined))
        throw new RangeError("Copies along a path need a spacing or a count");
      const open: number = path.closed ? 0 : 1;
      const steps: number = spacing === undefined
        ? count! - open
        : "most" in spacing
          ? wholeAboveSteps(length, spacing.most)
          : Math.max(1, wholeBelowSteps(length, spacing.least));
      count = steps + open;
      // One copy on an open path has no step.
      step = steps > 0 ? length / steps : length;
    }
  } else if (course.type === "line") {
    const { length, space = "between" } = course;
    if (length !== undefined) {
      // Line length must be strictly positive and bounded.
      if (length > 0 && length < Infinity) {
        // Valid line length.
      } else
        throw new RangeError("Nonpositive line length");
    }
    if (length !== undefined && count === undefined && spacing !== undefined) {
      if (typeof spacing === "number") {
        if (space !== "start" && course.space)
          throw new RangeError("Only start spacing accepts a fixed step");
        count =
          space === "start"
            ? wholeAboveSteps(length, spacing)
            : wholeBelowSteps(length, spacing) + 1;
      } else {
        if (typeof space === "object")
          throw new RangeError("An octave requires a fixed count");
        const steps = "most" in spacing
          ? wholeAboveSteps(length, spacing.most)
          : wholeBelowSteps(length, spacing.least);
        count = steps + (space === "between" ? 1 : space === "evenly" ? -1 : 0);
      }
    } else if (
      length === undefined ? typeof spacing !== "number" : spacing !== undefined
    )
      throw new RangeError("Choose two of count, spacing and line length");
  } else if (spacing !== undefined)
    throw new RangeError("Unexpected course spacing");
  else if (course.type === "places") {
    if (spec.at)
      throw new RangeError("A repeat over places states no frame of its own");
    count ??= course.places.length;
    if (count > course.places.length)
      throw new RangeError(`${count} copies need as many places, not ${course.places.length}`);
  }
  if (
    count === undefined ||
    !Number.isSafeInteger(count) ||
    count < 1 || count > 0xffff_ffff
  )
    throw new RangeError("A repeat needs a whole number of copies, one at least and at most 4294967295");
  const size = count;
  // Line pattern weights must be positive and bounded.
  if (pattern && (course.type !== "line" || !spec.count || typeof spacing !== "number" ||
    !pattern.length || !pattern.every((k: number): boolean => k > 0 && k < Infinity)))
    throw new RangeError("Invalid line pattern");
  if (numbers && (numbers.length !== size || new Set(numbers).size !== size ||
    spec.first !== undefined || spec.step !== undefined)) throw new RangeError("Invalid copy numbers");
  let cyclePrefix: readonly number[] | null = null;
  let cycleSpan: number = 0;
  if (course.type === "line" && typeof spacing === "number" && pattern) {
    const prefix: number[] = [0];
    for (let i: number = 0; i < pattern.length; ++i)
      prefix.push(prefix[i]! + spacing * pattern[i]!);
    cyclePrefix = prefix;
    cycleSpan = prefix[pattern.length]!;
  }
  const lineDistance = (index: number): number => {
    const fixedStep: number = spacing as number;
    if (!cyclePrefix || !pattern) return index * fixedStep;
    const cycles: number = Math.floor(index / pattern.length);
    return cycles * cycleSpan + cyclePrefix[index - cycles * pattern.length]!;
  };
  const turn = prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const cache: Map<number, IAutoMovieTransform> = new Map();
  let lastResolve: ((at: IAutoMovieModelAnchor) => IAutoMovieTransform) | undefined;
  let base: IAutoMovieTransform | undefined;
  let end: IAutoMovieTransform | undefined;
  let active: boolean = false;
  const linear = course.type === "line" && !pattern && typeof course.space !== "object";
  return { count: size, closed, linear, path, step, suffix, frame, frameAt };

  function syncResolve(
    resolve: (at: IAutoMovieModelAnchor) => IAutoMovieTransform,
  ): void {
    if (lastResolve === resolve) return;
    lastResolve = resolve;
    base = undefined;
    end = undefined;
    cache.clear();
  }

  function frameAt(
    way: number,
    resolve: (at: IAutoMovieModelAnchor) => IAutoMovieTransform,
  ): IAutoMovieTransform {
    syncResolve(resolve);
    base ??= spec.at ? resolve(spec.at) : identity();
    return compose(base, path!.at(way));
  }

  function suffix(index: number): string {
    const number = numbers?.[index] ??
      (spec.first ??
      0) + index * (spec.step ??
      1);
    if (!Number.isSafeInteger(number) || number < 0 || (spec.step ??
      1) <= 0)
      throw new RangeError("Invalid copy number");
    return String(number);
  }

  function frame(
    index: number,
    resolve: (at: IAutoMovieModelAnchor) => IAutoMovieTransform,
  ): IAutoMovieTransform {
    syncResolve(resolve);
    const known = cache.get(index);
    if (known) return known;
    if (active) throw new RangeError("Cyclic repeat placement");
    if (course.type === "places" && index >= course.places.length)
      throw new RangeError("No place beyond the last one");
    if (index === size && (course.type === "span" ||
      (course.type === "line" &&
      course.length !== undefined)) &&
      course.space !== "start") throw new RangeError("No step beyond the last copy");
    active = true;
    try {
      base ??= spec.at ? resolve(spec.at) : identity();
      if (index < 0) return base;
      const local = identity();
      let result: IAutoMovieTransform;
      switch (course.type) {
        case "places":
          result = resolve(course.places[index]!);
          cache.set(index, result);
          return result;
        case "span":
          end ??= resolve(course.to);
          result = of(add(base.translation, scale(subtract(end.translation, base.translation),
            courseShare(index, size, course.space))), base.rotation);
          cache.set(index, result);
          return result;
        case "line": {
          const span = typeof spacing === "number"
            ? lineDistance(size - 1)
            : course.length!;
          const distance = typeof spacing === "number"
            ? lineDistance(index)
            : span * courseShare(index, size, course.space);
          local.translation[course.along] =
            distance - span * (course.align === "max" ? 1 : course.align === "center" ? 0.5 : 0);
          break;
        }
        case "offset":
          local.translation =
          scale({ x: 0, y: 0, z: 0, ...course.offset }, index);
          break;
        case "circle":
          local.rotation =
          turn((course.clockwise ? -360 : 360) * index / size);
          break;
        case "helix":
          local.rotation =
          turn(index * course.angle);
          local.translation.y =
          index * course.rise;
          break;
        case "oval":
        case "path": {
          const { length } = path!;
          const way: number = index * step;
          if (!closed && way > length + weldDistance(length))
            throw new RangeError("No step beyond the end of the path");
          result = compose(base, path!.at(closed ? way % length : way));
          cache.set(index, result);
          return result;
        }
      }
      result = compose(base, local);
      cache.set(index, result);
      return result;
    } finally {
      active = false;
    }
  }
}

/**
 * Whole steps at or below `length / pitch`, deciding near-integers by the bounded
 * residual in metres rather than a count-proportional quotient tolerance.
 */
function wholeBelowSteps(length: number, pitch: number): number {
  const raw: number = length / pitch;
  const lo: number = Math.floor(raw);
  const hi: number = lo + 1;
  const bound: number = 4 * Number.EPSILON * Math.max(length, hi * pitch);
  return hi * pitch - length <= bound ? hi : lo;
}

/**
 * Whole steps at or above `length / pitch`, deciding near-integers by the bounded
 * residual in metres rather than a count-proportional quotient tolerance.
 */
function wholeAboveSteps(length: number, pitch: number): number {
  const raw: number = length / pitch;
  const lo: number = Math.floor(raw);
  if (lo >= 1) {
    const bound: number = 4 * Number.EPSILON * Math.max(length, lo * pitch);
    if (length - lo * pitch <= bound) return lo;
  }
  return Math.ceil(raw);
}
