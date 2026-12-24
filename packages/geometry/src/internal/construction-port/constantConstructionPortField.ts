import type {
  IAutoMovieConstructionPortField,
} from "../../geometry/construction/IAutoMovieConstructionPortField";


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
