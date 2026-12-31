import type { IAutoMovieGarmentDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { declareHandwear } from "../../internal/templates/garments/AutoMovieArchetypeHandwear/garment-handwear/declareHandwear";

/** Palm and back with an inset thumb and tapered fourchettes between digit faces. */
export namespace AutoMovieArchetypeHandwear {
  export interface IDigit {
    /** Flat width across the root, in metres. */
    readonly width: number;
    /** Seam length from base to tip, in metres. */
    readonly length: number;
    /** Widest part of each side gusset. */
    readonly gusset: number;

    /** Metres from the digit's first joint to the stall base, or from the knuckle line for a shared pouch. Defaults to zero. */
    readonly root?: number;
    /** Wearer ring for this digit. A mitten pouch shares the hand ring. */
    readonly ring?: string;
  }

  export interface IParams {
    readonly kind: "full" | "mitten" | "fingerless";
    readonly side: "left" | "right";
    /** Wearer ring shared by the wrist, palm and back. Defaults to the side's hand. */
    readonly hand?: string;
    /** Depth in metres held with the wrist. Omit to support only the rim. */
    readonly wristDepth?: number;
    /** Wrist to finger roots. */
    readonly palm: number;
    /** Distance from wrist to the lower thumb root. */
    readonly thumbBase: number;
    readonly thumb: IDigit;
    /** Index through little finger, or one shared pouch for a mitten. */
    readonly fingers: readonly IDigit[];
    /** Check the wrist or a free tip named `thumb.tip` or `finger0.tip` through `finger3.tip`. */
    readonly passages?: IAutoMovieGarmentDeclaration["passages"];
    readonly allowance: number;
    readonly density: number;
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
    readonly spacing?: number;
  }

  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams,
  ): IAutoMovieGarmentDeclaration {
    return declareHandwear(location, params);
  }
}
