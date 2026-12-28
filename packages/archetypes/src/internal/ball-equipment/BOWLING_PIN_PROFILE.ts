import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { BOWLING_PIN_FIGURES as size } from "./BOWLING_PIN_FIGURES";

/**
 * Height and diameter pairs in inches, from the USBC Bowling Pin Dimensions
 * table.
 */
const LISTED: readonly [number, number][] = [
  [0, 2.031],
  [0.75, 2.828],
  [2.25, 3.906],
  [3.375, 4.51],
  [4.5, 4.766],
  [5.875, 4.563],
  [7.25, 3.703],
  [8.625, 2.472],
  [9.375, 1.965],
  [10, 1.797],
  [10.875, 1.87],
  [11.75, 2.094],
  [12.625, 2.406],
  [13.5, 2.547],
];

/** Each row's shares of the height and diameter change between its two defining sections. */
export const BOWLING_PIN_PROFILE = profile();

function profile() {
  const { INCH } = AutoMovieArchetypeUnits;
  const heights = [0, size.bellyHeight, size.neckHeight, size.height - size.headDiameter / 2];
  const diameters = [size.baseDiameter, size.bellyDiameter, size.neckDiameter, size.headDiameter];
  let from = 0;
  return LISTED.map(([height, diameter]) => {
    const y = height * INCH;
    while (from < heights.length - 2 && y >= heights[from + 1]!) ++from;
    return {
      from,
      rise: (y - heights[from]!) / (heights[from + 1]! - heights[from]!),
      // The last listed row is wider than the round top. Preserve that overhang.
      across: (diameter * INCH - diameters[from]!) / (diameters[from + 1]! - diameters[from]!),
    };
  });
}
