import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanHairComb } from "./IHumanHairComb";
import type { IHumanHairEar } from "./IHumanHairEar";
import type { IHumanHairShell } from "./IHumanHairShell";
import { easeHumanHair } from "./easeHumanHair";

/**
 * Comb parted hair off the face.
 *
 * A front hair crosses the forehead over the hairline toward the side of its
 * root, passes the temple and only then falls to the cut. Every step has one
 * length, so the hair keeps the length it was given.
 *
 * @reference charbaby src/charbaby/hair/length_matrix_comb.py at 047e164d
 *   (MIT), `estimate_hair_length_matrix` for the bearing at which a hair leaves
 *   the face and its length, `generate_length_locked_combed_guides` for the
 *   comb and its fairing. The fairing weighs the links instead of the points,
 *   which would close up and make a link of fixed length turn back. The part is
 *   central and no ear is tucked, so hair falls over the ear instead of behind
 *   it. The source sends every hair of the front level to the end of the face,
 *   where they pile up to a ridge over the ear and fall all at once. Here the
 *   front hair falls the more the steeper the skull gets on its way aside. Hair
 *   keeps the order in which it grows along the part: the source takes the bearing
 *   of the root, which sends the hair of the crown forward across the hair
 *   before it. No
 *   hair is held farther from the skin than it can have risen, or a short one
 *   would stand up and curl over. The source pulls hair flat to the head up to
 *   the end of the face and pushes it out to the breadth of the style just
 *   behind, which stands as a step down the side of the head. Here the breadth
 *   grows smoothly round the head and with the fall over the skull, and hair
 *   that is not yet free of it lies on the skin. All hair rooted over the
 *   temples falls as far out and as thick, or the few hairs of the crown would hang
 *   clear of the rest. The
 *   source's shell of a photographed style is the bob's own breadth here, and
 *   its nearest skin vertex is the shell of the head. The photographed style
 *   also held the hair down over the crown. Without one, its weight does.
 *
 * @param starts Follicles from the centre of the head: forward, up, right.
 * @param normals Unit outward skin normals of the follicles.
 * @param shell Skin the hair stays outside.
 * @param ears Ears that the hair goes past.
 * @param crown Thickness of the hair over the crown, metres. The source gives at
 *   least 0.016.
 */
