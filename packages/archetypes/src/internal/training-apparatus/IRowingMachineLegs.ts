import type { AutoMovieArchetypeRowingMachine } from "../../gym/AutoMovieArchetypeRowingMachine";

export interface IRowingMachineLegs {
  name: AutoMovieArchetypeRowingMachine.Legs | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeRowingMachine.Dimension, number>>
  >;
}
