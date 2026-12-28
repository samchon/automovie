import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";

/**
 * Write positions and scale-guarded smooth outward normals for one closed revolved
 * spine-and-radius surface into caller-owned arrays starting at `offset`.
 *
 * The surface starts at `(seatX, seatY, seatZ)` with normal `(0, -1, 0)`, places
 * `rings - 1` horizontal rings centered at `(rx[i], ry[i], rz[i])` with radius `rr[i]`
 * and `corners` evenly spaced azimuths around `+Y`, and closes at the tip
 * `(rx[rings - 1], ry[rings - 1], rz[rings - 1])`. Matches `buildRevolvedSpineIndices`.
 *
 * @param positions Target flat XYZ position buffer.
 * @param normals Target flat XYZ unit-normal buffer.
 * @param offset Starting scalar index (`3 * firstVertex`).
 * @param seatX Base apex X coordinate, metres.
 * @param seatY Base apex Y coordinate, metres.
 * @param seatZ Base apex Z coordinate, metres.
 * @param rx Spine X coordinates per ring station (length >= `rings`).
 * @param ry Spine Y coordinates per ring station (length >= `rings`).
 * @param rz Spine Z coordinates per ring station (length >= `rings`).
 * @param rr Ring radii per ring station (length >= `rings`).
 * @param rings Total ring stations including the terminal tip (>= 2).
 * @param corners Radial subdivisions per ring (>= 3).
 * @param cosTable Optional precomputed `cos(2*pi*j/corners)` table of length `corners`.
 * @param sinTable Optional precomputed `sin(2*pi*j/corners)` table of length `corners`.
 */
export function writeRevolvedSpineSurface(
  positions: number[] | Float32Array | Float64Array,
  normals: number[] | Float32Array | Float64Array,
  offset: number,
  seatX: number,
  seatY: number,
  seatZ: number,
  rx: ArrayLike<number>,
  ry: ArrayLike<number>,
  rz: ArrayLike<number>,
  rr: ArrayLike<number>,
  rings: number,
  corners: number,
  cosTable?: ArrayLike<number>,
  sinTable?: ArrayLike<number>,
): void {
  if (rings < 2 || corners < 3) {
    throw new RangeError("Revolved spine surface requires rings >= 2 and corners >= 3.");
  }
  let cosines: ArrayLike<number>;
  let sines: ArrayLike<number>;
  if (cosTable !== undefined && sinTable !== undefined) {
    cosines = cosTable;
    sines = sinTable;
  } else {
    const c: Float64Array = new Float64Array(corners);
    const s: Float64Array = new Float64Array(corners);
    const trig: Float64Array = new Float64Array(2);
    const step: number = (2 * Math.PI) / corners;
    for (let j: number = 0; j < corners; ++j) {
      writeSineCosine(j * step, trig, 0);
      s[j] = trig[0]!;
      c[j] = trig[1]!;
    }
    cosines = c;
    sines = s;
  }

  let cursor: number = offset;
  positions[cursor] = seatX;
  positions[cursor + 1] = seatY;
  positions[cursor + 2] = seatZ;
  normals[cursor] = 0;
  normals[cursor + 1] = -1;
  normals[cursor + 2] = 0;
  cursor += 3;

  const innerRings: number = rings - 1;
  for (let i: number = 0; i < innerRings; ++i) {
    const ringX: number = rx[i]!;
    const ringY: number = ry[i]!;
    const ringZ: number = rz[i]!;
    const ringR: number = rr[i]!;
    const belowX: number = i === 0 ? seatX : rx[i - 1]!;
    const belowY: number = i === 0 ? seatY : ry[i - 1]!;
    const belowZ: number = i === 0 ? seatZ : rz[i - 1]!;
    const belowR: number = i === 0 ? 0 : rr[i - 1]!;
    const aboveX: number = rx[i + 1]!;
    const aboveY: number = ry[i + 1]!;
    const aboveZ: number = rz[i + 1]!;
    const aboveR: number = rr[i + 1]!;
    const rise: number = aboveY - belowY;
    const aRise: number = Math.abs(rise);
    const dr: number = aboveR - belowR;
    const dx: number = aboveX - belowX;
    const dz: number = aboveZ - belowZ;
    for (let j: number = 0; j < corners; ++j) {
      const cos: number = cosines[j]!;
      const sin: number = sines[j]!;
      positions[cursor] = ringX + ringR * cos;
      positions[cursor + 1] = ringY;
      positions[cursor + 2] = ringZ + ringR * sin;
      const out: number = dr + dx * cos + dz * sin;
      const aOut: number = Math.abs(out);
      let length: number;
      if (aRise >= aOut) {
        const r: number = aRise > 0 ? aOut / aRise : 0;
        length = aRise * Math.sqrt(1 + r * r);
      } else {
        const r: number = aRise / aOut;
        length = aOut * Math.sqrt(1 + r * r);
      }
      normals[cursor] = (rise * cos) / length;
      normals[cursor + 1] = -out / length;
      normals[cursor + 2] = (rise * sin) / length;
      cursor += 3;
    }
  }

  const tipX: number = rx[innerRings]!;
  const tipY: number = ry[innerRings]!;
  const tipZ: number = rz[innerRings]!;
  const tx: number = tipX - rx[innerRings - 1]!;
  const ty: number = tipY - ry[innerRings - 1]!;
  const tz: number = tipZ - rz[innerRings - 1]!;
  const end: number = hypotBinary64(tx, ty, tz);
  positions[cursor] = tipX;
  positions[cursor + 1] = tipY;
  positions[cursor + 2] = tipZ;
  normals[cursor] = tx / end;
  normals[cursor + 1] = ty / end;
  normals[cursor + 2] = tz / end;
}
