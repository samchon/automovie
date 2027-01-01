import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeRowingMachine } from "../../../../templates/gym/AutoMovieArchetypeRowingMachine";

export const ROWING_MACHINE_CHOICES = {
  legs: kindsOf<AutoMovieArchetypeRowingMachine.Legs>({
    standard: true,
    tall: true,
  }),
} as const;
