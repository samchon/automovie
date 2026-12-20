/**
 * The four inward corner views, by which box corner each starts from.
 */
export const CORNER_VIEWS: readonly (readonly [
  string,
  "min" | "max",
  "min" | "max",
])[] = [
  ["corner-x-minus-z-minus", "min", "min"],
  ["corner-x-minus-z-plus", "min", "max"],
  ["corner-x-plus-z-minus", "max", "min"],
  ["corner-x-plus-z-plus", "max", "max"],
];
