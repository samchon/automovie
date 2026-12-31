import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieHeightRule,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareGroundAxes } from "../graded-ground/prepareGroundAxes";
import { weldDistance } from "../mesh-topology/weldDistance";
import { listGroundCorners } from "../surface-gap/listGroundCorners";
import type { IGroundRule } from "../surface-ground/IGroundRule";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import type { ISurfaceCrossing } from "./ISurfaceCrossing";
import type { ISurfaceLineBody } from "./ISurfaceLineBody";
import { prepareGroundBend } from "./prepareGroundBend";
import { prepareLatticeCrossing } from "./prepareLatticeCrossing";
import { prepareTriangleLine } from "./prepareTriangleLine";

/**
 * Prepare the face of a ground, read from its rule and not from a drawing of it.
 *
 * Straight down or up the rule gives the height at once. Along any other line a level, a plane and a
 * height grid are solved in closed form over each cell. Relief with beds has no closed form. There the
 * triangles that it is drawn in give each place within their own error, and Newton's method takes it
 * onto the rule. The rim of a ground has no side that a line could meet.
 */
export function prepareGroundLine(
  ground: IAutoMovieEnvironmentGroundGeometry,
): ISurfaceLineBody {
  const { rule, boundary, holes } = ground;
  const { height, sample }: IGroundRule = prepareGroundRule(rule);
  const within: (point: { x: number; z: number }) => boolean = prepareSurfaceContainsPoint(
    boundary,
  );
  const without: readonly ((point: { x: number; z: number }) => boolean)[] = holes.map(
    (hole) => prepareSurfaceContainsPoint(hole, false),
  );
  const reach: number = boundary.reduce(
    (most, { x, z }) => Math.max(most, Math.abs(x), Math.abs(z)),
    0,
  );
  let drawn: { readonly line: ISurfaceLineBody; readonly spread: number } | null | undefined;
  const lattice = rule.kind === "graded" ? null : prepareLatticeCrossing(rule, boundary, height);
  return {
    crossings: (from, along, start) => read(from, along, start, false),
    approach: (from, along, sunk) => read(from, along, -sunk, true),
    first: (from, along) => read(from, along, 0, true)[0] ?? null,
    bend: prepareGroundBend(rule, sample),
  };

  function read(
    from: IAutoMovieVector3,
    along: IAutoMovieVector3,
    start: number,
    short: boolean,
  ): readonly ISurfaceCrossing[] {
    const found: ISurfaceCrossing[] = [];
    const accept = (distance: number): boolean => {
      if (!(distance >= start)) return false;
      const x = from.x + distance * along.x;
      const z = from.z + distance * along.z;
      if (!covers(x, z)) return false;
      const { normal } = sample(x, z);
      if (normal === null) return false;
      found.push({ distance, normal });
      return distance > -start;
    };
    if (along.x === 0 && along.z === 0)
      accept((height(from.x, from.z) - from.y) / along.y);
    else if (rule.kind === "graded") {
      // Settling can reorder the crossings on relief.
      for (const distance of crossRelief(rule, from, along, start)) accept(distance);
    } else if (short) {
      // A rounded end may land just beyond its cell. Keep that reading
      // but only end the walk for a meeting within the cell.
      lattice!(from, along, start, accept);
    } else {
      for (const distance of lattice!(from, along, start)) accept(distance);
    }
    return found.sort((a, b) => a.distance - b.distance);
  }

  function covers(x: number, z: number): boolean {
    if (rule.kind === "graded") {
      const { extent } = rule;
      const own = prepareGroundAxes(extent, extent.along).own(x, z);
      if (
        own.x < 0 ||
        own.x > extent.width ||
        own.z < 0 ||
        own.z > extent.depth
      )
        return false;
    }
    return within({ x, z }) && !without.some((hole) => hole({ x, z }));
  }

  function crossRelief(
    relief: IAutoMovieHeightRule.IGraded,
    from: IAutoMovieVector3,
    along: IAutoMovieVector3,
    start: number,
  ): readonly number[] {
    if (drawn === undefined) drawn = draw();
    if (drawn === null) return [];
    const { line, spread } = drawn;
    return line.crossings(from, along, start - 4 * Math.max(spread, relief.tolerance)).map(
      ({ distance }) => settle(from, along, distance, spread),
    );
  }

  /** The triangles of the face, which alone look up. The walls stand straight and an underside looks down. */
  function draw(): { readonly line: ISurfaceLineBody; readonly spread: number } | null {
    // What is wrong with the ground is told by whoever prepares it as a solid.
    const all: ReturnType<typeof listGroundCorners> = listGroundCorners(
      ground,
      () => undefined,
    );
    if (all === null) return null;
    const { corners, spread } = all;
    const face: number[] = [];
    for (let at: number = 0; at < corners.length; at += 9) {
      const [ax, az]: readonly [number, number] = [
        corners[at]!,
        corners[at + 2]!,
      ];
      if (
        (corners[at +
        5]! -
        az) * (corners[at +
        6]! -
        ax) >
        (corners[at +
        3]! -
        ax) * (corners[at +
        8]! -
        az)
      )
        face.push(...corners.subarray(at, at + 9));
    }
    return { line: prepareTriangleLine(Float64Array.from(face)), spread };
  }

  /** The place on the rule beside one on the triangles, or that one itself where the line only grazes the ground. */
  function settle(
    from: IAutoMovieVector3,
    along: IAutoMovieVector3,
    met: number,
    spread: number,
  ): number {
    let distance: number = met;
    let first: number | null = null;
    for (let round: number = 0; round < ROUNDS; ++round) {
      const { height: ground, normal } = sample(
        from.x + distance * along.x,
        from.z + distance * along.z,
      );
      if (normal === null) return met;
      // How fast the line rises over the ground.
      const rate: number = along.y +
        (normal.x * along.x +
        normal.z * along.z) / normal.y;
      if (rate === 0) return met;
      if (first === null) first = Math.abs(rate);
      const step: number = (from.y + distance * along.y - ground) / rate;
      distance -= step;
      if (Math.abs(step) <= weldDistance(reach))
        return Math.abs(distance - met) * first <= 4 * spread + weldDistance(reach) ? distance : met;
    }
    return met;
  }
}

/** Newton doubles the digits each time, so from a millimetre it ends after four. A line that needs more only grazes the ground. */
const ROUNDS: number = 20;
