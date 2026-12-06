import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import { constantPhysicalDisturbanceForm } from "./constantPhysicalDisturbanceForm";
import { targetPhysicalDisturbanceResponse } from "./targetPhysicalDisturbanceResponse";
import { testPhysicalDisturbanceResponse } from "./testPhysicalDisturbanceResponse";
import { withPhysicalDisturbanceResponseReference } from "./withPhysicalDisturbanceResponseReference";

export function endPhysicalDisturbanceBranches(
  scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
): AutoMovieEnginePhysicalDisturbanceResponse.IResponse {
  const { t } = scope;
  return testPhysicalDisturbanceResponse({
    ...withPhysicalDisturbanceResponseReference(
      scope,
      constantPhysicalDisturbanceForm(
        t,
        targetPhysicalDisturbanceResponse(scope).position,
      ),
    ),
    branches: [...scope.branches, { kind: "end", time: t }],
    mode: "after",
    standingEnd: undefined,
  });
}
