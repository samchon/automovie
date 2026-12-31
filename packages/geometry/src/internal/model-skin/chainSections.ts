import type {
  IAutoMovieModelShapeSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ovalSection } from "../model-form/ovalSection";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { closestPointsBetweenSegments } from "../segment-geometry/segmentDistanceOperations";
import {
  addScaled,
  distance,
  equals,
  normalize,
  subtract,
} from "../vectors/vector3";
import type { ISkinSection } from "./ISkinSection";
import { skinBar } from "./skinBar";

/**
 * The sections of a skin along a chain of bars. Two bars meet at a joint in equal steps, and
 * each has half of the weight in the middle.
 */
export function chainSections(
  chain: IAutoMovieModelShapeSkin.IChain,
  part: (id: string) => IModelPlacement,
): ISkinSection[] {
  const { bars, joints = [], before, after } = chain;
  if (!bars.length || joints.length !== bars.length - 1)
    throw new RangeError("Provide one skin joint between each pair of bars");
  const ends = bars.map((bar) => skinBar(part(bar.part)));
  // The first two bars can both start at their shared joint. Reverse the
  // traversal only. Joint binds always use the original part frames.
  const first = ends[0]!;
  if (ends[1]?.some((p) => equals(p, first[0]))) first.reverse();
  for (let i: number = 1; i < ends.length; ++i) {
    const previous = ends[i - 1]![1];
    const pair = ends[i]!;
    if (equals(previous, pair[1])) pair.reverse();
    if (!equals(previous, pair[0]))
      throw new RangeError(`Skin bars ${bars[i - 1]!.part} and ${bars[i]!.part} must meet end to end`);
  }
  const jointsAt = joints.map(ovalSection);
  const sections = bars.map(ovalSection);
  const rows: ISkinSection[] = [];
  if (before?.within) {
    const { part: body, depth } = before.within;
    const [a, b] = skinBar(part(body));
    const { pointA, distance: gap } = closestPointsBetweenSegments(
      a,
      b,
      first[0],
      first[0],
    );
    if (gap <= 0 || depth <= 0)
      throw new RangeError("A buried section needs a positive depth and a joint off the body axis");
    const center = depth >= gap
      ? pointA
      : addScaled(first[0], subtract(pointA, first[0]), depth / gap);
    rows.push({
      center,
      ...sections[0]!,
      influences: [{ part: body, weight: 1 }],
    });
  }
  for (const [i, bar] of bars.entries()) {
    const [a, b] = ends[i]!;
    const section = sections[i]!;
    const left = i === 0 ? before : joints[i - 1];
    const right = i === bars.length - 1 ? after : joints[i];
    const span: number = distance(a, b);
    const spent: number = (left?.reach ?? 0) + (right?.reach ?? 0);
    if (span < spent)
      throw new RangeError(`Skin blend reaches overlap on ${bar.part}`);
    const direction: IAutoMovieVector3 = normalize(subtract(b, a));
    const rigid: IAutoMovieModelShapeSkin.IInfluence[] = [
      { part: bar.part, weight: 1 },
    ];
    if (!left) rows.push({ center: a, ...section, influences: rigid });
    else blend(left, i === 0 ? before!.part : bars[i - 1]!.part, true);
    if (!right) {
      if (span > spent) rows.push({ center: b, ...section, influences: rigid });
    } else blend(right, i === bars.length - 1 ? after!.part : bars[i + 1]!.part, false);

    function blend(
      spec: IAutoMovieModelShapeSkin.IBlend,
      other: string,
      start: boolean,
    ): void {
      const { reach, steps } = spec;
      if (reach <= 0 || steps < 1 || !Number.isSafeInteger(steps) ||
        (rows.length + steps) * (chain.sides ?? 4) * 6 > 0xffffffff)
        throw new RangeError(`Invalid reach or subdivision count on ${bar.part}`);
      const joint = jointsAt[start ? i - 1 : i] ?? section;
      // Emit the common joint once, and the rigid ring once if two
      // reaches end at the same station.
      const skip: boolean = start ? i !== 0 : spent === span;
      for (let k: number = skip ? 1 : 0; k <= steps; ++k) {
        const t: number = (start ? k : steps - k) / steps;
        const weight: number = (1 - t) / 2;
        const end: IAutoMovieVector3 = start ? a : b;
        const center: IAutoMovieVector3 = t === 0
          ? end
          : t === 1 && spent === span && !right
            ? b
            : addScaled(end, direction, (start ? reach : -reach) * t);
        rows.push({
          center,
          ...(start && i === 0 && k === 0 && before?.within ? { normal: direction } : {}),
          across: joint.across * (1 - t) + section.across * t,
          along: joint.along * (1 - t) + section.along * t,
          ...((joint.middle || section.middle) && {
            middle: [
              (joint.middle?.[0] ?? 0) * (1 - t) + (section.middle?.[0] ?? 0) * t,
              (joint.middle?.[1] ?? 0) * (1 - t) + (section.middle?.[1] ?? 0) * t,
            ] as const,
          }),
          influences: weight
            ? [
                { part: bar.part, weight: 1 - weight },
                { part: other, weight },
              ]
            : rigid,
        });
      }
    }
  }
  return rows;
}
