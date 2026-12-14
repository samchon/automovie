import type { IAutoMovieImpactBodyState } from "@automovie/interface";

import { assertImpactCoefficient } from "./assertImpactCoefficient";
import { assertImpactMass } from "./assertImpactMass";

export function assertImpactBody(
  label: "a" | "b",
  body: IAutoMovieImpactBodyState,
): void {
  assertImpactMass(label, body.mass);
  assertImpactCoefficient(label, "restitution", body.restitution);
  assertImpactCoefficient(label, "hardness", body.hardness);
  assertImpactCoefficient(label, "penetrability", body.penetrability);
}
