import type {
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/templates/gym/animal-parts/PartMeasure";

import { declareJumpRopeHandlePart } from "../../internal/templates/gym/gym-parts/declareJumpRopeHandlePart";

import type { AutoMovieArchetypeJumpRope } from "./AutoMovieArchetypeJumpRope";

/** One handle of a jump rope, where it lies apart from its cord. */
export namespace AutoMovieArchetypeJumpRopeHandle {
  /** Reference handle mass in kilograms. */
  export const REFERENCE = { mass: 0.05 } as const;

  /** A handle that is one part. */
  export interface IPartParams {
    /** Rogue's handle; `SR-1` when absent. */
    readonly handle?: AutoMovieArchetypeJumpRope.Handle;

    /** From end to end, metres; that of the `handle` when absent. */
    readonly length?: PartMeasure;

    /** Its diameter, metres; Rogue's 7/8 in when absent. */
    readonly diameter?: PartMeasure;

    /** One handle, kilograms. */
    readonly massKg?: PartMeasure;

    /** Its matter; `composite` when absent. */
    readonly material?: string;

    /** `#rrggbb`. */
    readonly color?: string;
  }

  /**
   * Declare one handle as a part whose `base` is its middle, the barrel along `Z`.
   *
   * It exposes the sites `grip` and `cordMount` on the barrel frame.
   *
   * @param params The handle and any measure of its author's.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareJumpRopeHandlePart(params);
  }
}