export function prepareHumanHairComb(
  starts: Float64Array,
  normals: Float64Array,
  shell: IHumanHairShell,
  ears: readonly IHumanHairEar[],
  crown: number,
): IHumanHairComb {
  const count: number = starts.length / 3;
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (let i: number = 0; i < starts.length; ++i) {
    low[i % 3] = Math.min(low[i % 3]!, starts[i]!);
    high[i % 3] = Math.max(high[i % 3]!, starts[i]!);
  }
  // `_cranial_center` of the source.
  const cx: number = (low[0]! + high[0]!) / 2;
  const cy: number = low[1]! + 0.38 * (high[1]! - low[1]!);
  const cz: number = (low[2]! + high[2]!) / 2;
  const bearings: Float64Array = new Float64Array(count);
  const sizes: Float64Array = new Float64Array(count);
  const arch: number[] = [];
  for (let i: number = 0; i < count; ++i) {
    const x: number = starts[3 * i]! - cx;
    const y: number = starts[3 * i + 1]! - cy;
    const z: number = starts[3 * i + 2]! - cz;
    bearings[i] = DEGREE * Math.atan2(z, x);
    sizes[i] = Math.hypot(x, y, z);
    if (Math.abs(bearings[i]!) < 48 && y > 0) arch.push(starts[3 * i + 1]!);
  }
  const skull: number = sizes.slice().sort()[count >> 1]!;
  const floor: number = arch.sort((a: number, b: number): number => a - b)[Math.floor(0.12 * arch.length)] ??
    cy;

  return {
    comb(
      root: number,
      side: number,
      end: number,
      reach: number,
      length: number | null,
      path: Float64Array,
    ): void {
      const points: number = path.length / 3;
      const x0: number = starts[3 * root]!;
      const y0: number = starts[3 * root + 1]!;
      const z0: number = starts[3 * root + 2]!;
      const nx: number = normals[3 * root]!;
      const ny: number = normals[3 * root + 1]!;
      const nz: number = normals[3 * root + 2]!;
      const bearing: number = bearings[root]!;
      const polar: number = DEGREE * Math.acos((y0 - cy) / sizes[root]!);
      const loft: number = clip(1 - (polar - 12) / 96);
      const over: number = clip((108 - polar) / OUTER);
      // Hair of the front turns to the temple, and hair of the side falls almost where it grows. A
      // root before the crown counts as one at the side of the head that is as far forward.
      const ahead: number = 2 * (x0 - cx) / (high[0]! - low[0]!);
      const place: number = ahead > 0 ? DEGREE * Math.acos(Math.min(1, ahead)) : Math.abs(bearing);
      const drawn: number = FACE + (1 - FACE / 180) * place * (0.5 + 0.5 * place / 180);
      // Hair rooted low falls where it grows, or it would cross the hair that comes over it.
      const steep: number = easeHumanHair(LOW[0], LOW[1], polar);
      const exit: number = side * (drawn + steep * (Math.max(FACE, Math.abs(bearing)) - drawn));
      const way: number = wrap(exit - bearing);

      let span: number;
      if (length === null) {
        const flat: number = Math.hypot(x0 - cx, z0 - cz);
        const sweep: number = Math.abs(way) / DEGREE * (Math.max(flat, 0.55 * skull) + loft * crown) *
          (0.72 + 0.28 * Math.sin(Math.min(95, Math.max(15, polar)) / DEGREE));
        const beyond: number = Math.max(0, reach - flat) *
          (0.75 + 0.45 * Math.cos(Math.min(90, polar) / DEGREE));
        const drop: number = Math.max(0.055, y0 - end);
        // A hair that is too short would miss the level of the cut, and one too long is cut there.
        span = 1.15 * (sweep + beyond + drop);
      } else span = length;
      const step: number = span / (points - 1);

      const radius: number = Math.max(1e-4, Math.hypot(x0 - cx, z0 - cz));
      const open: number = clip(Math.abs(way) / 25);
      const lead: number = 0.85 * open * Math.sign(way);
      let px: number = 0.45 * nx - lead * (z0 - cz) / radius;
      let py: number = 0.45 * ny - 0.25 * (1 - open);
      let pz: number = 0.45 * nz + lead * (x0 - cx) / radius;
      let size: number = Math.hypot(px, py, pz) || 1;
      px /= size;
      py /= size;
      pz /= size;
      path[0] = x0;
      path[1] = y0;
      path[2] = z0;
      for (let k: number = 1; k < points; ++k) {
        const t: number = k / (points - 1);
        const at: number = 3 * k;
        const x: number = path[at - 3]!;
        const y: number = path[at - 2]!;
        const z: number = path[at - 1]!;
        const r: number = Math.max(1e-4, Math.hypot(x - cx, z - cz));
        const c: number = (x - cx) / r;
        const s: number = (z - cz) / r;
        const now: number = DEGREE * Math.atan2(z - cz, x - cx);
        const left: number = wrap(exit - now);
        const away: number = Math.abs(now);
        const face: number = clip((FACE - away) / 22);
        const cleared: number = clip((away - 40) / 30);
        const around: number = clip(Math.abs(left) / 22) * (1.90 * face + 1.10 * (1 - face)) *
          Math.sign(left);
        // Hair from higher up lies over the hair of the hairline, and not on one line with it.
        const line: number = floor + (y0 > floor ? OVERLAP : 1) * (y0 - floor) -
          TEMPLE * easeHumanHair(OPEN[0], OPEN[1], away);
        const up: number = face * (
          0.08 * Math.exp(-(((t - 0.12) / 0.18) ** 2)) + 1.8 * clip((line - y) / 0.018) -
          2.2 * clip((y - high[1]! - crown + 0.004) / 0.015)
        );
        const lift: number = (0.20 + 0.20 * loft) * Math.exp(-((t / 0.10) ** 2)) * (1 - 0.55 * face);
        const down: number = away > 95
          ? 0.85 + 0.95 * t
          : (0.25 + 0.20 * (1 - face) + STEEP * clip(2 * Math.abs(z - cz) / (high[2]! - low[2]!))) * (1 - cleared) +
            (0.60 + 1.15 * AutoMovieGeometryMath.pow(t, 0.75)) * cleared;
        const free: number = easeHumanHair(FREE[0], FREE[1], away) * easeHumanHair(0, 0.7, (high[1]! - y) / (high[1]! - cy));
        const far: number = Math.hypot(x, y, z);
        const lies: number = (shell.radius(x, y, z) + 0.0035 + over * crown * 0.55) * r / far;
        const breadth: number = lies + free * (Math.max(lies, reach * (INNER + (0.98 - INNER) * over)) - lies);
        const swell: number = Math.sin(Math.PI * Math.min(0.92, Math.max(0.05, t)));
        const out: number =
          Math.min(0.55, Math.max(-0.75 - 0.7 * (1 - free), (breadth - r) / 0.040)) * (1 - free * (1 - swell)) -
          0.24 * cleared * AutoMovieGeometryMath.pow(clip((t - 0.70) / 0.30), 1.4);
        let fx: number = lift * nx - around * s + out * c;
        let fy: number = lift * ny + up - down;
        let fz: number = lift * nz + around * c + out * s;
        for (const ear of ears) {
          const near: number = clip((EAR - measureEar(ear, x, y, z)) / 0.020);
          if (near === 0) continue;
          const share: number = 1.2 * near / Math.hypot(0.22, 0.94);
          fx -= 0.22 * share;
          fz += 0.94 * Math.sign(z) * share;
        }
        size = Math.hypot(fx, fy, fz) || 1;
        fx = 0.68 * fx / size + 0.32 * px;
        fy = 0.68 * fy / size + 0.32 * py;
        fz = 0.68 * fz / size + 0.32 * pz;
        size = Math.hypot(fx, fy, fz) || 1;
        path[at] = x + step * fx / size;
        path[at + 1] = y + step * fy / size;
        path[at + 2] = z + step * fz / size;
        // The face stays open under the hairline, or under a root at the temple.
        if (
          DEGREE * Math.abs(Math.atan2(path[at + 2]! - cz, path[at]! - cx)) < OPEN[1] && path[at + 1]! < line
        ) {
          path[at + 1] = line;
          path[at + 2]! += 0.45 * side * step;
          measure(path, at, step);
        }
        const layer: number = Math.min(0.0035 + over * crown * 0.55 * (1 - 0.55 * t), RISE * k * step);
        shell.clear(path, at, layer);
        rest(path, at, shell, layer);
        measure(path, at, step);
        px = (path[at]! - x) / step;
        py = (path[at + 1]! - y) / step;
        pz = (path[at + 2]! - z) / step;
      }

      for (let pass: number = 0; pass < 4; ++pass) {
        const held: Float64Array = path.slice();
        const link = (at: number): number => held[at]! - held[at - 3]!;
        for (let at: number = 3; at < path.length; at += 3) {
          for (let axis: number = at; axis < at + 3; ++axis)
            path[axis] = path[axis - 3]! + 0.56 * link(axis) +
              0.22 * (link(at === 3 ? axis : axis - 3) + link(at === path.length - 3 ? axis : axis + 3));
          measure(path, at, step);
          shell.clear(path, at, Math.min(0.0032, RISE * at / 3 * step));
          measure(path, at, step);
        }
      }
      cutHair(path, end);
    },
  };
}

