import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";

/** A lift car's height and, under it, its door's. */
export interface IElevatorChoices {
  /** The car's height inside. */
  car: AutoMovieArchetypeElevator.Height;

  /** The door's clear height, below the car's. */
  doorway?: AutoMovieArchetypeElevator.Height;
}
