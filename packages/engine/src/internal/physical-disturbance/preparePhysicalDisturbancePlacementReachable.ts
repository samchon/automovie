import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalSupportSpanContacts } from "../../physics/AutoMovieEnginePhysicalSupportSpanContacts";
import { preparePhysicalSupportSpanContactsCaptureRegionAt } from "../physical-support/preparePhysicalSupportSpanContactsCaptureRegionAt";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";

export function preparePhysicalDisturbancePlacementReachable(
  scope: Pick<AutoMovieEnginePhysicalDisturbanceResponse.IResponse, "input" | "omega">,
  swing: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
): (state: AutoMovieEnginePhysicalDisturbanceForm.IState) =>
  (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
  const reach: AutoMovieEnginePhysicalSupportSpanContacts.IReachAt<
    AutoMovieEnginePhysicalDisturbanceForm.IState
  >[] = [
    {
      center: toPhysicalSupportSpanContactsLocal(
        swing.frame.origin,
      ),
      radius: scope.input.maximumStep,
    },
  ];
  const { leg } = swing;
  if (leg !== undefined && leg.length > leg.height)
    reach.push({
      center: ({ c }) => toPhysicalSupportSpanContactsLocal(
        addPhysicalDisturbanceForm(c, leg.hip),
      ),
      radius: Math.sqrt(
        leg.length * leg.length - leg.height * leg.height,
      ),
    });
  const capture = preparePhysicalSupportSpanContactsCaptureRegionAt(
    support,
    scope.omega,
    reach,
  );
  return (state) => capture(
    toPhysicalSupportSpanContactsLocal(state.xi),
    state,
  );
}