/**
 * Lay a point over the crown on the hair under it. The hold ends where the head
 * is steep enough for the hair to hang free.
 */
function rest(
  path: Float64Array,
  at: number,
  shell: IHumanHairShell,
  layer: number,
): void {
  const x: number = path[at]!;
  const y: number = path[at + 1]!;
  const z: number = path[at + 2]!;
  const far: number = Math.hypot(x, y, z);
  const over: number = far - shell.radius(x, y, z) - layer;
  if (over <= 0) return;
  const share: number = 1 - easeHumanHair(0.25, 0.7, y / far) * over / far;
  path[at] = share * x;
  path[at + 1] = share * y;
  path[at + 2] = share * z;
}

/** Distance from a point to an ear, metres, or the comb's reach round it if that is less. */
function measureEar(
  { points }: IHumanHairEar,
  x: number,
  y: number,
  z: number,
): number {
  let least: number = EAR ** 2;
  for (let at: number = 0; at < points.length; at += 3)
    least = Math.min(
      least, (points[at]! - x) ** 2 + (points[at + 1]! - y) ** 2 + (points[at + 2]! - z) ** 2,
    );
  return Math.sqrt(least);
}

/** Put a point one step from the point before it. */
function measure(path: Float64Array, at: number, step: number): void {
  const x: number = path[at]! - path[at - 3]!;
  const y: number = path[at + 1]! - path[at - 2]!;
  const z: number = path[at + 2]! - path[at - 1]!;
  const share: number = step / (Math.hypot(x, y, z) || 1);
  path[at] = path[at - 3]! + share * x;
  path[at + 1] = path[at - 2]! + share * y;
  path[at + 2] = path[at - 1]! + share * z;
}

