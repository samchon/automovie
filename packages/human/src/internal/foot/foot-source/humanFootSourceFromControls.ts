import type {
  IAutoMovieHumanFootSource,
  IAutoMovieHumanSiteControls,
} from "@automovie/interface";

/**
 * Consume original local scalars and their anatomical frame directly. The
 * shared coefficients, phase functions and physical2 availability are the
 * same definition the foot later publishes; no full parent is needed.
 */
export function humanFootSourceFromControls(
  prepared: IAutoMovieHumanSiteControls.IOutput,
): IAutoMovieHumanFootSource.ISource {
  const controls: IAutoMovieHumanSiteControls.IControls | null =
    prepared.controls;
  if (controls === null)
    throw new Error(
      "A foot contact needs admitted original controls: " +
        JSON.stringify(prepared.diagnostics),
    );
  return {
    part: { name: controls.input.name, axis: controls.axis },
    name: controls.input.name,
    axis: controls.axis,
    field: controls.field(),
  };
}
