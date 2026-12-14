import type {
  IAutoMovieLoftSectionBoundaryControls,
  IAutoMovieLoftViewRead,
} from "@automovie/interface";

import { transform } from "./transform";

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
