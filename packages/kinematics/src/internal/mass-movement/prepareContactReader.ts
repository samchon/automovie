import type { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import type { IPhaseContactReader } from "./IPhaseContactReader";
import { readMassContacts } from "./readMassContacts";

/**
 * Return a stateless contact reader that rejects excluded mass-contact bearing work in Kinematics.
 */
export function prepareContactReader(
  props: Omit<AutoMovieKinematicsContactReading.IProps, "second" | "side">,
): IPhaseContactReader["readAt"] {
  return (second, side) => readMassContacts({ ...props, second, side });
}
