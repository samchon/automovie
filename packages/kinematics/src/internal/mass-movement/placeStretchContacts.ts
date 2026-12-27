import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMassStretch } from "./IMassStretch";
import { placeContactAt } from "./placeContactAt";

/** Share of a stretch that is read beside one second, so that no curve bends in it. */
const BESIDE: number = AutoMovieGeometryMath.pow(2, -20);

/** Give the contacts of a stretch where they are at one second as seen from one side. */
export function placeStretchContacts(
  { source: { contacts }, begin, end }: Pick<IMassStretch, "source" | "begin" | "end">,
  second: number,
  side: AutoMovieCompilerSide,
): readonly AutoMovieKinematicsMassSupport.IContact[] {
  const beside: number = BESIDE * (end - begin);
  const interval = side === "left"
    ? { start: second - beside, end: second }
    : { start: second, end: second + beside };
  return contacts.map((contact) =>
    placeContactAt(contact, interval, second, side),
  ).filter((one) => one !== null);
}
