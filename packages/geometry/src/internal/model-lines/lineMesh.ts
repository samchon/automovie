import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { roundSegments } from "../model-form/roundSegments";
import { perpendicularFrame } from "../rigid-transforms/perpendicularFrame";
import { rotateVector } from "../rotation/quaternion";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import {
  add,
  addScaled,
  cross,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import type { ILineSection } from "./ILineSection";

/**
 * Draw one closed surface along the corners of a line.
 *
 * Two bars share their corners in the plane that halves their turn. A round line carries its
 * corners from bar to bar without a twist, and a flat one lays its width along `across`,
 * square to each bar. Where the line turns back by a right angle or more, it ends
 * and begins anew in the same point.
 */
export function lineMesh(
  points: readonly IAutoMovieVector3[],
  section: ILineSection,
): IAutoMovieMesh {
  const corners: readonly ICorner[] = typeof section === "number"
    ? round(section)
    : flat(section);
  const [positions, normals, indices]: [number[], number[], number[]] = [
    [],
    [],
    [],
  ];
  const bars: readonly IBar[] = layBars(points, section);
  let shared: number | null = null;
  for (const [i, bar] of bars.entries()) {
    const start: number = shared ?? ring(bar, bar.from, null);
    if (shared === null) cap(bar, start, -1);
    const after: IBar | undefined = bars[i + 1];
    const meets: boolean = after !== undefined && dot(bar.way, after.way) > 0;
    const end: number = ring(bar, bar.to, meets ? after! : null);
    for (const [j, { next }] of corners.entries()) {
      if (next === null) continue;
      indices.push(
        start + j,
        start + next,
        end + next,
        start + j,
        end + next,
        end + j,
      );
    }
    if (!meets) cap(bar, end, 1);
    shared = meets ? end : null;
  }
  return { positions, normals, uvs: null, indices, skin: null };

  /** The corners of a bar in the plane it shares with another, or square across its end. */
  function ring(bar: IBar, at: IAutoMovieVector3, other: IBar | null): number {
    const first: number = positions.length / 3;
    const half: IAutoMovieVector3 = other ? add(bar.way, other.way) : bar.way;
    const lean: number = dot(bar.way, half);
    // Both bars show the mean of their normals, so that no edge shows between them.
    const out = (each: IBar, { s, t }: ICorner["normal"]): IAutoMovieVector3 =>
      add(scale(each.wide, s), scale(each.out, t));
    for (const { place, normal } of corners) {
      const offset: IAutoMovieVector3 = out(bar, place);
      const corner: IAutoMovieVector3 = addScaled(
        add(at, offset),
        bar.way,
        -dot(offset, half) / lean,
      );
      positions.push(corner.x, corner.y, corner.z);
      const facing: IAutoMovieVector3 = normalize(
        other ? add(out(bar, normal), out(other, normal)) : out(bar, normal),
      );
      normals.push(facing.x, facing.y, facing.z);
    }
    return first;
  }

  /** Close an end over the corners of its ring. */
  function cap(bar: IBar, ringed: number, sign: 1 | -1): void {
    const first: number = positions.length / 3;
    let count: number = 0;
    for (const [j, { next }] of corners.entries()) {
      if (next === null) continue;
      const k: number = 3 * (ringed + j);
      positions.push(positions[k]!, positions[k + 1]!, positions[k + 2]!);
      normals.push(sign * bar.way.x, sign * bar.way.y, sign * bar.way.z);
      ++count;
    }
    for (let i: number = 2; i < count; ++i)
      indices.push(first, first + (sign > 0 ? i - 1 : i), first + (sign > 0 ? i : i - 1));
  }
}

/** One straight piece. `wide`, `out` and `way` are square to each other, in this order. */
interface IBar {
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  readonly way: IAutoMovieVector3;
  readonly wide: IAutoMovieVector3;
  readonly out: IAutoMovieVector3;
}

/** A corner of the section, as lengths along `wide` and `out`. */
interface ICorner {
  readonly place: { readonly s: number; readonly t: number };
  readonly normal: { readonly s: number; readonly t: number };

  /** The corner at the other end of the side that begins here, or `null` where none does. */
  readonly next: number | null;
}

function layBars(
  points: readonly IAutoMovieVector3[],
  section: ILineSection,
): readonly IBar[] {
  const bars: IBar[] = [];
  for (let i: number = 1; i < points.length; ++i) {
    const [from, to] = [points[i - 1]!, points[i]!];
    const way: IAutoMovieVector3 = normalize(subtract(to, from));
    if (length(way) === 0) continue;
    const last: IBar | undefined = bars.at(-1);
    const side: IAutoMovieVector3 = typeof section !== "number"
      ? section.across
      : last
        ? rotateVector(shortestArcBetween(last.way, way), last.wide)
        : perpendicularFrame(way).u;
    const out: IAutoMovieVector3 = normalize(cross(way, side));
    if (length(out) === 0)
      throw new RangeError("The width of a flat line lies along one of its bars");
    bars.push({ from, to, way, wide: cross(out, way), out });
  }
  if (bars.length === 0) throw new RangeError("A line needs distinct points");
  return bars;
}

function round(radius: number): readonly ICorner[] {
  const count: number = roundSegments(radius, 360);
  return Array.from({ length: count }, (_, i): ICorner => {
    const angle: number = 2 * Math.PI * (i / count);
    const normal = { s: cosBinary64(angle), t: sinBinary64(angle) };
    return {
      place: { s: radius * normal.s, t: radius * normal.t },
      normal,
      next: (i + 1) % count,
    };
  });
}

/** Two corners for each side, so that its edges stay sharp. */
function flat(
  { width, thickness }: Exclude<ILineSection, number>,
): readonly ICorner[] {
  const [w, h] = [width / 2, thickness / 2];
  return ([[1, 0], [0, 1], [-1, 0], [0, -1]] as const).flatMap(
    ([s, t], i): ICorner[] => {
      const normal = { s, t };
      return [
        {
          place: { s: s * w + t * w, t: t * h - s * h },
          normal,
          next: 2 * i + 1,
        },
        { place: { s: s * w - t * w, t: t * h + s * h }, normal, next: null },
      ];
    },
  );
}
