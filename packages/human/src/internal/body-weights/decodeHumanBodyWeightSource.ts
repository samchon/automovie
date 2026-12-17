import type { IHumanBodyWeightSource } from "./IHumanBodyWeightSource";

/**
 * Decode a base64-encoded body weight source once per immutable source object
 * without per-byte JS callback boxing.
 */
export function decodeHumanBodyWeightSource(source: IHumanBodyWeightSource): {
  readonly positions: Float32Array;
  readonly indices: number[];
  readonly starts: Uint32Array;
  readonly slots: Uint8Array;
  readonly weights: Float32Array;
} {
  let cached:
    | {
        readonly positions: Float32Array;
        readonly indices: number[];
        readonly starts: Uint32Array;
        readonly slots: Uint8Array;
        readonly weights: Float32Array;
      }
    | undefined = decodedCache.get(source);
  if (cached !== undefined) return cached;
  const u16Indices: Uint16Array = new Uint16Array(
    decodeBase64Bytes(source.indices).buffer,
  );
  const indices: number[] = new Array<number>(u16Indices.length);
  for (let i: number = 0; i < u16Indices.length; ++i)
    indices[i] = u16Indices[i]!;
  cached = {
    positions: new Float32Array(decodeBase64Bytes(source.positions).buffer),
    indices,
    starts: new Uint32Array(decodeBase64Bytes(source.starts).buffer),
    slots: decodeBase64Bytes(source.slots),
    weights: new Float32Array(decodeBase64Bytes(source.weights).buffer),
  };
  decodedCache.set(source, cached);
  return cached;
}

const decodedCache: WeakMap<
  IHumanBodyWeightSource,
  {
    readonly positions: Float32Array;
    readonly indices: number[];
    readonly starts: Uint32Array;
    readonly slots: Uint8Array;
    readonly weights: Float32Array;
  }
> = new WeakMap();

function decodeBase64Bytes(encoded: string): Uint8Array<ArrayBuffer> {
  const raw: string = atob(encoded);
  const out: Uint8Array<ArrayBuffer> = new Uint8Array(raw.length);
  for (let i: number = 0; i < raw.length; ++i) out[i] = raw.charCodeAt(i);
  return out;
}
