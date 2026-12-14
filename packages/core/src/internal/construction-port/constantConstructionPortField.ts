import type { IAutoMovieConstructionPortField } from "@automovie/interface";

export function constantConstructionPortField(
  value: number,
): IAutoMovieConstructionPortField.IField {
  return {
    at: (): [number, number, number] => [value, 0, 0],
    bounds: [value, value],
    slopes: [0, 0],
    range: (): [number, number] => [value, value],
  };
}
