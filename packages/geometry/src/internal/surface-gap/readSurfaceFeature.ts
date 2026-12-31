import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { gatherSeparationFeature } from "../shape-separation/gatherSeparationFeature";
import type { ISurfaceBend } from "./ISurfaceBend";
import type { ISurfaceDriftView } from "./ISurfaceDriftView";
import type { ISurfaceFeature } from "./ISurfaceFeature";
import { measureSurfaceFeature } from "./measureSurfaceFeature";

/**
 * Read what a convex part has in the plane of touch.
 *
 * @param local Its corners from the place of the gap, in its own frame, three numbers each.
 * @param side 0 where the outward normal is the one from A to B, 1 where it is the opposite.
 * @param slack Height within which its corners count as one feature, metres.
 * @param buffer Receives its corners in the plane, two numbers each.
 */
export function readSurfaceFeature(
  core: ISeparationCore,
  local: Float64Array,
  { u, v, normal }: ISurfaceDriftView,
  side: 0 | 1,
  slack: number,
  buffer: Float64Array,
): ISurfaceFeature {
  const { count, disc, radius } = core;
  const sign: number = side === 0 ? 1 : -1;
  const x: number = sign * normal[0]!, y: number = sign * normal[1]!, z: number = sign * normal[2]!;
  let size: number = gatherSeparationFeature(
    core, x, y, z, slack,
    u[0]!, u[1]!, u[2]!, 0,
    v[0]!, v[1]!, v[2]!, 0,
    buffer, local,
  );

  let bend: ISurfaceBend = { uu: radius, uv: 0, vv: radius };
  let lean: number = 1, sway: number = 0, stands: number = 0;
  let round: boolean = false;
  if (disc !== null) {
    const { axis, radius: wide } = disc;
    // Across both the axis and the normal runs the rim at its furthest place.
    const tx: number = axis[1]! * z - axis[2]! * y;
    const ty: number = axis[2]! * x - axis[0]! * z;
    const tz: number = axis[0]! * y - axis[1]! * x;
    const sine: number = hypotBinary64(tx, ty, tz);
    round = 2 * wide * sine <= slack;
    if (round) stands = 2 * wide * sine;
    else {
      const along: number = (tx * u[0]! + ty * u[1]! + tz * u[2]!) / sine;
      const across: number = (tx * v[0]! + ty * v[1]! + tz * v[2]!) / sine;
      const rim: number = wide / sine;
      bend = {
        uu: radius + rim * along * along,
        uv: rim * along * across,
        vv: radius + rim * across * across,
      };
      lean = sine;
      // `R t tᵀ / s` turns `t` by at most the change of the normal over `s`, twice, and changes
      // `1 / s` by that over `s²`. Within half of `s` the divisors at most double.
      sway = 6 * wide / (sine * sine);
    }
  }

  let most: number = -Infinity, least: number = Infinity;
  for (let o: number = 0; o < 3 * count; o += 3)
    most = Math.max(most, x * local[o]! + y * local[o + 1]! + z * local[o + 2]!);
  for (let o: number = 0; o < 3 * count; o += 3) {
    const height: number = x * local[o]! + y * local[o + 1]! + z * local[o + 2]!;
    if (height >= most - slack) least = Math.min(least, height);
  }
  stands += most - least;

  // Loops run counter-clockwise seen from outside, which is from below the normal for B.
  if (size > 2 && side === 1)
    for (let i: number = 0, j: number = size - 1; i < j; ++i, --j)
      for (const k of [0, 1]) {
        const held: number = buffer[2 * i + k]!;
        buffer[2 * i + k] = buffer[2 * j + k]!;
        buffer[2 * j + k] = held;
      }
  let points: Float64Array = buffer.slice(0, 2 * size);
  const { area, across } = measureSurfaceFeature(points);
  let tilt: number = 0;
  if (size > 2 && area <= slack * across) {
    // A face without width is its longest line.
    points = longest(points);
    size = 2;
  }
  if (size === 2 && across <= slack) {
    points = points.slice(0, 2);
    size = 1;
  }
  // A height that is linear over the feature rises at most by all of it over the least width.
  if (size === 2) tilt = stands / across;
  else if (size > 2) tilt = stands * across / area;

  const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i: number = 0; i < points.length; i += 2) {
    box[0] = Math.min(box[0], points[i]!);
    box[1] = Math.min(box[1], points[i + 1]!);
    box[2] = Math.max(box[2], points[i]!);
    box[3] = Math.max(box[3], points[i + 1]!);
  }
  return { points, box, bend, lean, sway, tilt, round, size: core.reach, slack };
}

/** The two corners that lie furthest along the wider direction of the plane. */
function longest(points: Float64Array): Float64Array {
  let far: number = 0;
  let from: number = 0, to: number = 0;
  for (let i: number = 0; i < points.length; i += 2)
    for (let j: number = 0; j < i; j += 2) {
      const apart: number = hypotBinary64(points[i]! - points[j]!, points[i + 1]! - points[j + 1]!);
      if (apart <= far) continue;
      far = apart;
      from = j;
      to = i;
    }
  return Float64Array.of(points[from]!, points[from + 1]!, points[to]!, points[to + 1]!);
}
