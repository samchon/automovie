import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import type { IGarmentBind } from "./IGarmentBind";

/** The source's `FLT_EPSILON`. */
const EPSILON: number = AutoMovieGeometryBinary64Operations.powBinary64(2, -23);

/** What the source keeps of one face until all faces are read. */
interface IFace extends Omit<IGarmentBind, "influence"> {
  /** Angle between the directions to both edges' middles. */
  middle: number;
  /** Angles from those directions to the corner and to the point. */
  corner: readonly [number, number];
  point: [number, number];
  scales: readonly [number, number];
  scale: number;
  angular: number;
  projected: number;
  distance: number;
}

/**
 * Share a point of cloth among the skin faces around its nearest vertex.
 *
 * Blender 93044e114a, `modifiers/intern/MOD_surfacedeform.cc`,
 * `isPolyValid`, `computeBindWeights` and `bindVert`, for triangles: every
 * face weighs by the angle the point keeps from the edges it shares with its
 * neighbours and by the point's distance from its middle, so the cloth moves
 * from face to face without a step. On a triangle the source's three ways to
 * state the foot on a face are the same barycentric weights.
 *
 * @param fan Rows of the faces around the vertex, each from that vertex on.
 * @returns The faces that carry the point, or `null` beside a degenerate face.
 */
export function bindGarmentPoint(
  positions: ArrayLike<number>,
  point: readonly [number, number, number],
  fan: readonly (readonly [number, number, number])[],
): IGarmentBind[] | null {
  const faces: IFace[] = [];
  for (const rows of fan) {
    const face: IFace | null = readFace(positions, point, rows);
    if (!face) return null;
    faces.push(face);
  }
  const average: number = faces.reduce((sum, one) => sum + one.distance, 0) / faces.length;
  let atCentre: boolean = faces.some((one) => one.distance < EPSILON);
  let overCentre: boolean = atCentre || faces.some((one) => one.projected < EPSILON);
  let alongEdge: boolean = false;
  if (!overCentre) {
    if (faces.some(({ scale, point: [a, b] }) => scale < EPSILON || a + b < EPSILON)) return null;
    weighAngles(faces);
    for (const face of faces) {
      const [a, b] = [face.point[0] / face.corner[0], face.point[1] / face.corner[1]];
      const near: 0 | 1 = a < b ? 0 : 1;
      // Both exceed one only by rounding, over the corner itself.
      const share: number = Math.sin(Math.min(a, b, 1) * Math.PI / 2);
      let side: number = face.point[near] / Math.max(face.point[near], face.middle);
      const other: number = face.point[1 - near]!;
      side /= side + other / Math.max(other, face.middle);
      side = side * side / (side * side + (1 - side) * (1 - side));
      face.projected = fade(face.projected / mix(
        face.scale,
        mix(face.scales[1 - near]!, face.scales[near], side),
        share,
      ));
      face.distance = fade(face.distance / average);
      if (face.distance < EPSILON) {
        atCentre = true;
        overCentre = true;
      } else if (face.projected < EPSILON) overCentre = true;
      else if (face.angular < EPSILON) alongEdge = true;
    }
  } else if (!atCentre)
    for (const face of faces) {
      face.distance = fade(face.distance / average);
      if (face.distance < EPSILON) atCentre = true;
    }
  const weights: number[] = faces.map(({ angular, projected, distance, middle }): number => {
    const weight: number = atCentre
      ? Number(distance < EPSILON)
      : overCentre
        ? projected < EPSILON ? 1 / distance : 0
        : alongEdge
          ? angular < EPSILON ? 1 / projected / distance : 0
          : 1 / angular / projected / distance;
    return weight * middle / Math.PI;
  });
  const total: number = weights.reduce((sum, weight) => sum + weight, 0);
  // Detects arithmetic overflow in reciprocal face-weight sum.
  if (total <= 0 || total === Infinity) return null;
  // Renormalize the retained fan. Otherwise discarding a weak face
  // scales even a rigidly translated or rotated cloth toward the origin.
  let retained = 0;
  for (const weight of weights) if (weight / total >= EPSILON) retained += weight;
  if (!(retained > 0)) return null;
  return faces.flatMap(({ rows, weights: foot, rise }, i): IGarmentBind[] =>
    weights[i]! / total >= EPSILON
      ? [{ rows, influence: weights[i]! / retained, weights: foot, rise }]
      : []);
}

