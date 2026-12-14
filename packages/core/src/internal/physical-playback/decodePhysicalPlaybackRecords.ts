/**
 * Decode a segment's stored records once into native binary64 fields: thirteen
 * little-endian Float64 fields per record, position, rotation, velocity and
 * angular velocity.
 *
 * ozz-animation loads an animation's keys into native arrays once, swapping
 * byte order on load, and its sampling job then reads them by index
 * (ozz-animation 744eb9d, src/animation/runtime/animation.cc `Animation::Load`,
 * src/animation/runtime/sampling_job.cc `UpdateCacheCursor` and `Decompress`).
 */
export function decodePhysicalPlaybackRecords(
  view: DataView,
  first: number,
  stride: number,
  count: number,
): Float64Array {
  const records: Float64Array = new Float64Array(count * 13);
  for (let index: number = 0; index < count; index++) {
    const offset: number = first + index * stride;
    for (let field: number = 0; field < 13; field++)
      records[index * 13 + field] = view.getFloat64(offset + field * 8, true);
  }
  return records;
}
