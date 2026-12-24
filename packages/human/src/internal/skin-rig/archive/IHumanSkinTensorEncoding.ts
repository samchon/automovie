/**
 * Compact wire encodings that unpack into an archive field's runtime array.
 * - `"f64-chart"`: lossless DEFLATE of little-endian material chart triples.
 * - `"f32-planes"`: lossless DEFLATE of four binary32 byte planes, low to high.
 * - `"step-planes"`: lossless DEFLATE of three byte planes of a movement
 *   shape's whole steps, each axis as differences from vertex to vertex.
 * - `"u32-deltas"`: lossless DEFLATE of four byte planes of successive index
 *   differences modulo 2^32, starting at zero.
 *
 * - `"u16-norm"`: largest-remainder normalized `U16` skin weights summing to
 *   `65535` per vertex row, unpacked into `Float32Array` values in `[0, 1]`.
 * - `"u8-norm"`: normalized `U8` RGB channels in `[0, 255]`, unpacked into
 *   binary32 values in `[0, 1]`.
 * - `"sparse-u8-rgb"`: packed 8-byte entries (`u32le` vertex index, `u8` RGB,
 *   zero pad byte) for vertices whose colour differs from `[1, 1, 1]`.
 * - `"oct16"`: Cigolle et al. (2014) octahedral `I16` unit normals, two signed
 *   16-bit components per vertex.
 * - `"snorm16-2"`: signed 16-bit morph normal deltas spanning `[-2, 2]` at
 *   step `2 / 32767`, unpacked into `Float32Array`.
 */
export type IHumanSkinTensorEncoding =
  | "f64-chart"
  | "f32-planes"
  | "step-planes"
  | "u32-deltas"
  | "u16-norm"
  | "u8-norm"
  | "sparse-u8-rgb"
  | "oct16"
  | "snorm16-2";
