import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { WornPropDrawDimension } from "../../../internal/wearable-geometry/WornPropDrawDimension";
import { createWatchArchetype } from "../../../internal/wearable-geometry/createWatchArchetype";

/** Constructs a wristwatch, laid flat or closed round a wrist. */
export namespace AutoMovieArchetypeWatch {
  /**
   * Build a wristwatch resting dial up, with 12 o'clock toward model `-Z`.
   *
   * With `depth` the strap is a straight band along Z. With `wristDiameter` it
   * closes round a wrist whose axis runs along X. `crownDiameter` adds a winding
   * crown on the case's side that turns about its axis.
   *
   * @param params Source and measured dimensions for this item.
   * @param seed Stream for remaining catalogue measurements.
   * @returns A declaration with grip, wearing and reading sites.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWatch.Affordance,
    AutoMovieArchetypeWatch.Dimension
  > {
    return createWatchArchetype(params, seed);
  }

  /**
   * Places:
   *
   * - `hold`: the case, pinched across its width.
   * - `face`, `bezel`: the dial and the rim toward 12 o'clock.
   * - `wear`: the underside the wrist touches.
   * - `clasp`: the buckle, at the straight strap's end or under the closed one.
   * - `crown`, `crownPinch`: the winding crown's turn and the pinch round it, on
   *   a watch that states `crownDiameter`.
   */
  export type Affordance =
    | "face"
    | "hold"
    | "wear"
    | "clasp"
    | "bezel"
    | "crownPinch"
    | "crown";

  /**
   * `width` is the case's width, `height` its thickness and `depth` the strap's
   * length along Z, in metres. `mass` is in kilograms.
   */
  export type Dimension = WornPropDrawDimension;

  /** Source and measured dimensions shared by both strap forms. */
  export interface IBase {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `wearable`. */
    id?: string;

    /** Strap thickness in metres. */
    thickness: number;

    /** Strap width in metres. */
    strapWidth: number;
  }

  /** A case with a winding crown. */
  export interface ICrowned {
    /** Winding crown diameter in metres. */
    crownDiameter: number;

    /**
     * The case side the crown stands on: 3 o'clock (`right`, toward `+X`) or 9
     * o'clock (`left`).
     */
    crownSide: "right" | "left";
  }

  /** A case without a winding crown. */
  export interface IUncrowned {
    /** No crown stands on this case. */
    crownDiameter?: undefined;

    /** A crown that is absent has no side. */
    crownSide?: undefined;
  }

  /** A watch lying with its strap straight. */
  export interface IFlat extends IBase {
    /** Strap length in metres. */
    depth: number;

    /** A flat strap circles no wrist. */
    wristDiameter?: undefined;
  }

  /** A watch with its strap closed round a wrist. */
  export interface IWorn extends IBase {
    /** The wrist the strap circles, in metres. */
    wristDiameter: number;

    /** A closed strap's length follows from the wrist. */
    depth?: undefined;
  }

  /** Spans in metres and mass in kilograms, for a flat or closed strap. */
  export type IParams = (IFlat | IWorn) & (ICrowned | IUncrowned);
}
