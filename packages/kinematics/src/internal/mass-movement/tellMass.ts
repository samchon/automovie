import type { StagedFinding } from "../staged-answers/StagedFinding";
import { MASS_MOVEMENT } from "./MASS_MOVEMENT";
import { refuseMass } from "./refuseMass";

/** Tell what of a common mass is moved otherwise than it was asked. A value that is assumed is a warning. */
export function tellMass(
  kind: StagedFinding["kind"],
  value: number | readonly number[] | null,
  expected: string,
  reason: string,
  fix: string,
): StagedFinding {
  const told: StagedFinding = refuseMass(
    MASS_MOVEMENT,
    kind,
    value,
    expected,
    reason,
    fix,
  ).errors[0]!;
  return kind === "missing" ? { ...told, severity: "warning" } : told;
}
