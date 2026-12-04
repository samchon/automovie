import type { IAutoMovieHumanFootSource, IAutoMovieHumanSiteControls } from "@automovie/interface";

export function fromControls(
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
