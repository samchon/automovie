import type {
  IAutoMovieGeometryError,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometrySurfaceMarks } from "../../space/AutoMovieGeometrySurfaceMarks";
import { missGeometry } from "../geometry-result/missGeometry";
import { inverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { ISurfaceLineBody } from "../surface-line/ISurfaceLineBody";
import { prepareSurfaceLine } from "../surface-line/prepareSurfaceLine";
import { subtract } from "../vectors/vector3/subtract";
import type { ISpan } from "./ISpan";
import { depthAlong } from "./depthAlong";
import { divideNear } from "./divideNear";
import { spanSolid } from "./spanSolid";

/** Edges across the least width of what presses, which show its outline. */
const ACROSS: number = 6;

/** Share of the greatest width of a solid below which its least one is not looked at, such as that of a sole. */
const FLAT: number = 0.1;

/** Divide a surface where solids press on it, and note the depth of each corner at each second. */
export function prepareSurfaceMarks({
  positions,
  normals,
  indices,
  seconds,
  presses,
  greatest,
  keeps,
}: AutoMovieGeometrySurfaceMarks.IProps): IAutoMovieResult<
  AutoMovieGeometrySurfaceMarks.IPrepared,
  IAutoMovieGeometryError,
  AutoMovieGeometrySurfaceMarks.IPrepared
> {
  const errors: IAutoMovieGeometryError[] = [];
  const whole: ISpan = around(positions);
  /** What is near the surface: one solid at one second. */
  const near: {
    readonly body: ISurfaceLineBody;
    readonly place: IAutoMovieRigidTransform;
    readonly row: number;
    readonly span: ISpan;
    readonly size: number;
  }[] = [];
  for (const [number, { solid, places }] of presses.entries()) {
    if (solid.kind === "terrain") continue;
    const line = prepareSurfaceLine(solid);
    if (!line.success)
      errors.push(...line.errors.map((error) => ({ ...error, path: `$input.presses[${number}].solid` })));
    if (line.value === null) continue;
    const spanOf: (place: IAutoMovieRigidTransform) => ISpan = spanSolid(solid);
    const own: ISpan = spanOf({
      position: { x: 0, y: 0, z: 0 },
      rotation: inverse(solid.transform.rotation),
    });
    const widths: readonly number[] = own.most.map((value, axis) => value - own.least[axis]!);
    const size: number = Math.max(Math.min(...widths), FLAT * Math.max(...widths)) / ACROSS;
    for (const [row, place] of places.entries()) {
      if (!place) continue;
      const span: ISpan = spanOf(place);
      if (meets(span, whole)) near.push({ body: line.value, place, row, span, size });
    }
  }

  const divided: ReturnType<typeof divideNear> = divideNear(
    positions,
    indices,
    joined(near.filter(({ size }) => size > 0)),
  );
  if (!divided.whole)
    errors.push(missGeometry("surface", "The surface has too many triangles, so its dents are drawn coarser than what presses.", {
      path: "$input.presses", value: divided.indices.length / 3, expected: "Fewer places that are pressed",
      fix: "Divide the surface into several, or shorten the time in which it is seen.",
    }));
  const count: number = divided.positions.length / 3;
  const outward: Float64Array = new Float64Array(3 * count);
  outward.set(Array.from(normals));
  for (let i: number = 0; 2 * i < divided.middles.length; ++i) {
    const [a, b]: readonly number[] = [divided.middles[2 * i]!, divided.middles[2 * i + 1]!];
    const sum: readonly number[] = [0, 1, 2].map(
      (axis) => outward[3 * a! + axis]! + outward[3 * b! + axis]!,
    );
    const length: number = Math.sqrt(sum[0]! ** 2 + sum[1]! ** 2 + sum[2]! ** 2);
    for (const axis of [0, 1, 2])
      outward[3 * (positions.length / 3 + i) + axis] = length > 0 ? sum[axis]! / length : outward[3 * a! + axis]!;
  }

  /** The greatest depth of each corner in each row in which it is pressed. */
  const rows: Map<number, Map<number, number>> = new Map();
  for (const { body, place, row, span } of near) {
    const back: IAutoMovieQuaternion = inverse(place.rotation);
    for (let corner: number = 0; corner < count; ++corner) {
      const point: IAutoMovieVector3 = read(divided.positions, corner);
      if (!holds(span, point, greatest)) continue;
      const depth: number = depthAlong(
        body,
        rotateVector(back, subtract(point, place.position)),
        rotateVector(back, read(outward, corner)),
        greatest,
      );
      if (depth === 0) continue;
      const own: Map<number, number> = rows.get(corner) ?? new Map();
      rows.set(corner, own);
      own.set(row, Math.max(own.get(row) ?? 0, depth));
    }
  }
  const moved: Uint32Array = Uint32Array.from([...rows.keys()].sort((a, b) => a - b));
  const tracks: readonly ITrack[] = Array.from(moved, (corner) => trackOf(rows.get(corner)!));

  const value: AutoMovieGeometrySurfaceMarks.IPrepared = {
    middles: divided.middles,
    indices: divided.indices,
    moved,
    read: (second) => {
      const next: number = seconds.findIndex((one) => one > second);
      const row: number = next < 0 ? seconds.length - 1 : next - 1;
      if (row < 0) return new Float32Array(moved.length);
      const share: number = next < 0 ? 0 : (second - seconds[row]!) / (seconds[next]! - seconds[row]!);
      return Float32Array.from(tracks, ({ depths, highest }) => {
        const now: number = (1 - share) * (depths.get(row) ?? 0) + share * (depths.get(row + 1) ?? 0);
        const past: number = highest.filter(([at]) => at <= row).at(-1)?.[1] ?? 0;
        return Math.max(now, keeps * Math.max(now, past));
      });
    },
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

/** What is known of one corner over the rows. */
interface ITrack {
  readonly depths: ReadonlyMap<number, number>;

  /** The rows at which the corner lay deeper than ever before, with the depth. */
  readonly highest: readonly (readonly [row: number, depth: number])[];
}

function trackOf(depths: ReadonlyMap<number, number>): ITrack {
  const highest: (readonly [number, number])[] = [];
  for (const [row, depth] of [...depths].sort(([a], [b]) => a - b))
    if (depth > (highest.at(-1)?.[1] ?? 0)) highest.push([row, depth]);
  return { depths, highest };
}

/** A box in which a surface is divided to one size. */
interface ISized extends ISpan {
  readonly size: number;
}

/**
 * Give one box for all that lie within an edge of it, so that a solid that rests counts once. Each box is
 * an edge larger on every side, so it covers those that it stands for.
 */
function joined(
  boxes: readonly { readonly span: ISpan; readonly size: number }[],
): readonly ISized[] {
  const kept: { readonly span: ISpan; readonly size: number }[] = [];
  for (const box of boxes) {
    const known: boolean = kept.some(
      ({ span, size }) =>
        size === box.size &&
        [0, 1, 2].every(
          (axis) =>
            Math.abs(span.least[axis]! - box.span.least[axis]!) <= size &&
            Math.abs(span.most[axis]! - box.span.most[axis]!) <= size,
        ),
    );
    if (!known) kept.push(box);
  }
  return kept.map(({ span, size }) => ({
    least: span.least.map((value) => value - size),
    most: span.most.map((value) => value + size),
    size,
  }));
}

function around(positions: ArrayLike<number>): ISpan {
  const least: number[] = [Infinity, Infinity, Infinity];
  const most: number[] = [-Infinity, -Infinity, -Infinity];
  for (let i: number = 0; i < positions.length; ++i) {
    least[i % 3] = Math.min(least[i % 3]!, positions[i]!);
    most[i % 3] = Math.max(most[i % 3]!, positions[i]!);
  }
  return { least, most };
}

function meets(a: ISpan, b: ISpan): boolean {
  return [0, 1, 2].every(
    (axis) => a.least[axis]! <= b.most[axis]! && b.least[axis]! <= a.most[axis]!,
  );
}

/** Whether a point lies in a box or within a distance of it. */
function holds(
  { least, most }: ISpan,
  { x, y, z }: IAutoMovieVector3,
  within: number,
): boolean {
  return x >= least[0]! - within && x <= most[0]! + within &&
    y >= least[1]! - within && y <= most[1]! + within &&
    z >= least[2]! - within && z <= most[2]! + within;
}

function read(values: Float64Array, corner: number): IAutoMovieVector3 {
  return { x: values[3 * corner]!, y: values[3 * corner + 1]!, z: values[3 * corner + 2]! };
}
