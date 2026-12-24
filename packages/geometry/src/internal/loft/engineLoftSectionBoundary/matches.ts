
import { transform } from "./transform";
import type {
  IAutoMovieLoftSectionBoundaryControls,
} from "../../../geometry/loft/IAutoMovieLoftSectionBoundaryControls";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";

/** Tell whether copied controls still match the endpoint inputs exactly. */
export function matches(
  inputs: IAutoMovieLoftViewRead.IJets,
  controls: IAutoMovieLoftSectionBoundaryControls,
): boolean {
  const expected: IAutoMovieLoftSectionBoundaryControls = transform(inputs);
  return expected.value.every(
    (v: number, q: number): boolean =>
      v === controls.value[q] &&
      expected.slope[q] === controls.slope[q] &&
      expected.curvature[q] === controls.curvature[q],
  );
}
