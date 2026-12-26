import { AutoMovieGeometryMath } from "@automovie/geometry";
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

  /**
   * A length that a case states in metres for a figure whose legs are `FIGURE` long. Whoever acts
   * gets it in legs of their own, so a child and a tall person share the number.
   */
  export function metre(metres: number, person: string = "a"): IAutoMovieNumberLength {
    return limbsOf(person).leg(inLegs(metres));
  }

  /** The same for each stated axis of a place that belongs to a body. A place beside a thing of the scene is stated in plain metres instead. */
  export function metres<Place extends sized.IPlace>(place: Place, person: string = "a"): { readonly [Axis in keyof Place]: IAutoMovieNumberLength } {
    const { x, y, z }: sized.IPlace = place;
    return limbsOf(person).legs({ ...(x === undefined ? {} : { x: inLegs(x) }), ...(y === undefined ? {} : { y: inLegs(y) }), ...(z === undefined ? {} : { z: inLegs(z) }) }) as { readonly [Axis in keyof Place]: IAutoMovieNumberLength };
  }

  /** So many legs of that figure are as long as some metres. */
  export function inLegs(metres: number): number {
    return metres / FIGURE;
  }

  /** Metres from the ground to the hips of that figure as it stands. */
  export const HIPS: number = 0.93;

  export function legOf(person: string): sized.ISpan {
    return limbsOf(person).legSpan;
  }

  export function armOf(person: string): sized.ISpan {
    return limbsOf(person).armSpan;
  }
}

/** Metres from the hips of the figure to one of its soles, which stands 0.1 m to the side. */
const FIGURE: number = AutoMovieGeometryMath.hypot(limbs.HIPS, 0.1);
