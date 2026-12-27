/** Gather one aligned attribute in the order of an unwrapped skin, retaining its storage type. */
export function gatherHumanSkinRows<T extends number[] | Float32Array | Uint16Array | Int8Array>(
  sources: Int32Array,
  values: T,
  stride: number,
): T {
  const out: T = (Array.isArray(values)
    ? new Array<number>(stride * sources.length)
    : new (values.constructor as new (length: number) => T)(
        stride * sources.length,
      )) as T;
  if (stride === 3) {
    for (
      let v: number = 0, dst: number = 0;
      v < sources.length;
      ++v, dst += 3
    ) {
      const src: number = 3 * sources[v]!;
      out[dst] = values[src]!;
      out[dst + 1] = values[src + 1]!;
      out[dst + 2] = values[src + 2]!;
    }
  } else if (stride === 1) {
    for (let v: number = 0; v < sources.length; ++v)
      out[v] = values[sources[v]!]!;
  } else {
    for (let v: number = 0; v < sources.length; ++v) {
      const dst: number = stride * v;
      const src: number = stride * sources[v]!;
      for (let k: number = 0; k < stride; ++k)
        out[dst + k] = values[src + k]!;
    }
  }
  return out;
}
