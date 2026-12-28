import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IObjectPart } from "../../../internal/object-parts/IObjectPart";
import { declareRingHandlePart } from "../../../internal/tool-parts/declareRingHandlePart";
import { declareShearBladePart } from "../../../internal/tool-parts/declareShearBladePart";
import { declareShearPart } from "../../../internal/tool-parts/declareShearPart";

/** Blades, open finger rings and the shears that join two of each on one pivot. */
export namespace AutoMovieArchetypeShear {
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a blade or a handle is made of, which gives its density and its contact. */
  export type Matter = IObjectPart.Matter;

  /** An open ring for a finger. */
  export interface IRingHandleParams {
    /** Diameter of the opening, metres. */
    readonly ringBore: Measure;

    /** Width of the rim round it, metres. */
    readonly rimWidth: Measure;

    /** Height of the rim, metres; as high as it is wide when absent. */
    readonly rimHeight?: Measure;

    /** Mass, kilograms; that of its matter when absent. */
    readonly kg?: Measure;

    /** What it is made of; steel when absent. */
    readonly matter?: Matter;

    /** How the finger may hold it, on its own site `grip`. */
    readonly holds?: IAutoMoviePartSurface["holds"];

    /** What the finger touches; `matter` when absent. */
    readonly gripMatter?: Matter;
  }

  /** One blade with the shank that crosses the pivot to its handle. */
  export interface IBladeParams {
    /** From the pivot to the tip, metres. */
    readonly bladeLength: Measure;

    /** Width at the pivot, metres. */
    readonly bladeWidth: Measure;

    /** Thickness of the sheet, metres. */
    readonly thickness: Measure;

    /** How far behind the pivot the shank ends, metres. */
    readonly shankLength: Measure;

    /** How far beside the pivot the shank ends, metres. */
    readonly handleOffset: Measure;

    /** How far the shut edges pass each other, metres; a third of `bladeWidth` when absent. */
    readonly overlap?: Measure;

    /** Mass, kilograms; that of its matter when absent. */
    readonly kg?: Measure;

    /** What it is made of; steel when absent. */
    readonly matter?: Matter;

    /** Its side at the pivot: `top` for the lower blade, which stands still, and `bottom` for the upper one. */
    readonly pivotSide: "top" | "bottom";

    /** The hand it is made for; the right one when absent. */
    readonly handedness?: "right" | "left";
  }

  /** Two blades and two handles on one screw. */
  export interface IParams {
    /** From the pivot to the tip, metres. */
    readonly bladeLength: Measure;

    /** Width of a blade at the pivot, metres. */
    readonly bladeWidth: Measure;

    /** Thickness of one blade, metres. */
    readonly thickness: Measure;

    /** How far behind the pivot the shanks end, metres. */
    readonly shankLength: Measure;

    /** How far beside the pivot the shanks end, metres; where the two rings touch when absent. */
    readonly handleOffset?: Measure;

    /** How far the shut edges pass each other, metres; a third of `bladeWidth` when absent. */
    readonly overlap?: Measure;

    /** Diameter of the screw, metres; half of `bladeWidth` when absent. */
    readonly screw?: Measure;

    /** Diameter of a ring's opening, metres. */
    readonly ringBore: Measure;

    /** Width of a ring's rim, metres. */
    readonly rimWidth: Measure;

    /** Height of a ring's rim, metres; as high as it is wide when absent. */
    readonly rimHeight?: Measure;

    /** The widest opening, degrees. */
    readonly opening: Measure;

    /** The hand they are made for; the right one when absent. */
    readonly handedness?: "right" | "left";

    /** What the blades and the screw are made of; steel when absent. */
    readonly bladeMatter?: Matter;

    /** What the rings are made of; steel when absent. */
    readonly handleMatter?: Matter;

    /**
     * A lower blade in place of its own. Its port `base` is the pivot, and it has the sites
     * `cutEdge` and `tip`, as {@link blade} gives them.
     */
    readonly lowerBlade?: IAutoMoviePart | IAutoMoviePartUse;

    /** An upper blade in place of its own. Its port `base` is the pivot. */
    readonly upperBlade?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * What the fingers hold, in place of a ring. Its port `base` meets the end of the lower
     * shank from behind, and it has the site `grip`, as {@link ringHandle} gives them.
     */
    readonly fingerHandle?: IAutoMoviePart | IAutoMoviePartUse;

    /** What the thumb holds, mounted the same way on the upper shank. */
    readonly thumbHandle?: IAutoMoviePart | IAutoMoviePartUse;

    /** Mass of the whole shears, kilograms; that of their matter when absent. */
    readonly kg?: number;
  }

  /**
   * Declare a level ring behind the origin, open for a finger along `Y`.
   *
   * Its port `base` is the front of its rim, and its site `grip` lies at its centre.
   *
   * @param params Sizes, matter and hold.
   */
  export function ringHandle(params: IRingHandleParams): IAutoMoviePartAssembly {
    return declareRingHandlePart(params);
  }

  /**
   * Declare one flat blade toward `+Z` with its shank toward `-Z`.
   *
   * Its port `base` is the pivot and `handleMount` the end of the shank. It has the sites
   * `cutEdge` and `tip`.
   *
   * @param params Sizes, matter, side and hand.
   */
  export function blade(params: IBladeParams): IAutoMoviePartAssembly {
    return declareShearBladePart(params);
  }

  /**
   * Declare shears lying flat and shut with the pivot at the origin.
   *
   * Their port `base` is at the pivot. The lower blade and the finger's handle stand still
   * with the sites `cutEdge`, `tip` and `fingerRing`. The control `pivot` opens the upper
   * blade and the thumb's handle with the site `thumbRing`, from 0 to `opening` for either
   * hand.
   *
   * @param params Sizes, matter and the parts supplied in place of its own.
   */
  export function create(params: IParams): IAutoMoviePartAssembly {
    return declareShearPart(params);
  }
}
