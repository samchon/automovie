import type {
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import { assembleGarment } from "../../internal/garment-assembly/assembleGarment";
import { declareWrap } from "../../internal/garment-cover/declareWrap";
import type { AutoMovieArchetypeGarment as G } from "./AutoMovieArchetypeGarment";

/** Towels, sashes and bandages wound around a named ring. */
export namespace AutoMovieArchetypeWrap {
  export interface IParams extends Omit<
    G.IStrip,
    "free" | "placement" | "mirror"
  > {
    /** Each course runs lengthwise around this wearer ring. */
    readonly ring: string;
    /** Start of the first course in the garment frame. */
    readonly origin: D.IPlacement["translation"];
    /** Lap past the start of each course, in metres. */
    readonly overlap: number;
    /** Number of courses sewn edge to edge. @type uint32 @minimum 1 */
    readonly courses: number;
    /** Omit to leave both ends free. */
    readonly fastening?: "tie" | "button";
  }

  export function wrap(params: IParams): G.IBlock {
    return declareWrap(params);
  }

  export interface IDraft {
    readonly cut: IParams;
    readonly density: number;
    readonly fabric?: D["fabric"];
    readonly spacing?: number;
  }

  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IDraft,
  ): D {
    return assembleGarment(location, {
      id: params.cut.id,
      density: params.density,
      fabric: params.fabric,
      spacing: params.spacing,
      parts: [declareWrap(params.cut)],
    });
  }
}
