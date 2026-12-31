import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** Point contact or target site. */
export function pointSite(
  at: IStandingBodies.Point,
  turn?: IStandingBodies.IPlace["turn"],
): IStandingBodies.ISite {
  return {
    at,
    ...(turn === undefined ? {} : { turn }),
    surface: { type: "point" },
  };
}
