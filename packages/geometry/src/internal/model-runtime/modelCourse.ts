import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelRepeat,
  IAutoMovieTransform,
} from "@automovie/interface";

import { compose, identity, of } from "../rigid-transforms/transform";
import { prepareAxisAngle } from "../rotation/quaternion";
import { add, scale, subtract } from "../vectors/vector3";
import { courseShare } from "./courseShare";

/** Prepare copy numbers and spacing without visiting any part. Resolve the course's frame on first use. */
export function modelCourse(spec: IAutoMovieModelRepeat): {
  count: number;
  closed: boolean;
  suffix(index: number): string;
  frame(
    index: number,
    resolve: (at: IAutoMovieModelAnchor) => IAutoMovieTransform,
  ): IAutoMovieTransform;
} {
  const { course, spacing, numbers, pattern } = spec;
  let count: number | undefined = spec.count;
  const closed = course.type === "circle" || course.type === "oval";
  if (
    spacing !== undefined &&
    (typeof spacing === "number" ? spacing : "most" in spacing ? spacing.most : spacing.least) <= 0
  )
    throw new RangeError("A repeat needs a positive spacing");
  if (course.type === "oval") {
    if (
      count !== undefined ||
      typeof spacing !== "number" ||
      course.radius <= 0 ||
      course.lap < 2 * Math.PI * course.radius
    )
      throw new RangeError("An oval repeat requires a lap, turn radius and spacing");
    count = Math.ceil(course.lap / spacing);
  } else if (course.type === "line") {
    const { length, space = "between" } = course;
    if (length !== undefined && length <= 0)
      throw new RangeError("Nonpositive line length");
    if (length !== undefined && count === undefined && spacing !== undefined) {
      if (typeof spacing === "number") {
        if (space !== "start" && course.space)
          throw new RangeError("Only start spacing accepts a fixed step");
        count =
          space === "start" ? Math.ceil(length / spacing) : Math.floor(length / spacing) + 1;
      } else {
        if (typeof space === "object")
          throw new RangeError("An octave requires a fixed count");
        const steps = "most" in spacing
          ? Math.ceil(length / spacing.most)
          : Math.floor(length / spacing.least);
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
    count < 1 ||
    count > 10000
  )
    throw new RangeError("Expected one to ten thousand copies");
  const size = count;
  if (pattern && (course.type !== "line" || !spec.count || typeof spacing !== "number" ||
    !pattern.length || pattern.some((k) => k <= 0))) throw new RangeError("Invalid line pattern");
  if (numbers && (numbers.length !== size || new Set(numbers).size !== size ||
    spec.first !== undefined || spec.step !== undefined)) throw new RangeError("Invalid copy numbers");
  const distances: number[] = [0];
  if (course.type === "line" && typeof spacing === "number")
    for (let i = 0; i < size; ++i)
      distances.push(distances[i]! + spacing * (pattern?.[i % pattern.length] ?? 1));
  const turn = prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const cache: Map<number, IAutoMovieTransform> = new Map();
  let base: IAutoMovieTransform | undefined;
  let end: IAutoMovieTransform | undefined;
  let active: boolean = false;
  return { count: size, closed, suffix, frame };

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
            ? distances[size - 1]!
            : course.length!;
          const distance = typeof spacing === "number"
            ? distances[index]!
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
        case "oval": {
          const { radius, lap } = course;
          const straight = lap / 2 - Math.PI * radius;
          const distance = index * Number(spacing);
          const back = distance >= lap / 2;
          const offset = back ? distance - lap / 2 : distance;
          const angle = Math.max(0, offset - straight) / radius;
          const sign = back ? -1 : 1;
          local.translation.x = -sign * radius * Math.cos(angle);
          local.translation.z =
            sign * (Math.min(offset, straight) - straight / 2 +
            radius * Math.sin(angle));
          local.rotation = turn((back ? 180 : 0) + angle * (180 / Math.PI));
          break;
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
