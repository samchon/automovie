import type { IAutoMovieNumberLength } from "@automovie/interface";

import { limbsOf } from "../../../internal/whole-body/limbsOf";
import type { sized } from "../../../internal/whole-body/sized";

/** The spans of a person that places of a case are counted in, those of the person `a` where nobody is named. */
export namespace limbs {
  export function leg(share: number, person: string = "a"): IAutoMovieNumberLength {
    return limbsOf(person).leg(share);
  }

  export function arm(share: number, person: string = "a"): IAutoMovieNumberLength {
    return limbsOf(person).arm(share);
  }

  export function stance(share: number, person: string = "a"): IAutoMovieNumberLength {
    return limbsOf(person).stance(share);
  }

  export function legs(place: sized.IPlace, person: string = "a"): sized.IShift {
    return limbsOf(person).legs(place);
  }

  export function arms(place: sized.IPlace, person: string = "a"): sized.IShift {
    return limbsOf(person).arms(place);
  }

  /** So many arms to the own side of a hand, up and ahead of the chest, as `handAt` takes them. */
  export function reach(out: number, up: number, ahead: number, person: string = "a"): Record<"out" | "up" | "ahead", IAutoMovieNumberLength> {
    return { out: arm(out, person), up: arm(up, person), ahead: arm(ahead, person) };
  }

  export function legOf(person: string): sized.ISpan {
    return limbsOf(person).legSpan;
  }

  export function armOf(person: string): sized.ISpan {
    return limbsOf(person).armSpan;
  }
}
