import type {
  IAutoMovieModelLengthShare,
  IAutoMovieModelShapeSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { radialDirections } from "../model-form/radialDirections";
import { roundSegments } from "../model-form/roundSegments";
import { perpendicularFrame } from "../rigid-transforms/perpendicularFrame";
import { rotateVector } from "../rotation/quaternion";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import {
  add,
  addScaled,
  cross,
  distance,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import type { ISkinSection } from "./ISkinSection";
import type { ISkinSurface } from "./ISkinSurface";

/**
 * Lay the surface of a tube through its sections. The section of a joint lies in the plane that
 * halves the turn, which the sum of both unit directions gives for bars of any length.
 */
export function skinTube(
  target: ISkinSurface,
  tube: IAutoMovieModelShapeSkin.ITube,
  rows: readonly ISkinSection[],
): void {
  const sides: number = tube.sides ??
    roundSegments(Math.max(...rows.flatMap((
    { across, along },
  ) => [across, along])), 360);
  if (rows.length < 2) throw new RangeError("A skin tube needs two sections");
  const last: number = rows.length - 1;
  const tangents: IAutoMovieVector3[] = [];
  let span: number = 0;
  for (let i: number = 0; i < last; ++i) {
    const a = rows[i]!.center;
    const b = rows[i + 1]!.center;
    const step: number = distance(a, b);
    if (step <= 0)
      throw new RangeError("Consecutive skin sections need distinct centers");
    span += step;
    tangents.push(normalize(subtract(b, a)));
  }
  const start: number = depth(tube.start);
  const end: number = depth(tube.end);
  // An ellipse is a circle of its larger radius pressed flat, which moves no edge
  // farther off the curve.
  const widest = (deep: number, { across, along }: ISkinSection): number => deep > 0
    ? Math.max(deep, across, along)
    : 0;
  const latitudes: number = tube.latitudes ??
    roundSegments(Math.max(widest(start, rows[0]!), widest(end, rows[last]!)), 90);
  if (latitudes < 1 || !Number.isSafeInteger(latitudes))
    throw new RangeError("A skin tube needs a positive latitude count");
  const rings: number = rows.length +
    (Number(start > 0) +
    Number(end > 0)) * (latitudes -
    1);
  target.reserve(rings * sides + 2, 6 * sides * rings);
  const circle = radialDirections(sides);
  const indices: number[] = target.indices;
  let previous: number = -1;
  let priorNormal: IAutoMovieVector3 | undefined;
  let priorAxis: IAutoMovieVector3 | undefined;
  for (const [i, row] of rows.entries()) {
    const incoming = tangents[i - 1];
    const outgoing = tangents[i];
    const normal = normalize(row.normal ?? (incoming && outgoing
      ? add(incoming, outgoing) : (incoming ?? outgoing)!));
    if (length(normal) <= 0)
      throw new RangeError("A reversing skin tube needs a section normal");
    const transported: IAutoMovieVector3 | undefined = priorNormal && priorAxis
      ? rotateVector(shortestArcBetween(priorNormal, normal), priorAxis)
      : undefined;
    // Project model X onto the section. Where X is the normal, carry
    // the previous axis by the shortest turn, or start a circular frame.
    let along = normalize(cross(normal, { x: 1, y: 0, z: 0 }));
    let across = cross(along, normal);
    if (!length(along)) {
      if (transported) across = transported;
      else {
        if (row.across !== row.along)
          throw new RangeError("A lateral oval needs a section normal independent of model X");
        across = perpendicularFrame(normal).u;
      }
      along = cross(normal, across);
    }
    // The local Z axis is opposite the ring traversal direction. Apply
    // the offset before turning the samples to match the previous ring.
    const center = row.middle
      ? addScaled(addScaled(row.center, across, row.middle[0]), along, -row.middle[1])
      : row.center;
    // A half turn of an oval leaves its dimensions unchanged. Pair
    // corresponding samples on the two rings without twisting the strip.
    if (transported && dot(transported, across) < 0) {
      across = scale(across, -1);
      along = scale(along, -1);
    }
    priorNormal = normal;
    priorAxis = across;
    const emit = target.bind(row.influences);
    if (i === 0) {
      previous = emit(addScaled(center, normal, -start));
      if (start)
        for (let k: number = latitudes -
        1; k > 0; --k)
        dome(-start, k);
    }
    ring(center, 1);
    if (i === last) {
      if (end) for (let k: number = 1; k < latitudes; ++k) dome(end, k);
      const pole: number = emit(addScaled(center, normal, end));
      for (let j: number = 0; j < sides; ++j)
        indices.push(previous + j, previous + (j + 1) % sides, pole);
    }

    // A quarter circle, as long as the depth and as wide as the section's two half axes.
    function dome(depth: number, k: number): void {
      const angle: number = (Math.PI / 2) * (k / latitudes);
      ring(
        addScaled(center, normal, depth * sinBinary64(angle)),
        cosBinary64(angle),
      );
    }

    function ring(center: IAutoMovieVector3, factor: number): void {
      const ax: number = across.x * (row.across * factor);
      const ay: number = across.y * (row.across * factor);
      const az: number = across.z * (row.across * factor);
      const bx: number = along.x * (row.along * factor);
      const by: number = along.y * (row.along * factor);
      const bz: number = along.z * (row.along * factor);
      const cx: number = center.x;
      const cy: number = center.y;
      const cz: number = center.z;
      let first: number = -1;
      for (let j: number = 0; j < circle.length; ++j) {
        const d = circle[j]!;
        const index: number = emit({
          x: cx + ax * d.x + bx * d.y,
          y: cy + ay * d.x + by * d.y,
          z: cz + az * d.x + bz * d.y,
        });
        if (first < 0) first = index;
      }
      for (let j: number = 0; j < sides; ++j) {
        const next: number = j + 1 === sides ? 0 : j + 1;
        if (first === previous + 1)
          indices.push(previous, first + next, first + j);
        else indices.push(previous + j, previous + next, first + j,
          first + j, previous + next, first + next);
      }
      previous = first;
    }
  }

  function depth(
    spec: number | IAutoMovieModelLengthShare | undefined,
  ): number {
    const value: number = typeof spec === "object"
      ? spec.share * span
      : (spec ?? 0);
    // Multiplying share * span can overflow binary64.
    if (value < 0 || value === Infinity)
      throw new RangeError("Invalid skin dome depth");
    return value;
  }
}
