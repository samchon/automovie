/**
 * The USBC Bowling Pin Dimensions table, in inches. Each run starts at the
 * base, belly or neck and stops before the next defining section.
 */
export const BOWLING_PIN_PROFILE: readonly (readonly [height: number, diameter: number][])[] = [
  [[0, 2.031], [0.75, 2.828], [2.25, 3.906], [3.375, 4.51]],
  [[4.5, 4.766], [5.875, 4.563], [7.25, 3.703], [8.625, 2.472], [9.375, 1.965]],
  [[10, 1.797], [10.875, 1.87], [11.75, 2.094], [12.625, 2.406], [13.5, 2.547]],
];
