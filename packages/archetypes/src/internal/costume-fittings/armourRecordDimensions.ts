/** Museum measurements in centimetres and grams. An unreported depth stays absent. */
export function armourRecordDimensions(
  height: number,
  width: number,
  depth: number | null,
  grams: number,
) {
  return {
    height: height / 100,
    width: width / 100,
    ...(depth === null ? {} : { depth: depth / 100 }),
    mass: grams / 1000,
  };
}
