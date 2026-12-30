import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** Rectangular clear passage or aperture site (`width` along `+X`, `height` along `+Y`). */
export function apertureSite(
  size: readonly [
    width: IStandingBodies.Measure,
    height: IStandingBodies.Measure,
    depth?: IStandingBodies.Measure,
  ],
  at: IStandingBodies.Point = [0, 0, 0],
  turn?: IStandingBodies.IPlace["turn"],
): IStandingBodies.ISite {
  const [width, height, depth = 0.04] = size;
  return {
    at,
    ...(turn === undefined ? {} : { turn }),
    surface: { type: "rectangle", width, depth },
    width,
    height,
  };
}
