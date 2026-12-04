import type { IAutoMovieHumanSiteControls, IAutoMovieHumanSourceDefinition, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanConstructionView } from "../../../generation/AutoMovieHumanConstructionView";

export function publish(
  prepared: IAutoMovieHumanSiteControls.IOutput,
): IAutoMovieHumanSourceDefinition {
  const controls: IAutoMovieHumanSiteControls.IControls | null =
    prepared.controls;
  if (controls === null)
    return { part: null, view: null, diagnostics: prepared.diagnostics };
  const part: IAutoMovieViewPart = {
    ...controls.scalars,
    name: controls.input.name,
    axis: controls.axis,
    order: controls.input.order,
    samples: controls.input.samples,
  };
  return {
    part,
    view: AutoMovieHumanConstructionView.of(part, controls.input.axis),
    diagnostics: prepared.diagnostics,
  };
}
