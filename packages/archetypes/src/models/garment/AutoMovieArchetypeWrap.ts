import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSolid,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import { declareWrap } from "../../internal/garment-cover/declareWrap";
import { AutoMovieArchetypeGarment } from "./AutoMovieArchetypeGarment";

/** Towels, sashes and bandages wound around a named ring. */
export namespace AutoMovieArchetypeWrap {
  export interface IParams extends Omit<
    AutoMovieArchetypeGarment.IStrip,
    "free" | "placement" | "mirror" | "width"
  > {
    readonly width: number;
    /** Each course runs lengthwise around this wearer ring. */
    readonly ring: string;
    /** Start of the first course in the garment frame. */
    readonly origin: IAutoMovieGarmentDeclaration.IPlacement["translation"];
    /** Lap past the start of each course, in metres. */
    readonly overlap: number;
    /** Number of courses sewn edge to edge. @type uint32 @minimum 1 */
    readonly courses: number;
    /** Omit to leave both ends free. */
    readonly fastening?: "tie" | "button";
    /** Body for each course button. Omission uses the estimated shirt button. */
    readonly button?: IAutoMovieGarmentSolid.IBody;
  }

  /** Read top, bottom, start.i and end.i with AutoMovieCompiler.expandGarmentGroups before joining. */
  export function wrap(params: IParams): AutoMovieArchetypeGarment.IBlock {
    return declareWrap(params);
  }

  export interface IDraft {
    readonly cut: IParams;
    readonly density: number;
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
    readonly spacing?: number;
  }

  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IDraft,
  ): IAutoMovieGarmentDeclaration {
    return AutoMovieArchetypeGarment.draft(location, {
      id: params.cut.id,
      density: params.density,
      fabric: params.fabric,
      spacing: params.spacing,
      parts: [wrap(params.cut)],
    });
  }
}
