import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

import { decodeHumanTableBytes } from "../table-bytes/decodeHumanTableBytes";
import { decodeHumanTableHalves } from "../table-bytes/decodeHumanTableHalves";
import type { IHumanBodyCorrectiveSource } from "./IHumanBodyCorrectiveSource";

/**
 * Decode the corrective network's two sparse layers once per immutable source
 * object. The outputs are metres in Human axes, three per template vertex.
 */
export function decodeHumanBodyCorrectiveSource(
  source: IHumanBodyCorrectiveSource,
): Pick<IAutoMovieMeshSkinCorrectives.INetwork, "hidden" | "output"> {
  const cached: ReturnType<typeof decodeHumanBodyCorrectiveSource> | undefined =
    decodedCache.get(source);
  if (cached !== undefined) return cached;
  const groups: Uint8Array = decodeHumanTableBytes(source.groups);
  const reachStarts: Uint32Array = new Uint32Array(
    decodeHumanTableBytes(source.reachStarts).buffer,
  );
  const reach: Uint16Array = new Uint16Array(
    decodeHumanTableBytes(source.reach).buffer,
  );
  const present: Uint8Array = decodeHumanTableBytes(source.present);
  const values: Float32Array = decodeHumanTableHalves(
    new Uint16Array(decodeHumanTableBytes(source.displacements).buffer),
  );
  const starts: Uint32Array = new Uint32Array(groups.length + 1);
  const columns: Uint32Array = new Uint32Array(values.length);
  let bit: number = 0;
  let at: number = 0;
  for (let unit: number = 0; unit < groups.length; ++unit) {
    const group: number = groups[unit]!;
    for (
      let k: number = reachStarts[group]!;
      k < reachStarts[group + 1]!;
      ++k, ++bit
    ) {
      if (((present[bit >> 3]! >> (bit & 7)) & 1) === 0) continue;
      for (let axis: number = 0; axis < 3; ++axis)
        columns[at++] = 3 * reach[k]! + axis;
    }
    starts[unit + 1] = at;
  }
  if (at !== values.length)
    throw new Error("The corrective network's displacements differ in count.");
  for (let i: number = 0; i < values.length; ++i) values[i] = values[i]! / 100;
  const decoded: ReturnType<typeof decodeHumanBodyCorrectiveSource> = {
    hidden: {
      starts: new Uint32Array(decodeHumanTableBytes(source.hiddenStarts).buffer),
      columns: Uint32Array.from(
        new Uint16Array(decodeHumanTableBytes(source.hiddenInputs).buffer),
      ),
      values: new Float32Array(
        decodeHumanTableBytes(source.hiddenWeights).buffer,
      ),
    },
    output: { starts, columns, values },
  };
  decodedCache.set(source, decoded);
  return decoded;
}

const decodedCache: WeakMap<
  IHumanBodyCorrectiveSource,
  ReturnType<typeof decodeHumanBodyCorrectiveSource>
> = new WeakMap();
