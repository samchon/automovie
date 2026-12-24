import { INT16_STEPS } from "./INT16_STEPS";
import type { ISkinKeySource } from "./ISkinKeySource";
import type { ISkinSurface } from "./ISkinSurface";
import type { ISkinSurfaceCoder } from "./ISkinSurfaceCoder";

/**
 * Prepare the bytes of one skin's solved surfaces, which lose nothing and are
 * laid out for a general compressor.
 *
 * A displacement is written as its change from the vertex before. Two components
 * of a normal are written as such changes of their distance from the rest normal,
 * and the third, the one that the rest normal follows most, as its distance from
 * what the other two leave to a unit vector. The low bytes and the high bytes of
 * each column then lie together.
 *
 * Folding the sign into the lowest bit, so that small changes of either sign keep
 * a high byte of zero, is the zigzag code of Protocol Buffers.
 *
 * @reference https://github.com/zeux/meshoptimizer/blob/master/src/vertexcodec.cpp, encodeVertexBlock: changes from the vertex before, by byte columns
 */
export function prepareSkinSurfaceCoder(
  { reach, shading }: Pick<ISkinKeySource, "reach" | "shading">,
): ISkinSurfaceCoder {
  const count: number = reach.length;
  /** Each vertex's rest normal, in the steps of a surface's shading. */
  const rest: Int16Array = new Int16Array(3 * count);
  /** The component of each normal that the other two give. */
  const lead: Uint8Array = new Uint8Array(count);
  for (let i: number = 0; i < count; ++i) {
    for (let k: number = 0; k < 3; ++k) {
      rest[3 * i + k] = Math.round(shading[3 * reach[i]! + k]! * INT16_STEPS);
      if (Math.abs(rest[3 * i + k]!) > Math.abs(rest[3 * i + lead[i]!]!))
        lead[i] = k;
    }
  }

  /** The third component of vertex `i` that its other two leave to a unit vector. */
  function third(i: number, a: number, b: number): number {
    const size: number = Math.round(
      Math.sqrt(Math.max(0, INT16_STEPS * INT16_STEPS - a * a - b * b)),
    );
    return rest[3 * i + lead[i]!]! < 0 ? -size : size;
  }

  function encode(
    { unit, corrected, shading: normals, vertices, shifts, shaded, turns, missed }: ISkinSurface,
  ): Uint8Array<ArrayBuffer> {
    const plain: readonly ArrayBufferView[] = [shifts, vertices, shaded, turns];
    const lengths: readonly number[] = [...plain, corrected, normals].map(
      ({ byteLength }): number => byteLength,
    );
    const whole: number = lengths.reduce(
      (sum, length): number => sum + length,
      HEADER,
    );
    const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(
      whole + (missed === undefined ? 0 : MISS),
    );
    const header: DataView = new DataView(bytes.buffer);
    if (missed !== undefined) {
      header.setFloat64(whole, missed.load, true);
      header.setUint32(whole + 8, missed.flat, true);
      header.setUint32(
        whole + 12,
        (missed.stretched ? 1 : 0) + (missed.leaned ? 2 : 0),
        true,
      );
    }
    header.setFloat64(0, unit, true);
    lengths.forEach((length: number, i: number): void =>
      header.setUint32(8 + 4 * i, length, true),
    );
    let at: number = HEADER;
    for (const { buffer, byteOffset, byteLength } of plain) {
      bytes.set(new Uint8Array(buffer, byteOffset, byteLength), at);
      at += byteLength;
    }
    /** Write a component that changes by `by`. */
    function put(low: number, high: number, by: number): void {
      const step: number = (by << 16) >> 16;
      const folded: number = (step << 1) ^ (step >> 15);
      bytes[low] = folded;
      bytes[high] = folded >> 8;
    }
    if (corrected.length !== 0)
      for (let k: number = 0; k < 3; ++k) {
        const low: number = at + 2 * k * count;
        let last: number = 0;
        for (let i: number = 0; i < count; ++i) {
          const value: number = corrected[3 * i + k]!;
          put(low + i, low + count + i, value - last);
          last = value;
        }
      }
    at += corrected.byteLength;
    if (normals.length !== 0) {
      let lastA: number = 0;
      let lastB: number = 0;
      for (let i: number = 0; i < count; ++i) {
        const axis: number = lead[i]!;
        const a: number = 3 * i + (axis === 0 ? 1 : 0);
        const b: number = 3 * i + (axis === 2 ? 1 : 2);
        const byA: number = normals[a]! - rest[a]!;
        const byB: number = normals[b]! - rest[b]!;
        put(at + i, at + count + i, byA - lastA);
        put(at + 2 * count + i, at + 3 * count + i, byB - lastB);
        put(
          at + 4 * count + i,
          at + 5 * count + i,
          normals[3 * i + axis]! - third(i, normals[a]!, normals[b]!),
        );
        lastA = byA;
        lastB = byB;
      }
    }
    return bytes;
  }

  function decode(bytes: Uint8Array): ISkinSurface {
    const header: DataView = new DataView(
      bytes.buffer,
      bytes.byteOffset,
      bytes.byteLength,
    );
    const lengths: number[] = Array.from(
      { length: 6 },
      (_: unknown, i: number): number => header.getUint32(8 + 4 * i, true),
    );
    const whole: number = lengths.reduce(
      (sum, length): number => sum + length,
      HEADER,
    );
    const missing: boolean = bytes.byteLength === whole + MISS;
    if (
      (whole !== bytes.byteLength && !missing) ||
      lengths.slice(4).some((length: number): boolean => length !== 0 && length !== 6 * count)
    )
      throw new Error("A stored skin surface has another length.");
    let at: number = HEADER;
    /** The next plain array, in a buffer of its own. */
    function take(length: number): ArrayBuffer {
      const part: Uint8Array<ArrayBuffer> = bytes.slice(at, (at += length));
      return part.buffer;
    }
    function read(low: number, high: number): number {
      const folded: number = bytes[low]! | (bytes[high]! << 8);
      return (folded >> 1) ^ -(folded & 1);
    }
    const shifts: Float64Array = new Float64Array(take(lengths[0]!));
    const vertices: Int32Array = new Int32Array(take(lengths[1]!));
    const shaded: Int32Array = new Int32Array(take(lengths[2]!));
    const turns: Float32Array = new Float32Array(take(lengths[3]!));
    const corrected: Int16Array = new Int16Array(lengths[4]! / 2);
    const normals: Int16Array = new Int16Array(lengths[5]! / 2);
    if (corrected.length !== 0)
      for (let k: number = 0; k < 3; ++k) {
        const low: number = at + 2 * k * count;
        let last: number = 0;
        for (let i: number = 0; i < count; ++i) {
          last += read(low + i, low + count + i);
          corrected[3 * i + k] = last;
        }
      }
    at += corrected.byteLength;
    if (normals.length !== 0) {
      let lastA: number = 0;
      let lastB: number = 0;
      for (let i: number = 0; i < count; ++i) {
        const axis: number = lead[i]!;
        const a: number = 3 * i + (axis === 0 ? 1 : 0);
        const b: number = 3 * i + (axis === 2 ? 1 : 2);
        lastA += read(at + i, at + count + i);
        lastB += read(at + 2 * count + i, at + 3 * count + i);
        normals[a] = rest[a]! + lastA;
        normals[b] = rest[b]! + lastB;
        normals[3 * i +
          axis] =
          third(i, normals[a]!, normals[b]!) + read(at + 4 * count + i, at + 5 * count + i);
      }
    }
    const flags: number = missing ? header.getUint32(whole + 12, true) : 0;
    return {
      unit: header.getFloat64(0, true), corrected, shading: normals, offsets: null, vertices, shifts, shaded, turns,
      ...(missing && {
        missed: { load: header.getFloat64(whole, true), stretched: (flags & 1) !== 0, leaned: (flags & 2) !== 0, flat: header.getUint32(whole + 8, true) },
      }),
    };
  }

  return { encode, decode };
}

/** Bytes of the unit and six lengths. */
const HEADER: number = 32;

/** Bytes at the end for what a surface does not meet. One that meets all has none. */
const MISS: number = 16;
