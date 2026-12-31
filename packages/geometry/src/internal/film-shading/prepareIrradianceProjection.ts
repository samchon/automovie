import type { IAutoMovieIrradianceProbe } from "@automovie/interface";

import type { AutoMovieGeometryFilmShading } from "../../render/AutoMovieGeometryFilmShading";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import {
  type IMotionKeyFraction,
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { LOBE } from "./LOBE";
import { admitsProbe } from "./admitsProbe";
import { visitProbeDirections } from "./visitProbeDirections";

// With |weight| <= 2π/3, fewer than 2^54 terms and a final factor <= π,
// these radiances cannot overflow a coefficient. Two nonzero operands
// above the lower threshold have a normal product.
const LOW: number = powerOfTwo(-500);
const HIGH: number = powerOfTwo(500);

function ordinary(value: number): boolean {
  const magnitude: number = Math.abs(value);
  return magnitude === 0 || (magnitude >= LOW && magnitude <= HIGH);
}

type Frame = AutoMovieGeometryFilmShading.IProbeFrame;
type Pixels = AutoMovieGeometryFilmShading.IProbePixels;
type Projection = (faces: readonly Pixels[]) => IAutoMovieIrradianceProbe;

/** Retain angular weights for a bake or stream them for one cube. */
export function prepareIrradianceProjection(
  size: number,
  frames: readonly Frame[],
  retain: boolean = true,
): Projection {
  if (!Number.isSafeInteger(size) || size < 1)
    throw new Error("irradiance probe size must be a positive safe integer");
  if (frames.length !== 6)
    throw new Error("an irradiance probe needs six cube faces");
  const count: number = size * size;
  if (!Number.isSafeInteger(4 * count))
    throw new RangeError("irradiance probe RGBA offsets exceed safe integers");
  if (!retain)
    return (faces: readonly Pixels[]): IAutoMovieIrradianceProbe =>
      project(size, faces, { type: "stream", frames });
  if (!Number.isSafeInteger(54 * count))
    throw new RangeError("irradiance projection offsets exceed safe integers");

  const weights: Float64Array = new Float64Array(54 * count);
  const areas: Float64Array = visitProbeDirections(
    size,
    frames,
    (face: number, texel: number, basis: number[]): void => {
      weights.set(basis, 9 * (face * count + texel));
    },
  );
  return prepared(size, { type: "table", weights, areas });
}

interface IStream {
  readonly type: "stream";
  readonly frames: readonly Frame[];
}

interface ITable {
  readonly type: "table";
  readonly weights: Float64Array;
  readonly areas: Float64Array;
}

/** Keep the immutable table alone. Camera objects can also own pixel buffers. */
function prepared(size: number, table: ITable): Projection {
  return (faces: readonly Pixels[]): IAutoMovieIrradianceProbe =>
    project(size, faces, table);
}

function project(
  size: number,
  faces: readonly Pixels[],
  source: IStream | ITable,
): IAutoMovieIrradianceProbe {
  if (faces.length !== 6)
    throw new Error("an irradiance probe needs six cube faces");
  const count: number = size * size;
  const colors: ArrayLike<number>[] = [];
  const masks: ArrayLike<number>[] = [];
  for (const { radiance, backFaces } of faces) {
    if (radiance.length < 4 * count || backFaces.length < count)
      throw new Error("an irradiance probe face is shorter than its size");
    colors.push(radiance);
    masks.push(backFaces);
  }

  const half: number = Math.ceil(size / 2);
  const balance: Int8Array = new Int8Array(half * half);
  const coefficients: number[] = new Array<number>(27).fill(0);
  const exceptional: { sums?: IMotionKeyFraction[] } = {};
  let areas: Float64Array;
  if (source.type === "table") {
    areas = source.areas;
    let offset: number = 0;
    for (let f: number = 0; f < 6; ++f) {
      const radiance: ArrayLike<number> = colors[f]!;
      const backFaces: ArrayLike<number> = masks[f]!;
      for (let j: number = 0; j < size; ++j) {
        const row: number = Math.min(j, size - 1 - j) * half;
        for (let i: number = 0; i < size; ++i) {
          const slot: number = row + Math.min(i, size - 1 - i);
          accumulate(radiance, backFaces, j * size + i, slot, source.weights, offset);
          offset += 9;
        }
      }
    }
  } else {
    areas = visitProbeDirections(
      size,
      source.frames,
      (f: number, texel: number, basis: number[], slot: number): void => {
        accumulate(colors[f]!, masks[f]!, texel, slot, basis, 0);
      },
    );
  }

  for (let i: number = 0; i < coefficients.length; ++i) {
    const factor: number = LOBE[Math.floor(i / 3)]!;
    if (exceptional.sums === undefined) coefficients[i]! *= factor;
    else {
      const rounded: number = roundMotionKeyFraction(multiplyMotionKeyFractions(
        exceptional.sums[i]!, toMotionKeyFraction(factor),
      ));
      if (Math.abs(rounded) === Infinity)
        throw new RangeError("irradiance coefficient exceeds binary64 range");
      coefficients[i] = rounded;
    }
  }
  return { coefficients, valid: admitsProbe(size, balance, areas) };

  function accumulate(
    radiance: ArrayLike<number>,
    backFaces: ArrayLike<number>,
    texel: number,
    slot: number,
    basis: ArrayLike<number>,
    offset: number,
  ): void {
    // Four reflections on each of six faces contribute at most 24 signed votes.
    balance[slot]! += backFaces[texel] === 0 ? -1 : 1;
    const r: number = radiance[4 * texel]!;
    const g: number = radiance[4 * texel + 1]!;
    const b: number = radiance[4 * texel + 2]!;
    const safe: boolean = ordinary(r) && ordinary(g) && ordinary(b);
    for (let k: number = 0; k < 9; ++k) {
      const weight: number = basis[offset + k]!;
      if (!safe || exceptional.sums !== undefined || (weight !== 0 && Math.abs(weight) < LOW)) {
        // Snapshot the ordinary prefix once. Accumulate the remaining
        // products without rounding, including the final band scaling.
        exceptional.sums ??= coefficients.map(toMotionKeyFraction);
        const sums = exceptional.sums;
        const w: IMotionKeyFraction = toMotionKeyFraction(weight);
        for (let c: number = 0; c < 3; ++c) {
          const value: number = c === 0 ? r : c === 1 ? g : b;
          const i: number = 3 * k + c;
          sums[i] = addMotionKeyFractions(
            sums[i]!, multiplyMotionKeyFractions(w, toMotionKeyFraction(value)),
          );
        }
        continue;
      }
      coefficients[3 * k]! += r * weight;
      coefficients[3 * k + 1]! += g * weight;
      coefficients[3 * k + 2]! += b * weight;
    }
  }
}
