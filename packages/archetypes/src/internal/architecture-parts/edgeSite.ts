import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** Straight working edge site along its local `+X`. */
export function edgeSite(
  length: IStandingBodies.Measure,
  at: IStandingBodies.Point,
  turn?: IStandingBodies.Turn,
): IStandingBodies.ISite {
  return {
    at,
    ...(turn === undefined ? {} : { turn }),
    surface: { type: "span", length },
    width: length,
  };
}
