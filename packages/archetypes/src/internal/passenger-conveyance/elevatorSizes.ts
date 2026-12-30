import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { pickSizes } from "../authored-measures/pickSizes";
import { ELEVATOR_UNITS } from "./ELEVATOR_UNITS";

type Dimension = AutoMovieArchetypeElevator.Dimension;

/** Only a car with a riders' panel needs plate and margin defaults or limits. */
export function elevatorSizes<T>(
  sizes: Readonly<Partial<Record<Dimension, T>>>,
  panel: AutoMovieArchetypeElevator.IPanel | undefined,
): Partial<Record<Dimension, T>> {
  const names = Object.keys(ELEVATOR_UNITS) as Dimension[];
  return pickSizes(
    sizes,
    panel === undefined
      ? names.filter((key) => key !== "panelPlate" && key !== "panelMargin")
      : names,
  );
}
