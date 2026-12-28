import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** Flat rectangular contact site in the model frame (`+Y` out). */
export function padSite(
  size: readonly [width: IStandingBodies.Measure, depth: IStandingBodies.Measure],
  at: IStandingBodies.Point,
  turn?: IStandingBodies.Turn,
): IStandingBodies.ISite {
  const [width, depth] = size;
  return {
    at,
    ...(turn === undefined ? {} : { turn }),
    surface: { type: "rectangle", width, depth },
    width,
    depth,
  };
}
