import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import type { ITimed } from "../leg-solving/ITimed";
import type { IFreeContact } from "./IFreeContact";

/** The time that the author wants for the distance to a contact, or `null` when none is stated. */
export function wantedReach(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  { open }: Pick<IFreeContact, "open">,
): AutoMovieKinematicsMeetingTime.IWanted | null {
  for (const { from, to, prefers } of staging.durations)
    if (
      to === open.moment &&
      seconds[from] === seconds[open.from] &&
      prefers !== null &&
      typeof prefers !== "number" &&
      prefers.type === "reach"
    )
      return { distance: prefers.distance, seconds: prefers.seconds, power: prefers.power };
  return null;
}
