import type { IAutoMovieHumanFootPart, IAutoMovieHumanSectionSource, IAutoMovieHumanSiteControls, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanSiteControls } from "../../../generation/AutoMovieHumanSiteControls";

import { source } from "./source";

export function controls(
  input: IAutoMovieHumanFootPart.IInput,
  base?: IAutoMovieHumanSiteControls.IOutput,
): IAutoMovieHumanSiteControls.IOutput {
  const declaration: IAutoMovieHumanSectionSource = source(input);
  const prepared: IAutoMovieHumanSiteControls.IOutput =
    base ?? AutoMovieHumanSiteControls.prepare(declaration);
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
      field: AutoMovieHumanSiteControls.native(input.name, scalars),
    },
    diagnostics: prepared.diagnostics,
  };
}
