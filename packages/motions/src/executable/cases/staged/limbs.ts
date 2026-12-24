import type { IAutoMovieNumberLength } from "@automovie/interface";

import { sized } from "./sized";

/** The spans of a person that places of a case are counted in. */
export namespace limbs {
  /** From the hips to a sole: how far a person steps, stands apart and sinks. */
  export function leg(share: number, person: string = "a"): IAutoMovieNumberLength {
    return sized.of(legOf(person), share);
  }

  /** From the shoulder joint to the palm: how far a hand is from the trunk. */
  export function arm(share: number, person: string = "a"): IAutoMovieNumberLength {
    return sized.of(armOf(person), share);
  }

  /** From one sole to the other one, as the person stands. */
  export function stance(share: number, person: string = "a"): IAutoMovieNumberLength {
    return sized.of({ body: person, from: "leftSole", to: "rightSole" }, share);
  }

  /** So many legs to the left, up and ahead. An axis that is not stated stays so. */
  export function legs(place: sized.IPlace, person: string = "a"): sized.IShift {
    return sized.place(legOf(person), place);
  }

  /** So many arms to the left, up and ahead. An axis that is not stated stays so. */
  export function arms(place: sized.IPlace, person: string = "a"): sized.IShift {
    return sized.place(armOf(person), place);
  }

  /** So many arms to the own side of a hand, up and ahead of the chest, as `handAt` takes them. */
  export function reach(out: number, up: number, ahead: number, person: string = "a"): Record<"out" | "up" | "ahead", IAutoMovieNumberLength> {
    return { out: arm(out, person), up: arm(up, person), ahead: arm(ahead, person) };
  }

  export function legOf(person: string): sized.ISpan {
    return { body: person, to: "leftSole" };
  }

  export function armOf(person: string): sized.ISpan {
    return { body: person, from: "leftUpperArm", to: "leftPalm" };
  }
}
