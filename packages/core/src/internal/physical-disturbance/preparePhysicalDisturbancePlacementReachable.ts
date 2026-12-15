import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalDisturbanceResponse } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceResponse";
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalSupportSpanContacts } from "../../physics/contact/AutoMovieCorePhysicalSupportSpanContacts";
import { preparePhysicalSupportSpanContactsCaptureRegionAt } from "../physical-support/preparePhysicalSupportSpanContactsCaptureRegionAt";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";

export function preparePhysicalDisturbancePlacementReachable(
  scope: Pick<AutoMovieCorePhysicalDisturbanceResponse.IResponse, "input" | "omega">,
  swing: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  support: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
): (state: AutoMovieCorePhysicalDisturbanceForm.IState) =>
  (remaining: number) => AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
  const reach: AutoMovieCorePhysicalSupportSpanContacts.IReachAt<
    AutoMovieCorePhysicalDisturbanceForm.IState
  >[] = [
    {
      center: toPhysicalSupportSpanContactsLocal(swing.frame.origin),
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
