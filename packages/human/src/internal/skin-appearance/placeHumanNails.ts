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
 * @param positions Flat rest positions, metres.
 * @param normals Flat unit normals, or null.
 * @param indices Triangle corners.
 * @param coordinates Owner, station and phase per vertex.
 * @param plate One per owner that is a nail.
 * @returns Place per vertex and the square of `x`, zero off the nails.
 */
export function placeHumanNails(
  positions: ArrayLike<number>,
  normals: ArrayLike<number> | null,
  indices: ArrayLike<number>,
  coordinates: ArrayLike<number>,
  plate: Uint8Array,
): { readonly places: Float32Array; readonly sides: Float32Array } {
  const count: number = coordinates.length / 3;
  const places: Float32Array = new Float32Array(count);
  const sides: Float32Array = new Float32Array(count);
  const nails: number[][] = Array.from(plate, (): number[] => []);
  for (let v: number = 0; v < count; ++v)
    if (plate[coordinates[3 * v]!] === 1) nails[coordinates[3 * v]!]!.push(v);
  const border: Uint8Array = new Uint8Array(count);
  for (let i: number = 0; i < indices.length; i += 3) {
    const corners: number[] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    if (corners.every((v: number): boolean => plate[coordinates[3 * v]!] === 1)) continue;
    for (const v of corners) border[v] = 1;
  }
  for (const nail of nails) {
    const stations: number[] = nail.map((v: number): number => coordinates[3 * v + 1]!);
    const root: number = Math.min(...stations);
    const extent: number = Math.max(...stations) - root;
    if (nail.length === 0 || extent <= 0) continue;
    const along: number[] = stations.map((station: number): number => (station - root) / extent);
    const across: number[] = crossNail(nail, along, positions, normals);
    const free: [number, number][] = nail.flatMap((v: number, i: number): [number, number][] =>
      border[v] === 1 && along[i]! > 0.5 && Math.abs(across[i]!) < SIDE ? [[across[i]!, along[i]!]] : []);
    const [a, b]: [number, number] = fitArc(free);
    const behind: number = Math.max(0, ...free.map(([x, y]): number => a - b * x * x - y));
    nail.forEach((v: number, i: number): void => {
      sides[v] = across[i]! ** 2;
      places[v] = along[i]! + 1 - (a - behind - b * sides[v]!);
    });
  }
  return { places, sides };
}

/** Own: share of a nail's half width within which its border counts as the free one. */
const SIDE: number = 0.8;

/** Places across one nail, from -1 to 1 between its sides. */
function crossNail(
  nail: readonly number[],
  along: readonly number[],
  positions: ArrayLike<number>,
  normals: ArrayLike<number> | null,
): number[] {
  if (normals === null) return nail.map((): number => 0);
  const mean = (read: (i: number) => number): number =>
    nail.reduce((sum: number, _: number, i: number): number => sum + read(i), 0) / nail.length;
  const vector = (read: (i: number, c: number) => number): AutoMovieVector3Tuple =>
    [0, 1, 2].map((c: number): number => mean((i: number): number => read(i, c))) as AutoMovieVector3Tuple;
  const middle: number = mean((i: number): number => along[i]!);
  const [ax, ay, az]: AutoMovieVector3Tuple = vector((i, c) => (along[i]! - middle) * positions[3 * nail[i]! + c]!);
  const [nx, ny, nz]: AutoMovieVector3Tuple = vector((i, c) => normals[3 * nail[i]! + c]!);
  const side: AutoMovieVector3Tuple = [ny * az - nz * ay, nz * ax - nx * az, nx * ay - ny * ax];
  const places: number[] = nail.map((v: number): number =>
    side[0] * positions[3 * v]! + side[1] * positions[3 * v + 1]! + side[2] * positions[3 * v + 2]!);
  const low: number = Math.min(...places);
  const half: number = (Math.max(...places) - low) / 2;
  return places.map((at: number): number => half > 0 ? (at - low) / half - 1 : 0);
}

/** Least squares of `y = a - b x^2`, straight at one without an arc. */
function fitArc(points: readonly (readonly [x: number, y: number])[]): [a: number, b: number] {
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
    spread += (x * x - square) ** 2;
    fall -= (x * x - square) * (y - height);
  }
  const b: number = spread > 0 ? Math.max(0, fall / spread) : 0;
  return [height + b * square, b];
}
