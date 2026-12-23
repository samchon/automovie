/**
 * Authored construction of a bin where its author states none, metres and
 * degrees. No maker's sheet read gives a wall, a lid's turn or a bar's
 * thickness.
 */
export const BIN_SIZES = {
  wheelieBin: { wall: 0.005, bar: 0.03, wheelWidth: 0.04, lidTravel: 180 },
  dumpster: { wall: 0.004, lidThickness: 0.03, lidTravel: 180 },
} as const;