/** End a hair where it first meets the level of its cut, with its points spread evenly again. */
function cutHair(path: Float64Array, end: number): void {
  const last: number = path.length / 3 - 1;
  let k: number = 1;
  while (k <= last && path[3 * k + 1]! > end) ++k;
  if (k > last) return;
  const over: number = path[3 * k - 2]! - end;
  const full: number = k - 1 + over / (over + end - path[3 * k + 1]!);
  const held: Float64Array = path.slice();
  for (let i: number = 1; i <= last; ++i) {
    const place: number = full * i / last;
    const from: number = Math.min(last - 1, Math.floor(place));
    const share: number = place - from;
    for (let axis: number = 0; axis < 3; ++axis)
      path[3 * i +
        axis] =
        (1 -
        share) * held[3 * from +
        axis]! + share * held[3 * from +
        3 +
        axis]!;
  }
}

/** The same turn between -180 and 180 degrees. */
function wrap(degrees: number): number {
  return degrees - 360 * Math.round(degrees / 360);
}

function clip(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Degrees in a radian. The source states its bearings in degrees. */
const DEGREE: number = 180 / Math.PI;

/** ESTIMATE: bearing up to which the comb leads hair aside, degrees, at the temple. */
const FACE: number = 64;

/** ESTIMATE: bearings between which the edge of the open face falls, degrees, from over the outer end of the brow to the temple. */
const OPEN: readonly [number, number] = [38, 62];

/** ESTIMATE: fall of that edge from the hairline of the forehead, metres, to the height of the eye. */
const TEMPLE: number = 0.06;

/** ESTIMATE: share of its height over the hairline that a hair keeps along the edge of the face. */
const OVERLAP: number = 0.35;

/** ESTIMATE: pull down on the way aside where the skull is steepest, over the source's 0.25. */
const STEEP: number = 0.9;

/**
 * ESTIMATE: share of the breadth at which the lowest hair falls. The source's 0.76 leaves
 * the hair of the crown two centimetres clear of all others, and flat cards of it
 * show as separate lines against the light.
 */
const INNER: number = 0.96;

/** ESTIMATE: angle over the head within which hair of the hairline rises to the outer layer, degrees. */
const OUTER: number = 50;

/** ESTIMATE: angles from the top of the head between which a root stops being led aside, degrees. */
const LOW: readonly [number, number] = [40, 75];

/** ESTIMATE: bearings between which hair comes free of the skull, degrees, from beside the part to behind the ear. */
const FREE: readonly [number, number] = [30, 120];

/** Rise of a hair over the skin for its way from the root, as steep as it starts. */
const RISE: number = 0.45 / Math.hypot(0.45, 0.85);

/** Distance from an ear within which the comb goes past it, metres. */
const EAR: number = 0.026;
