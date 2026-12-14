import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalDisturbanceResponse } from "../../physics/AutoMovieCorePhysicalDisturbanceResponse";

export function withPhysicalDisturbanceResponseReference(
  scope: AutoMovieCorePhysicalDisturbanceResponse.IResponse,
  reference: AutoMovieCorePhysicalDisturbanceForm.IReference,
): AutoMovieCorePhysicalDisturbanceResponse.IResponse {
  return {
    ...scope,
    motion: scope.support.follow(reference),
  };
}
