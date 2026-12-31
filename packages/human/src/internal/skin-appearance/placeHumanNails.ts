import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Tell every vertex of the nails how far it lies from the root to the free
 * border, 0 to 1, and how far beside the middle.
 *
 * The free border is an arc, so the farthest stations are a spot in its middle
 * and no band along it. The place is therefore the station plus what the arc
 * falls short of the nail's tip beside the vertex. The arc is the parabola
 * `a - b x^2` that lies nearest to the border's vertices past half of the nail,
 * where `x` runs across the nail from its middle. Its ends beside the sides of
 * the nail, `|x|` over `SIDE`, turn along the finger and are left out. A nail
 * without such a border ends straight at its last station.
 *
 * The mesh ends a nail in steps of its triangles. The arc is therefore moved to
 * the last of those vertices behind it, so the nail reaches past one everywhere
 * between its corners and an image can end it there on a smooth line.
 *
 * The sides and the root step with the triangles too. A side stands at the mean
 * of the border's vertices beside the middle of the nail, and the root is the arc
 * `c + d x^2` nearest to those behind it, moved to the foremost of them. The skin that touches a nail is placed
 * in the nail's frame as well, by its position along and across, so a place
 * between a nail and the skin is told and an image can draw all of the outline. The
 * tip of the finger turns away under the nail, so skin joined to a vertex past either
 * arc is placed past it as well.
 *
 * @param positions Flat rest positions, metres.
 * @param normals Flat unit normals, or null.
 * @param indices Triangle corners.
 * @param coordinates Owner, station and phase per vertex.
 * @param plate One per owner that is a nail.
 * @returns Place per vertex, the square of `x` and the place past the arc at the
 *   root, zero off the nails and the skin that touches them. Without normals that
 *   skin is left out, and a nail without a border at its root has its root a whole
 *   length behind it.
 */
export function placeHumanNails(
  positions: ArrayLike<number>,
  normals: ArrayLike<number> | null,
  indices: ArrayLike<number>,
  coordinates: ArrayLike<number>,
  plate: Uint8Array,
): { readonly places: Float32Array; readonly sides: Float32Array; readonly roots: Float32Array } {
  const count: number = coordinates.length / 3;
  const places: Float32Array = new Float32Array(count);
  const sides: Float32Array = new Float32Array(count);
  const roots: Float32Array = new Float32Array(count);
  if (!plate.some((owned: number): boolean => owned === 1))
    return { places, sides, roots };
  const nails: number[][] = Array.from(plate, (): number[] => []);
  for (let v: number = 0; v < count; ++v)
    if (plate[coordinates[3 * v]!] === 1) nails[coordinates[3 * v]!]!.push(v);
  const border: Uint8Array = new Uint8Array(count);
  const around: Set<number>[] = nails.map((): Set<number> => new Set());
  for (let i: number = 0; i < indices.length; i += 3) {
    const corners: number[] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    if (corners.every((v: number): boolean => plate[coordinates[3 * v]!] === 1))
      continue;
    for (const v of corners) border[v] = 1;
    const own: number | undefined = corners.map((v: number): number => coordinates[3 * v]!).find(
      (owner: number): boolean => plate[owner] === 1,
    );
    if (own !== undefined)
      for (const v of corners)
        if (plate[coordinates[3 *
        v]!] !== 1)
        around[own]!.add(v);
  }
  for (const [owner, nail] of nails.entries()) {
    const stations: number[] = nail.map(
      (v: number): number => coordinates[3 * v + 1]!,
    );
    const root: number = Math.min(...stations);
    const extent: number = Math.max(...stations) - root;
    if (nail.length === 0 || extent <= 0) continue;
    const along: number[] = stations.map(
      (station: number): number => (station - root) / extent,
    );
    const edge: number[] = nail.flatMap((v: number, i: number): number[] =>
      border[v] === 1 ? [i] : [],
    );
    const frame: INailFrame | null = normals === null
      ? null
      : frameNail(nail, along, edge, positions, normals);
    const across: number[] = nail.map(
      (v: number): number => frame?.across(v) ?? 0,
    );
    // Without a lateral frame the flanks cannot be separated from the tip.
    const free: [number, number][] = frame === null
      ? []
      : nail.flatMap((v: number, i: number): [number, number][] =>
          border[v] === 1 && along[i]! > 0.5 && Math.abs(across[i]!) < SIDE
            ? [[across[i]!, along[i]!]]
            : [],
        );
    const [a, b]: [number, number] = fitArc(free);
    const behind: number = Math.max(
      0,
      ...free.map(([x, y]): number => a - b * x * x - y),
    );
    const back: [number, number][] = edge.flatMap(
      (i: number): [number, number][] =>
        along[i]! < 0.5 && Math.abs(across[i]!) < SIDE
          ? [[across[i]!, -along[i]!]]
          : [],
    );
    const [c, d]: [number, number] = fitArc(back);
    const ahead: number = Math.max(
      0,
      ...back.map(([x, y]): number => c - d * x * x - y),
    );
    const put = (v: number, at: number, x: number): void => {
      sides[v] = x * x;
      places[v] = at + 1 - (a - behind - b * x * x);
      roots[v] = back.length === 0 ? at + 1 : at + c - d * x * x - ahead;
    };
    nail.forEach((v: number, i: number): void => put(v, along[i]!, across[i]!));
    if (frame !== null)
      for (const v of around[owner]!) put(v, frame.along(v), frame.across(v));
  }
  if (normals === null) return { places, sides, roots };
  for (let i: number = 0; i < indices.length; ++i) {
    const skin: number = indices[i]!;
    if (plate[coordinates[3 * skin]!] === 1) continue;
    for (let k: number = i - (i % 3); k < i - (i % 3) + 3; ++k) {
      const nail: number = indices[k]!;
      if (plate[coordinates[3 *
        nail]!] !== 1 || sides[nail]! >= SIDE * SIDE)
        continue;
      if (places[nail]! > 1 - 1e-6)
        places[skin] = Math.max(places[skin]!, places[nail]! + PAST);
      if (roots[nail]! < 1e-6)
        roots[skin] = Math.min(roots[skin]!, roots[nail]! - PAST);
    }
  }
  return { places, sides, roots };
}

