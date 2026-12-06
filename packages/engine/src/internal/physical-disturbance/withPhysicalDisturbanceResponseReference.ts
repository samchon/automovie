import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";

export function withPhysicalDisturbanceResponseReference(
  scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  reference: AutoMovieEnginePhysicalDisturbanceForm.IReference,
): AutoMovieEnginePhysicalDisturbanceResponse.IResponse {
  return {
    ...scope,
    motion: scope.support.follow(reference),
  };
}
