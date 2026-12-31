import { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import type { IHumanCapturePerson } from "./IHumanCapturePerson";
import { bareHumanParameters } from "./bareHumanParameters";

/** Share the admitted person and diagnostics between both views of one commission. */
export function readHumanCommission(human: unknown): Record<"human" | "human.shape", IHumanCapturePerson> {
  const admission = AutoMovieHumanParameters.decode(
    JSON.stringify(human),
    "auto",
  );
  if (!admission.value)
    throw new Error("Invalid capture parameters.", { cause: admission });
  const { parameters } = admission.value;
  const findings = [...(admission.success ? [] : admission.errors), ...(admission.warnings ?? [])];
  // A repaired fractional age can cross the sportswear boundary.
  // Keep only the findings in the error, without the repaired person.
  if (!admission.success && admission.errors.some(({ path }) =>
    path === "$.body.ageYears" || path === "$.parameters.body.ageYears"))
    throw new Error("Invalid capture parameters.", { cause: findings });
  if (parameters.body.ageYears === undefined)
    throw new RangeError("Capture requires a commissioned person to state an age in completed years.", {
      cause: findings,
    });
  return {
    human: { shape: "human.shape", parameters, findings },
    "human.shape": { shape: "human.shape", parameters: bareHumanParameters(parameters), findings },
  };
}
