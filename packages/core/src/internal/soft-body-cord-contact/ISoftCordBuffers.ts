/**
 * The buffers one pair's projection reads and writes.
 */
export interface ISoftCordBuffers {
  position: Float64Array<ArrayBufferLike>;
  predicted: Float64Array<ArrayBufferLike>;
  inverseMass: Float64Array<ArrayBufferLike>;
}
