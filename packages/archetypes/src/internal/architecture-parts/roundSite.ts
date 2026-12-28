import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** Round face or rim contact site, free to turn about its `+Y` normal. */
export function roundSite(
  radius: IStandingBodies.Measure,
  at: IStandingBodies.Point,
  turn?: IStandingBodies.Turn,
  thickness?: IStandingBodies.Measure,
): IStandingBodies.ISite {
  return {
    at,
    ...(turn === undefined ? {} : { turn }),
    surface: {
      type: "round",
      radius,
      ...(thickness === undefined ? {} : { thickness }),
    },
    holds: { turnY: { type: "open" } },
  };
}
