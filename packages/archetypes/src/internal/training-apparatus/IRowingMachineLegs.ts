import type { AutoMovieArchetypeRowingMachine } from "../../gym/AutoMovieArchetypeRowingMachine";

export interface IRowingMachineLegs {
  name: AutoMovieArchetypeRowingMachine.Legs;
  figures: Readonly<{ seatHeight: number; mass: number }>;
}
