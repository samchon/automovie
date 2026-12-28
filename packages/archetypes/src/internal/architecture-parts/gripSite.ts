import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** Round bar grip contact site along its local `+X`, free to turn round it. */
export function gripSite(
  length: IStandingBodies.Measure,
  radius: IStandingBodies.Measure,
  at: IStandingBodies.Point,
  turn?: IStandingBodies.Turn,
): IStandingBodies.ISite {
  return {
    at,
    ...(turn === undefined ? {} : { turn }),
    surface: { type: "span", length, radius },
    width: length,
    holds: { turnX: { type: "open" } },
  };
}
