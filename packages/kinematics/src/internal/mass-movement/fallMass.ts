import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelPhase } from "./ILevelPhase";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassSpan } from "./IMassSpan";
import { easeMass } from "./easeMass";
import { sumMassForces } from "./sumMassForces";

/** Tell the acceleration of a mass over a span in which nothing bears it. */
export function fallMass(
  group: ILevelGroup,
  span: IMassSpan,
): ILevelPolynomials {
  const { source: { mass }, resists }: ILevelPhase = group.phases[span.phase]!;
  const { x, y, z }: ILevelPolynomials = sumMassForces(group, span).all;
  const orders = Array.from(
    { length: Math.max(x.length, y.length, z.length) },
    (_, order) =>
      easeMass(mass, resists, {
        x: x[order] ?? 0,
        y: (y[order] ?? 0) - (order === 0 ? mass * group.gravity : 0),
        z: z[order] ?? 0,
      }),
  );
  return {
    x: orders.map((one) => one.x),
    y: orders.map((one) => one.y),
    z: orders.map((one) => one.z),
  };
}
