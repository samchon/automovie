/**
 * The step between two neighbouring numbers of a format at the size of a value:
 * one unit in its last place.
 *
 * @reference [IEEE 754-2019](https://doi.org/10.1109/IEEESTD.2019.8766229),
 *   section 3.4: 52 stored bits in double and 23 in single precision
 */
export function spacingOf(value: number, format: "double" | "single"): number {
  const view: DataView = new DataView(new ArrayBuffer(8));
  if (format === "double") {
    view.setFloat64(0, value);
    return 2 ** (Math.max((view.getUint16(0) >> 4) & 0x7ff, 1) - 1023 - 52);
  }
  view.setFloat32(0, value);
  return 2 ** (Math.max((view.getUint16(0) >> 7) & 0xff, 1) - 127 - 23);
}
