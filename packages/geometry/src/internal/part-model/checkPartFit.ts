import type { IAutoMoviePartPort } from "@automovie/interface";

import type { ModelIssues } from "../model-runtime/ModelIssues";
import { sumRemainder } from "../scalar-arithmetic/sumRemainder";

/**
 * Validate directional mount permission and radial fit clearance on a structural join.
 *
 * `from` must accept outgoing (`"support"` or `"both"`), `to` must accept incoming
 * (`"base"` or `"both"`). When either port declares a radial `fit`, both must declare
 * the same specification. Clearance is `bore.radius - pilot.radius`: if either port
 * declares `role: "pilot" | "bore"`, the peer takes the opposite role (equal roles are
 * rejected as a conflict); when neither declares a role, legacy `to.fit.radius - from.fit.radius`
 * applies. The resulting clearance in metres must lie in both closed clearance intervals.
 */
export function checkPartFit(
  from: Pick<IAutoMoviePartPort, "accepts" | "fit">,
  to: Pick<IAutoMoviePartPort, "accepts" | "fit">,
  path: readonly (string | number)[],
  issues: ModelIssues,
): boolean {
  const before: number = issues.errors.length;
  if (from.accepts === "base")
    issues.tell(
      "model.assembly",
      "unsupported",
      [...path, "from"],
      `Source port accepts only incoming ("base") connections.`,
      from.accepts,
    );
  if (to.accepts === "support")
    issues.tell(
      "model.assembly",
      "unsupported",
      [...path, "to"],
      `Target port accepts only outgoing ("support") connections.`,
      to.accepts,
    );
  if (from.fit === undefined && to.fit === undefined)
    return issues.errors.length === before;
  if (from.fit === undefined || to.fit === undefined) {
    issues.tell(
      "model.assembly",
      "reference",
      path,
      `Radial fit requires matching specifications on both ports; peer fit is missing.`,
      from.fit?.spec ?? to.fit?.spec ?? null,
    );
    return false;
  }
  const sourceFit: IAutoMoviePartPort.IFit = from.fit as IAutoMoviePartPort.IFit;
  const targetFit: IAutoMoviePartPort.IFit = to.fit as IAutoMoviePartPort.IFit;
  if (sourceFit.spec !== targetFit.spec) {
    issues.tell(
      "model.assembly",
      "conflict",
      path,
      `Mismatched radial fit specification: source "${sourceFit.spec}" against target "${targetFit.spec}".`,
      targetFit.spec,
    );
    return false;
  }
  if (sourceFit.radius > 0) {
    // Valid pilot radius.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "from", "fit", "radius"],
      `Expected positive pilot radius in metres; received ${sourceFit.radius} m.`,
      sourceFit.radius,
    );
  }
  if (targetFit.radius > 0) {
    // Valid bore radius.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "to", "fit", "radius"],
      `Expected positive bore radius in metres; received ${targetFit.radius} m.`,
      targetFit.radius,
    );
  }
  if (sourceFit.clearance[0] <= sourceFit.clearance[1]) {
    // Ordered clearance interval.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "from", "fit", "clearance"],
      `Source fit clearance interval [${sourceFit.clearance[0]}, ${sourceFit.clearance[1]}] m is unordered.`,
      sourceFit.clearance[0],
    );
  }
  if (targetFit.clearance[0] <= targetFit.clearance[1]) {
    // Ordered clearance interval.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "to", "fit", "clearance"],
      `Target fit clearance interval [${targetFit.clearance[0]}, ${targetFit.clearance[1]}] m is unordered.`,
      targetFit.clearance[0],
    );
  }
  if (issues.errors.length !== before) return false;
  const sourceRole: "pilot" | "bore" | undefined = sourceFit.role;
  const targetRole: "pilot" | "bore" | undefined = targetFit.role;
  if (sourceRole !== undefined && targetRole !== undefined && sourceRole === targetRole) {
    issues.tell(
      "model.assembly",
      "conflict",
      path,
      `Conflicting radial fit roles for "${sourceFit.spec}": both ports declare "${sourceRole}".`,
      sourceRole,
    );
    return false;
  }
  const reversed: boolean = sourceRole === "bore" || targetRole === "pilot";
  const pilotFit: IAutoMoviePartPort.IFit = reversed ? targetFit : sourceFit;
  const boreFit: IAutoMoviePartPort.IFit = reversed ? sourceFit : targetFit;
  const delta: number = boreFit.radius - pilotFit.radius;
  const low: number = Math.max(pilotFit.clearance[0], boreFit.clearance[0]);
  const high: number = Math.min(pilotFit.clearance[1], boreFit.clearance[1]);
  const residual = sumRemainder(boreFit.radius, -pilotFit.radius, delta);
  if ((delta > low || (delta === low && residual >= 0)) &&
      (delta < high || (delta === high && residual <= 0))) return true;
  issues.tell(
    "model.assembly",
    "range",
    path,
    `Radial clearance ${delta} m for "${sourceFit.spec}" lies outside [${low}, ${high}] m.`,
    delta,
  );
  return false;
}
