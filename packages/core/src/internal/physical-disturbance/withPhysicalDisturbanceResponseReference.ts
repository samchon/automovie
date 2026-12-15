import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalDisturbanceResponse } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceResponse";

export function withPhysicalDisturbanceResponseReference(
  scope: AutoMovieCorePhysicalDisturbanceResponse.IResponse,
  reference: AutoMovieCorePhysicalDisturbanceForm.IReference,
): AutoMovieCorePhysicalDisturbanceResponse.IResponse {
  return {
    ...scope,
    motion: scope.support.follow(reference),
  };
}
