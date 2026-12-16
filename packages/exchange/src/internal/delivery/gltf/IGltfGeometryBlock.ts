import type { IGltfBuffer } from "./IGltfBuffer";
import type { IGltfGeometry } from "./IGltfGeometry";

/** Immutable local streams of one geometry under the batch's fixed influence profile. */
export interface IGltfGeometryBlock {
  /** First byte, view and accessor in the original document. */
  readonly offset: number;
  readonly view: number;
  readonly accessor: number;

  /** Only this geometry's descriptors. No node, material or palette bindings. */
  readonly views: IGltfBuffer["views"];
  readonly streams: IGltfBuffer["streams"];
  readonly accessors: IGltfBuffer["accessors"];
  readonly length: number;
  readonly geometry: IGltfGeometry;

  /** Local tangent data, derived only for a consuming material. */
  tangents?: Float32Array;
}
