import type {
  IAutoMovieHumanFootPart,
  IAutoMovieHumanSectionSource,
  IAutoMovieHumanSiteControls,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanSiteControlsNative } from "../../calibration/site-controls/humanSiteControlsNative";
import { humanSiteControlsPrepare } from "../../calibration/site-controls/humanSiteControlsPrepare";
import { humanFootPartSource } from "./humanFootPartSource";

/**
 * Author the shared local scalar/section/frame declaration directly. Dorsal
 * replacement preserves the original side/plantar/fullness objects and their
 * parameter; station union affects only observation density. No completed
 * foot or raw surface supplies the toe boundary.
 */
export function humanFootPartControls(
  input: IAutoMovieHumanFootPart.IInput,
  base?: IAutoMovieHumanSiteControls.IOutput,
): IAutoMovieHumanSiteControls.IOutput {
  const declaration: IAutoMovieHumanSectionSource = humanFootPartSource(input);
  const prepared: IAutoMovieHumanSiteControls.IOutput =
    base ?? humanSiteControlsPrepare(declaration);
  const original: IAutoMovieHumanSiteControls.IControls | null =
    prepared.controls;
  if (original === null || input.dorsal === undefined) return prepared;
  const scalars: typeof original.scalars = {
    ...original.scalars,
    front: { ...original.scalars.front, positive: input.dorsal },
    stations: [
      ...new Set([
        ...original.scalars.stations,
        ...input.dorsal.knots.map(
          (knot: IAutoMovieViewPart.IKnot): number => knot.station,
        ),
      ]),
    ].sort((a: number, b: number): number => a - b),
  };
  return {
    controls: {
      input: declaration,
      axis: original.axis,
      scalars,
      field: humanSiteControlsNative(input.name, scalars),
    },
    diagnostics: prepared.diagnostics,
  };
}
