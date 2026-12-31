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
import { fillLine } from "./fillLine";
import { sharedCourseLinks } from "./sharedCourseLinks";
import { wholeAboveSteps } from "./wholeAboveSteps";

/**
 * Prepare copy numbers and spacing without visiting any part. Resolve the course's frame on first use.
 *
 * Procedure for the shared-ends and independent-copies courses: for `sharedEnds`
 * place the first rear pin half a link before the start at rest, advance only
 * this pin along the path by one link length per signed numeric step or one
 * metre per unit in distance mode, choose from each rear pin the first point
 * ahead one link length away in a straight line, reuse it as the next rear pin,
 * and centre each frame between its pins with `+Z` toward the front pin. Require
 * an open path with turns enabled, open travel, explicit count, a positive link
 * length strictly below the path length even for one copy, and omitted spacing
 * or numeric spacing equal to the link length; subtract `(count - 1) * link`
 * from the path length even when travel is omitted and reject negative results.
 * Sample links at common travel values through left and right bends, retain only
 * the ends of each initial uniform-translation interval, check adjacent pins
 * coincide within tolerance, add midpoint translation error to tip rotation
 * displacement, estimate the subdivision count as the square root of largest
 * combined error over tolerance for a steady turn, reuse the midpoint and check
 * every resulting interval against the original tolerance. For independent
 * copies advance one pitch along an oval or path per signed numeric step or one
 * place on other courses; derive pitch from lap and count for a naturally closed
 * oval/path when spacing is equalized and keep a fixed pitch when it leaves a
 * shorter seam gap; for numeric travel check period = lap / pitch times step
 * magnitude for both signs, move the last copy across a short gap in the
 * corresponding fraction of a step and past the first position for the rest;
 * close an open path by returning from the last copy and exclude the unused
 * tail, or from the last listed place for explicit places, using one numeric
 * step or the chord length in distance mode. In distance mode measure arc length
 * on oval/path and chord elsewhere, rejecting zero-length chords including a
 * straight return; check numeric travel on a circle with coincident origins and
 * distinct orientations; weld duplicate samples at the lap seam of a rigid link
 * path before measuring copy distances, require strictly increasing distances
 * and a matching final and starting frame.
 */
export function modelCourse(spec: IAutoMovieModelRepeat): {
  count: number;
  readonly copyLengths?: readonly number[];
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
  const { course, numbers, pattern, cross } = spec;
  let { spacing } = spec;
  if (course.type === "path" && course.sharedEnds) {
    if (spec.count === undefined || (spacing !== undefined && spacing !== course.link))
      throw new RangeError("Shared ends require a count and spacing equal to the link length");
    spacing = course.link;
  }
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
  let filled: ReturnType<typeof fillLine> | undefined;
  if (spec.fill) {
    if (course.type !== "line" || (course.space !== undefined && course.space !== "start") ||
        (course.space === "start" && spec.fill.length !== undefined) || course.length === undefined ||
        course.length <= 0 || course.length === Infinity || spec.count !== undefined || pattern ||
        (spacing !== undefined && (typeof spacing === "number" || !("most" in spacing))))
      throw new RangeError("A filled repeat needs a positive line length and at most a maximum spacing");
    const excludes: (readonly [number, number])[] = [];
    for (const [low, high] of spec.fill.exclude ?? []) {
      if (low > high || low === -Infinity || high === Infinity)
        throw new RangeError("An excluded interval needs ordered finite ends");
      if (low < high) excludes.push([low, high]);
    }
    const selection = spec.fill.intervals;
    const mode = selection ? selection.only ? "only" : "except" : undefined;
    const selected = selection && new Set(selection.only ?? selection.except);
    if (selected)
      for (const index of selected)
        if (index < 0 || !Number.isSafeInteger(index))
          throw new RangeError("An interval index must be a nonnegative safe integer");
    filled = fillLine(course.length, course.align, excludes, mode, selected, spacing?.most, course.space === "start");
    count = filled.centers.length;
  } else if (path) {
    const { length } = path;
    if (typeof spacing === "number") {
      if (path.closed && count !== undefined)
        throw new RangeError("A distance gives the number of copies on a closed path");
      count ??= path.closed
        ? wholeAboveSteps(length, spacing)
        : wholeBelowSteps(length, spacing) + 1;
      // Shared pins consume a full rigid pitch. Even the last fraction
      // cannot be rounded up, since the remainder is the travel range.
      if (!path.closed && (path.chain
        ? (count - 1) * spacing > length
        : count - 1 > wholeBelowSteps(length, spacing)))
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
    count < (filled ? 0 : 1) || count > 0xffff_ffff
  )
    throw new RangeError("A repeat needs a whole number of copies, one at least and at most 4294967295");
  const size = count;
  if (cross) {
    if (course.type !== "line" || spec.count === undefined || cross.along === course.along)
      throw new RangeError("A cross repeat needs a counted line and a different axis");
    if (!Number.isSafeInteger(cross.count) || cross.count < 1 || cross.count > 0xffff_ffff / size)
      throw new RangeError("A cross repeat needs a positive whole count and at most 4294967295 copies in total");
    const first = cross.first ?? 0;
    if (!Number.isSafeInteger(first) || first < 0 || first > 0xffff_ffff ||
        cross.spacing <= 0 || cross.spacing === Infinity || (cross.count - 1) * cross.spacing === Infinity)
      throw new RangeError("A cross repeat needs a nonnegative first number and positive, finite spacing and extent");
  }
  const total = size * (cross?.count ?? 1);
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
  let links: readonly IAutoMovieTransform[] | undefined;
  let lastResolve: ((at: IAutoMovieModelAnchor) => IAutoMovieTransform) | undefined;
  let base: IAutoMovieTransform | undefined;
  let end: IAutoMovieTransform | undefined;
  let active: boolean = false;
  const linear = course.type === "line" && !cross && !filled && !pattern && typeof course.space !== "object";
  return { count: total, closed, linear, path, step, suffix, frame, frameAt,
    ...(filled && { copyLengths: filled.copyLengths }) };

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
    const primary = cross ? index % size : index;
    const number = numbers?.[primary] ??
      (spec.first ??
      0) + primary * (spec.step ??
      1);
    if (!Number.isSafeInteger(number) || number < 0 || (spec.step ??
      1) <= 0)
      throw new RangeError("Invalid copy number");
    return cross
      ? String((cross.first ?? 0) + Math.floor(index / size)) + (spec.separator ?? "-") + number
      : String(number);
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
    if (index === total && (course.type === "span" ||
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
          // Keep the counted line intact. Each succeeding line starts
          // one cross step farther away in the same anchor frame.
          const primary = cross ? index % size : index;
          if (cross) local.translation[cross.along] = Math.floor(index / size) * cross.spacing;
          if (filled) {
            local.translation[course.along] = index < size
              ? filled.centers[index]!
              : filled.ends![index - size]!;
            break;
          }
          const span = typeof spacing === "number"
            ? lineDistance(size - 1)
            : course.length!;
          const distance = typeof spacing === "number"
            ? lineDistance(primary)
            : span * courseShare(primary, size, course.space);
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
          if (path!.chain) links ??= sharedCourseLinks(path!.chain.pins(0, size));
          result = compose(base, links?.[index] ?? path!.at(closed ? way % length : way));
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
  const covered: number = hi * pitch;
  if (covered === Infinity) return lo;
  const bound: number = 4 * Number.EPSILON * Math.max(length, covered);
  return covered - length <= bound ? hi : lo;
}

