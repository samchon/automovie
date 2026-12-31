import type { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import type { IPhaseContactReader } from "./IPhaseContactReader";
import { preparePhaseContacts } from "./preparePhaseContacts";

/** Defer the schedule and all contact work until the first anchor is requested. */
export function prepareContactReader(
  props: Omit<AutoMovieKinematicsContactReading.IProps, "second" | "side">,
): IPhaseContactReader["readAt"] {
  let reader: IPhaseContactReader | undefined;
  return (second, side) => (reader ??= preparePhaseContacts(props)).readAt(second, side);
}