/** Places of any point in the frame of one nail. */
interface INailFrame {
  /** Place along the nail by the straight line nearest to its stations. */
  along(v: number): number;

  /** Place across it, -1 and 1 at the means of its sides. */
  across(v: number): number;
}

/** Own: share of a nail's half width within which its border counts as the free one. */
const SIDE: number = 0.8;

/** Own: way past an arc over which an image ends the nail there, in lengths of the nail. */
const PAST: number = 0.04;

/** Own: places along a nail between which its border runs along its sides. */
const FLANK: readonly [number, number] = [0.2, 0.6];

/** Frame of one nail, whose border's vertices are `edge`. */
function frameNail(
  nail: readonly number[],
  along: readonly number[],
  edge: readonly number[],
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
): INailFrame {
  const mean = (read: (i: number) => number): number =>
    nail.reduce((sum: number, _: number, i: number): number => sum + read(i), 0) /
      nail.length;
  const vector = (
    read: (i: number, c: number) => number,
  ): AutoMovieVector3Tuple =>
    [0, 1, 2].map((c: number): number =>
      mean((i: number): number => read(i, c)),
    ) as AutoMovieVector3Tuple;
  const middle: number = mean((i: number): number => along[i]!);
  const [ax, ay, az]: AutoMovieVector3Tuple = vector(
    (i, c) => (along[i]! - middle) * positions[3 * nail[i]! + c]!,
  );
  const [nx, ny, nz]: AutoMovieVector3Tuple = vector(
    (i, c) => normals[3 * nail[i]! + c]!,
  );
  const side: AutoMovieVector3Tuple = [
    ny * az - nz * ay,
    nz * ax - nx * az,
    nx * ay - ny * ax,
  ];
  const project = (v: number, [x, y, z]: AutoMovieVector3Tuple): number =>
    x * positions[3 *
      v]! +
      y * positions[3 * v +
      1]! +
      z * positions[3 * v +
      2]!;
  const wide: number[] = nail.map((v: number): number => project(v, side));
  let low: number = Math.min(...wide);
  let high: number = Math.max(...wide);
  // One vertex that stands out would shift the middle and the sides.
  const flank: number[] = edge.filter(
    (i: number): boolean => along[i]! >= FLANK[0] && along[i]! <= FLANK[1],
  );
  const centre: number = (low + high) / 2;
  const left: number[] = flank.map((i: number): number => wide[i]!).filter(
    (at: number): boolean => at < centre,
  );
  const right: number[] = flank.map((i: number): number => wide[i]!).filter(
    (at: number): boolean => at > centre,
  );
  if (left.length > 0 && right.length > 0) {
    low =
      left.reduce((sum: number, at: number): number => sum + at, 0) / left.length;
    high =
      right.reduce((sum: number, at: number): number => sum + at, 0) / right.length;
  }
  const half: number = (high - low) / 2;
  const axis: AutoMovieVector3Tuple = [ax, ay, az];
  const far: number[] = nail.map((v: number): number => project(v, axis));
  const at: number = mean((i: number): number => far[i]!);
  const spread: number = mean((i: number): number => {
    const delta: number = far[i]! - at;
    return delta * delta;
  });
  const slope: number = spread > 0
    ? mean((i: number): number => (far[i]! - at) * (along[i]! - middle)) / spread
    : 0;
  return {
    along: (v: number): number => middle + slope * (project(v, axis) - at),
    across: (v: number): number =>
      half > 0 ? (project(v, side) - low) / half - 1 : 0,
  };
}

/** Least squares of `y = a - b x^2`, straight at one without an arc. */
function fitArc(
  points: readonly (readonly [x: number, y: number])[],
): [a: number, b: number] {
  if (points.length === 0) return [1, 0];
  let square: number = 0;
  let height: number = 0;
  for (const [x, y] of points) {
    square += x * x / points.length;
    height += y / points.length;
  }
  let spread: number = 0;
  let fall: number = 0;
  for (const [x, y] of points) {
    const delta: number = x * x - square;
    spread += delta * delta;
    fall -= delta * (y - height);
  }
  const b: number = spread > 0 ? Math.max(0, fall / spread) : 0;
  return [height + b * square, b];
}