/** Read one face in its own plane, with the corner at the origin. */
function readFace(
  positions: ArrayLike<number>,
  point: readonly [number, number, number],
  rows: readonly [number, number, number],
): IFace | null {
  const [i, j, k] = [3 * rows[0], 3 * rows[1], 3 * rows[2]];
  const x: number = positions[j]! - positions[i]!;
  const y: number = positions[j + 1]! - positions[i + 1]!;
  const z: number = positions[j + 2]! - positions[i + 2]!;
  const u: number = positions[k]! - positions[i]!;
  const v: number = positions[k + 1]! - positions[i + 1]!;
  const w: number = positions[k + 2]! - positions[i + 2]!;
  const length: number = Math.hypot(x, y, z);
  const normal: Vector = [y * w - z * v, z * u - x * w, x * v - y * u];
  const area: number = Math.hypot(...normal);
  const back: number = Math.hypot(u, v, w);
  const across: number = Math.hypot(u - x, v - y, w - z);
  if (!(length >= EPSILON && back >= EPSILON && across >= EPSILON && area > 0)) return null;
  const next: Flat = [length, 0];
  const last: Flat = [(x * u + y * v + z * w) / length, area / length];
  // No two edges in a row may go the same way.
  const ways: readonly Flat[] = [
    [1, 0],
    [(last[0] - length) / across, last[1] / across],
    [-last[0] / back, -last[1] / back],
  ];
  if (ways.some((way, n) => 1 - dot(way, ways[(n + 1) % 3]!) < EPSILON)) return null;

  const px: number = point[0] - positions[i]!;
  const py: number = point[1] - positions[i + 1]!;
  const pz: number = point[2] - positions[i + 2]!;
  const [nx, ny, nz]: Vector = [normal[0] / area, normal[1] / area, normal[2] / area];
  const rise: number = px * nx + py * ny + pz * nz;
  const flat: Flat = [
    (px * x + py * y + pz * z) / length,
    (px * (ny * z - nz * y) + py * (nz * x - nx * z) + pz * (nx * y - ny * x)) / length,
  ];
  const toLast: number = flat[1] / last[1];
  const toNext: number = (flat[0] - toLast * last[0]) / length;
  const centre: Flat = [(length + last[0]) / 3, last[1] / 3];
  const middles: readonly [Flat, Flat] = [
    [last[0] / 2 - centre[0], last[1] / 2 - centre[1]],
    [length / 2 - centre[0], -centre[1]],
  ];
  const scales: readonly [number, number] = [
    Math.abs(cross(last, centre)) / back,
    Math.abs(cross(next, centre)) / length,
  ];
  const middle: number = Math.abs(turn(middles[0], middles[1]));
  const corners: Flat = [turn([-centre[0], -centre[1]], middles[0]), turn([-centre[0], -centre[1]], middles[1])];
  const corner: Flat = [Math.abs(corners[0]), Math.abs(corners[1])];
  if (Math.min(...scales, middle, ...corner) < EPSILON) return null;

  const out: Flat = [flat[0] - centre[0], flat[1] - centre[1]];
  const projected: number = Math.hypot(...out);
  const angles: [number, number] = [
    turn(out, middles[0]) * Math.sign(corners[0]),
    turn(out, middles[1]) * Math.sign(corners[1]),
  ];
  if (angles[0] <= 0 && angles[1] <= 0)
    if (angles[0] < angles[1]) angles[0] = middle - angles[1];
    else angles[1] = middle - angles[0];
  let scale: number = area / 2 / across * Math.SQRT2;
  if (toNext > 0 && toLast > 0 && toNext + toLast < 1)
    scale = mix(scale, (scales[0] + scales[1]) / 2, Math.min(projected / Math.min(...scales), 1));
  return {
    rows,
    weights: [1 - toNext - toLast, toNext, toLast],
    rise,
    middle,
    corner,
    point: [Math.max(0, angles[0]), Math.max(0, angles[1])],
    scales,
    scale,
    angular: 1,
    projected,
    distance: Math.hypot(projected, rise),
  };
}

type Flat = readonly [number, number];
type Vector = readonly [number, number, number];

/** Multiply in, for both faces of each edge at the vertex, how near the point is to it. */
function weighAngles(faces: readonly IFace[]): void {
  const edges: Map<number, [IFace, 0 | 1][]> = new Map();
  for (const face of faces)
    for (const [edge, row] of [[0, face.rows[2]], [1, face.rows[1]]] as const) {
      const sides: [IFace, 0 | 1][] = edges.get(row) ?? [];
      if (!sides.length) edges.set(row, sides);
      sides.push([face, edge]);
    }
  for (const sides of edges.values()) {
    const shares: number[] = sides.map(([face, edge]) =>
      Math.sin(Math.min(face.point[edge] / face.middle, 1) * Math.PI / 2));
    const first: number = shares[0]!;
    const share: number = first * (shares[1] ?? first);
    for (const [face] of sides) face.angular *= share;
  }
}

/** The fourth power, the source's default `falloff`. */
function fade(value: number): number {
  return (value ** 2) ** 2;
}

/** The source's `interpf`: `t` of the first value and the rest of the second. */
function mix(a: number, b: number, t: number): number {
  return t * a + (1 - t) * b;
}

function dot(a: Flat, b: Flat): number {
  return a[0] * b[0] + a[1] * b[1];
}

function cross(a: Flat, b: Flat): number {
  return a[0] * b[1] - a[1] * b[0];
}

/** Signed angle from one direction to another, the source's `angle_signed_v2v2`. */
function turn(a: Flat, b: Flat): number {
  return Math.atan2(cross(b, a), dot(a, b));
}
