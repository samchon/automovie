import type {
  IAutoMovieHumanSiteControls,
  IAutoMovieHumanSourceDefinition,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanConstructionViewOf } from "../../construction/construction-view/humanConstructionViewOf";

/** Construct the actual original part/view from the same admitted controls, without solving or rebuilding another part. */
export function humanSiteDefinitionPublish(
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
    view: humanConstructionViewOf(part, controls.input.axis),
    diagnostics: prepared.diagnostics,
  };
}
