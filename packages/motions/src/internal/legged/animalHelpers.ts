import type { AutoMovieMotionLegs } from "../../templates/locomotion/walking/AutoMovieMotionLegs";
import { ANIMAL_ACTS } from "./ANIMAL_ACTS";
import { ANIMAL_GAITS } from "./ANIMAL_GAITS";
import type { IAnimalAct } from "./IAnimalAct";
import type { IAnimalGait } from "./IAnimalGait";

/** Internal helpers for animal act durations and scaled gaits. */
export namespace animalHelpers {
  export type IActName = keyof typeof ANIMAL_ACTS;
  export type IGaitName = keyof typeof ANIMAL_GAITS;

  /** Seconds of an act. */
  export function lasts(what: IActName | IAnimalAct): number {
    const row: IAnimalAct = typeof what === "string" ? ANIMAL_ACTS[what] : what;
    return row.beats.reduce((sum, { arrives }) => sum + arrives, 0);
  }

  /** A gait for a body of a size, in the words of `AutoMovieMotionLegs.go`. */
  export function gait(
    name: IGaitName | IAnimalGait,
    size: number,
  ): Pick<AutoMovieMotionLegs.IGo, "feet" | "period" | "duty" | "lift"> & {
    readonly stride: { readonly x: number; readonly z: number };
    readonly sinks: number;
    readonly near: number;
  } {
    const { feet, stride: { x = 0, z = 0 }, period, swings, duty, lift, sinks = 0 }: IAnimalGait =
      typeof name === "string" ? ANIMAL_GAITS[name] : name;
    return {
      feet,
      stride: { x: x * size, z: z * size },
      period: swings === undefined ? period : { type: "pendulum", as: "time", length: size, share: period },
      duty,
      lift: lift * size,
      sinks: sinks * size,
      near: 0.02 * size,
    };
  }
}
