import type { IAutoMovieMesh } from "@automovie/interface";

import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";
import { PREPARED_MESH_BUFFERS } from "./PREPARED_MESH_BUFFERS";

/**
 * Attach non-enumerable typed base attribute buffers to a mesh and install
 * lazy boxing accessors on the corresponding enumerable `IAutoMovieMesh`
 * fields.
 *
 * The symbol property stays non-enumerable so `JSON.stringify`, `Object.keys`,
 * object spread, typia checks, and structural equality ignore it. Reading or
 * overwriting a public field detaches its entry from `buffers` and replaces
 * the accessor with a plain writable data property so subsequent mutations of
 * the `number[]` never diverge from the private typed slot.
 */
export function attachPreparedMeshBuffers(
  mesh: IAutoMovieMesh,
  buffers: IPreparedMeshBuffers,
): void {
  const keys: readonly PreparedMeshBufferKey[] = [
    "positions",
    "normals",
    "uvs",
    "colors",
    "reliefWeights",
    "indices",
  ];
  let attached: boolean = false;
  for (const key of keys) {
    const typed: Float32Array | Uint16Array | Uint32Array | undefined =
      buffers[key];
    if (typed === undefined) continue;
    attached = true;
    Object.defineProperty(mesh, key, {
      enumerable: true,
      configurable: true,
      get(): number[] {
        const boxed: number[] = boxTypedBuffer(typed);
        delete buffers[key];
        Object.defineProperty(mesh, key, {
          value: boxed,
          enumerable: true,
          writable: true,
          configurable: true,
        });
        return boxed;
      },
      set(value: number[] | null | undefined): void {
        delete buffers[key];
        Object.defineProperty(mesh, key, {
          value,
          enumerable: true,
          writable: true,
          configurable: true,
        });
      },
    });
  }
  if (attached)
    Object.defineProperty(mesh, PREPARED_MESH_BUFFERS, {
      value: buffers,
      enumerable: false,
      configurable: true,
    });
}

type PreparedMeshBufferKey = keyof IPreparedMeshBuffers;

function boxTypedBuffer(field: ArrayLike<number>): number[] {
  const out: number[] = new Array<number>(field.length);
  for (let i: number = 0; i < field.length; ++i) out[i] = field[i]!;
  return out;
}
