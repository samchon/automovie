import type {
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { HUMAN_BROW_LANDMARKS } from "../brow-appearance/HUMAN_BROW_LANDMARKS";
import { spanHumanBrow } from "../brow-appearance/spanHumanBrow";
import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import { HUMAN_DEFAULT_HAIRLINES } from "../scalp-hair/HUMAN_DEFAULT_HAIRLINES";
import { HUMAN_EYE_POCKET_OWNERS } from "../skin-rig/HUMAN_EYE_POCKET_OWNERS";
import { traceHumanOpeningRim } from "../skin-rig/traceHumanOpeningRim";
import type { IHumanFaceLandmarks } from "./IHumanFaceLandmarks";
import { unwrapHumanFacePoint } from "./unwrapHumanFacePoint";

/**
 * Read the landmarks of one wearer's face from the wearer's own surface.
 *
 * - The eye and its corners are those of the fissure's rim, and the brow stands over them
 *   as `spanHumanBrow` lays it.
 * - The nose root is the place of the profile that lies deepest under the line from the
 *   tip of the nose to the brow, the sellion of anthropometry.
 * - The nostril wing ends where a level section between the base and the tip of the nose
 *   lies deepest under the line from the nose to the cheek.
 * - The chin pad stands out farthest over the line from the lower lip to the menton.
 * - The forehead ends at the average hairline between the menton and the vertex.
 *
 * Where a surface has no such place, the nose root lies at the eyes, the wing under the
 * inner corner of the eye and the pad halfway down the chin.
 *
 * The unwrapping cylinder touches the nose root and both outer corners of the eyes.
 *
 * @reference [UMA](https://github.com/umasteeringgroup/UMA): a face unwrapped about an upright axis behind the nose root
 *
 * @returns The landmarks, or null when the skin has no eyes or surface to read.
 */
export function locateHumanFaceLandmarks(
  skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "restBones"> &
    Partial<Pick<IAutoMovieHumanPreparedSkin, "coordinates" | "owners">> & {
    readonly mouth: Pick<
      IAutoMovieHumanOralAnatomy,
      "stomion" | "width" | "upper" | "lower" | "subnasale" | "menton"
    >;
  },
): IHumanFaceLandmarks | null {
  const positions: ArrayLike<number> = skin.bodyMesh.positions;
  const indices: ArrayLike<number> | null = skin.bodyMesh.indices;
  const eyes: IAutoMovieResolvedBone[] = skin.restBones.filter(
    (bone: IAutoMovieResolvedBone): boolean => HUMAN_JOINT_TABLE.get(bone.bone)?.part === "Eye",
  );
  if (indices === null || eyes.length !== 2) return null;
  const eyeZ: number = 500 *
    (Math.abs(eyes[0]!.worldPosition.z) +
    Math.abs(eyes[1]!.worldPosition.z));
  const eyeY: number = 500 *
    (eyes[0]!.worldPosition.y +
    eyes[1]!.worldPosition.y);
  const { stomion, width, upper, lower, subnasale, menton }: typeof skin.mouth = skin.mouth;
  if (eyeY <= stomion) return null;

  const fissure: IFissure = openEye(skin, positions, indices, eyeZ, eyeY);
  const brow: readonly [number, number] = spanHumanBrow(fissure.inner, fissure.outer)
    .reduce((
      high: [number, number],
      place: [number, number],
    ): [number, number] => place[1] > high[1] ? place : high);
  let vertex: number = -Infinity;
  for (let i: number = 1; i < positions.length; i += 3)
    vertex = Math.max(vertex, 1000 * positions[i]!);
  const front: IFront = lookAtFace(
    positions,
    indices,
    width,
    stomion - lower - 1,
    Math.max(eyeY, brow[1]) + 1,
    menton[1],
  );

  // The profile from the tip of the nose to the brow, and its deepest place.
  let tip: number = subnasale;
  let farthest: number = -Infinity;
  for (const up of rows(subnasale, eyeY)) {
    const depth: number = front(0, up) ?? -Infinity;
    if (depth <= farthest) continue;
    farthest = depth;
    tip = up;
  }
  const root: number = depart(rows(tip, brow[1]), (up: number): number | null => front(0, up), -1)?.at ??
    eyeY;
  const before: number | null = front(0, root);
  if (before === null) return null;

  const columns: readonly number[] = rows(0, width);
  const wing: readonly [number, number] = rows(subnasale, Math.max(tip, subnasale + 1))
    .map((up: number): readonly [number, number, number] => {
      const place: IPlace | null = depart(columns, (
        across: number,
      ): number | null => front(across, up), -1);
      return place === null ? [0, 0, 0] : [place.at, up, place.by];
    })
    .reduce(
      (
        best: readonly [number, number, number],
        place: readonly [number, number, number],
      ): readonly [number, number, number] =>
        place[2] > best[2] ? place : best,
      [fissure.inner[0], (subnasale + tip) / 2, 0],
    )
    .slice(0, 2) as [number, number];
  const pad: number = depart(rows(menton[1], stomion - lower), (
    up: number,
  ): number | null => front(0, up), 1)?.at ??
    (menton[1] + stomion - lower) / 2;

  // The circle through the nose root and both outer corners.
  const depth: number = before -
    (fissure.corner ??
    front(fissure.outer[0], eyeY) ??
    before);
  const side: number = fissure.outer[0] / 1000;
  const radius: number = depth <= 0
    ? FLAT
    : Math.min(FLAT, (depth * depth + side * side) / (2 * depth));
  const axis: number = before - radius;

  const unwrap = (
    across: number,
    up: number,
    x: number | null = front(across, up),
  ): [number, number] =>
    [unwrapHumanFacePoint({ axis, radius }, x ?? before, across / 1000), up];
  const centre: number = (menton[1] + vertex) / 2;
  const inner: number = unwrap(fissure.inner[0], eyeY, fissure.foremost)[0];
  const eyeOuter: [number, number] = [
    unwrap(fissure.outer[0], eyeY, fissure.corner)[0],
    eyeY,
  ];
  return {
    axis,
    radius,
    eye: unwrap(eyeZ, eyeY, fissure.foremost),
    eyeOuter,
    eyeRadius: [(eyeOuter[0] - inner) / 2, fissure.height],
    browPeak: unwrap(...brow),
    noseRoot: [0, root],
    noseWing: unwrap(...wing),
    mouthCorner: unwrap(width, stomion),
    chin: [0, pad],
    foreheadTop: centre + HUMAN_DEFAULT_HAIRLINES.round.front * (vertex - centre),
    noseBase: subnasale,
    upperLipBorder: stomion + upper,
    lowerLipBorder: stomion - lower,
    mouthLine: stomion,
    menton: menton[1],
  };
}

/** Mean opening of both eyes: distance from the midline and height, millimetres. */
interface IFissure {
  readonly inner: readonly [number, number];
  readonly outer: readonly [number, number];
  /** Half of its height. */
  readonly height: number;
  /** Forward place of the outer corner and of its foremost edge, metres, or null without a rim. */
  readonly corner: number | null;
  readonly foremost: number | null;
}

/** Forward place of the foremost surface point behind a front-view place in millimetres. */
type IFront = (across: number, up: number) => number | null;

interface IPlace {
  readonly at: number;
  /** Distance from the line, metres. */
  readonly by: number;
}

/**
 * Between open lids a ray passes to the back of the eye's pocket, so the fissure's own rim
 * tells the eye. A skin without one takes the average face's corners about its eye centres.
 */
function openEye(
  { owners, coordinates }: Partial<Pick<IAutoMovieHumanPreparedSkin, "coordinates" | "owners">>,
  positions: ArrayLike<number>, corners: ArrayLike<number>, eyeZ: number, eyeY: number,
): IFissure {
  const sides: [number[], number[]] = [[], []];
  if (owners !== undefined && coordinates !== undefined)
    for (const vertex of traceHumanOpeningRim(corners, (v: number): boolean =>
      HUMAN_EYE_POCKET_OWNERS.has(owners[coordinates[3 * v]!]!)).keys())
      sides[positions[3 * vertex + 2]! < 0 ? 0 : 1].push(vertex);
  if (sides[0].length === 0 || sides[1].length === 0) {
    const [[inner], [outer]]: typeof HUMAN_BROW_LANDMARKS.canthi = HUMAN_BROW_LANDMARKS.canthi;
    const scale: number = (2 * eyeZ) / (inner + outer);
    return {
      inner: [scale * inner, eyeY],
      outer: [scale * outer, eyeY],
      height: (HEIGHT * scale * (outer - inner)) / 2,
      corner: null,
      foremost: null,
    };
  }
  const across = (v: number): number => Math.abs(positions[3 * v + 2]!);
  const mean = (read: (rim: readonly number[]) => number): number => (read(sides[0]) +
    read(sides[1])) /
    2;
  const end = (rim: readonly number[], sign: 1 | -1): number =>
    rim.reduce((best: number, v: number): number =>
      sign * across(v) > sign * across(best) ? v : best,
    );
  const place = (sign: 1 | -1): readonly [number, number] => [
    1000 * mean((rim: readonly number[]): number => across(end(rim, sign))),
    1000 * mean((rim: readonly number[]): number => positions[3 * end(rim, sign) + 1]!),
  ];
  const heights = (rim: readonly number[]): number[] => rim.map(
    (v: number): number => positions[3 * v + 1]!,
  );
  return {
    inner: place(-1),
    outer: place(1),
    height: 500 * mean((rim: readonly number[]): number => Math.max(...heights(rim)) - Math.min(...heights(rim))),
    corner: mean(
      (rim: readonly number[]): number => positions[3 * end(rim, 1)]!,
    ),
    foremost: Math.max(
      ...sides.flat().map((v: number): number => positions[3 * v]!),
    ),
  };
}

/** Keep the triangles that the front view of the middle of the face meets, and read them. */
function lookAtFace(
  positions: ArrayLike<number>, corners: ArrayLike<number>, width: number, ...heights: readonly number[]
): IFront {
  const [low, high]: [number, number] = [
    Math.min(...heights) / 1000,
    Math.max(...heights) / 1000,
  ];
  const reach: number = (3 * width) / 1000;
  // Centre each band on a millimetre sample so roundoff in y - low
  // cannot send adjacent samples to the same band. Include both ends
  // of each triangle's span in mesh order.
  const nearest = (y: number): number => Math.round((y - low) * 1000);
  const last: number = nearest(high);
  const band = (y: number): number => Math.max(0, Math.min(last, nearest(y)));
  const bands: number[][] = Array.from(
    { length: last + 1 },
    (): number[] => [],
  );
  for (let i: number = 0; i < corners.length; i += 3) {
    const [a, b, c]: [number, number, number] = [
      3 * corners[i]!,
      3 * corners[i + 1]!,
      3 * corners[i + 2]!,
    ];
    const bottom: number = Math.min(
      positions[a + 1]!,
      positions[b + 1]!,
      positions[c + 1]!,
    );
    const top: number = Math.max(
      positions[a + 1]!,
      positions[b + 1]!,
      positions[c + 1]!,
    );
    if (
      top >= low && bottom <= high &&
      Math.max(positions[a + 2]!, positions[b + 2]!, positions[c + 2]!) >= 0 &&
      Math.min(positions[a + 2]!, positions[b + 2]!, positions[c + 2]!) <= reach
    ) {
      const end: number = band(top);
      for (let row: number = band(bottom); row <= end; ++row)
        bands[row]!.push(a, b, c);
    }
  }
  return (across: number, up: number): number | null => {
    const z: number = across / 1000;
    const y: number = up / 1000;
    const near: readonly number[] = bands[band(y)]!;
    let best: number = -Infinity;
    for (let i: number = 0; i < near.length; i += 3) {
      const [a, b, c]: [number, number, number] = [
        near[i]!,
        near[i + 1]!,
        near[i + 2]!,
      ];
      const [ax, ay, az]: [number, number, number] = [
        positions[a]!,
        positions[a + 1]!,
        positions[a + 2]!,
      ];
      const [uy, uz]: [number, number] = [
        positions[b + 1]! - ay,
        positions[b + 2]! - az,
      ];
      const [vy, vz]: [number, number] = [
        positions[c + 1]! - ay,
        positions[c + 2]! - az,
      ];
      const area: number = uz * vy - uy * vz;
      if (area === 0) continue;
      const [py, pz]: [number, number] = [y - ay, z - az];
      const s: number = (pz * vy - py * vz) / area;
      const t: number = (uz * py - uy * pz) / area;
      if (s < 0 || t < 0 || s + t > 1) continue;
      best =
        Math.max(best, ax + s * (positions[b]! - ax) + t * (positions[c]! - ax));
    }
    return best === -Infinity ? null : best;
  };
}

/** Places a millimetre apart or less from one end to the other. */
function rows(from: number, to: number): number[] {
  const steps: number = Math.max(1, Math.ceil(to - from));
  return Array.from(
    { length: steps + 1 },
    (_: unknown, i: number): number => from + ((to - from) * i) / steps,
  );
}

/**
 * Where a profile departs farthest from the straight line between its ends, or null when
 * it stays within the thickness of a hair.
 *
 * @param sign One for a place before the line and minus one for one behind it.
 */
function depart(
  places: readonly number[],
  read: (at: number) => number | null,
  sign: 1 | -1,
): IPlace | null {
  const [first, last]: [number, number] = [
    places[0]!,
    places[places.length - 1]!,
  ];
  const from: number | null = read(first);
  const to: number | null = read(last);
  if (from === null || to === null) return null;
  let best: IPlace | null = null;
  for (let i: number = 1; i + 1 < places.length; ++i) {
    const at: number = places[i]!;
    const x: number | null = read(at);
    if (x === null) continue;
    const by: number = sign *
      (x -
      from -
      ((at -
      first) /
      (last -
      first)) * (to -
      from));
    if (by > (best?.by ?? HAIR)) best = { at, by };
  }
  return best;
}

/** Thickness of a hair, metres. */
const HAIR: number = 0.0001;

/** Radius of a face without depth, metres. */
const FLAT: number = 1;

/** ESTIMATE: height of an open eye over its width, for a skin whose eyes have no opening. */
const HEIGHT: number = 0.35;
