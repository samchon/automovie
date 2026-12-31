import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareLoadedBarPart } from "../../internal/templates/gym/gym-parts/declareLoadedBarPart";
import { declareSleevePart } from "../../internal/templates/gym/gym-parts/declareSleevePart";
import { declareSleevePlatePart } from "../../internal/templates/gym/gym-parts/declareSleevePlatePart";

/**
 * The pieces of a bar that takes weight plates: a turning sleeve, a plate for it and a straight
 * bar between two sleeves. Metres and kilograms.
 */
export namespace AutoMovieArchetypeSleeve {
  /** A number, or an expression over the quantities of an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a plate weighs and by which rule. */
  export type Weight = IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartLeaf.Weight,
    string
  >;

  /** The standard by which plates and sleeves fit. */
  export interface IFitting {
    /** Name of the standard, alike on both; `olympic-sleeve` when absent. */
    readonly fitSpec?: string;

    /** Least and most that a bore's radius exceeds the sleeve's; from 0 to 2 mm when absent. */
    readonly clearance?: readonly [Measure, Measure];
  }

  /** One round plate. */
  export interface IPlateParams extends IFitting {
    /** Across the rim. */
    readonly outerDiameter: Measure;

    /** Across the hole. */
    readonly boreDiameter: Measure;

    /** Between the two faces. */
    readonly thickness: Measure;

    /** What it weighs where no `weight` is stated. */
    readonly kg: Measure;

    /** Across the sleeve that it goes on, which the next plate meets too; 50 mm when absent. */
    readonly sleeveDiameter?: Measure;

    /** `iron` when absent. */
    readonly material?: string;

    /** `#rrggbb`; near black when absent. */
    readonly color?: string;

    /** A rule for its weight in place of `kg`. */
    readonly weight?: Weight;

    /** Surface of the plate in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** One plate fixed on a sleeve. */
  export interface IPlateInstall {
    /** Its name on this sleeve, which stays when the others change. */
    readonly key: string;

    /** A plate with the port and the site `next`, such as that of {@link plate}. */
    readonly part: IAutoMoviePart | IAutoMoviePartUse;

    /** Its port that goes on the sleeve: `bore` of a weight plate; `base` when absent. */
    readonly port?: string;
  }

  /** What a bar of any form carries on its two sleeves, each side from its collar out. */
  export interface ILoading extends IFitting {
    /** The plates of the sleeve toward `+X`; an empty sleeve when absent. */
    readonly leftPlates?: readonly IPlateInstall[];

    /** The plates of the sleeve toward `-X`. */
    readonly rightPlates?: readonly IPlateInstall[];
  }

  /** A sleeve with the plates that belong to it. */
  export interface ISleeveParams extends IFitting {
    /** From the bearing to the outer end. */
    readonly length: Measure;

    /** Across the sleeve. */
    readonly diameter: Measure;

    /** From the bearing to the face that the first plate goes on against. */
    readonly collarWidth: Measure;

    /** The sleeve without its plates. */
    readonly kg: Measure;

    /** `steel` when absent. */
    readonly material?: string;

    /** `#rrggbb`; that of bright steel when absent. */
    readonly color?: string;

    /** The plates from the collar out. A plate that comes off is a model of its own instead. */
    readonly plates?: readonly IPlateInstall[];

    /** How far the sleeve turns on the bar, degrees; without limit when absent. */
    readonly spinRange?: IAutoMoviePartAxis["range"];

    /** Surface of the sleeve in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** A straight bar between two sleeves. */
  export interface IBarParams {
    /** From one sleeve's bearing to the other's. */
    readonly between: Measure;

    /** Across the shaft where it is held. */
    readonly shaftDiameter: Measure;

    /** Between the middles of the two hands. */
    readonly grip: Measure;

    /** Length of shaft that one hand closes on. */
    readonly hand: Measure;

    /** The shaft without its sleeves. */
    readonly shaftKg: Measure;

    /** The sleeve toward `+X`, such as that of {@link create}. */
    readonly leftSleeve: IAutoMoviePart | IAutoMoviePartUse;

    /** The sleeve toward `-X`. */
    readonly rightSleeve: IAutoMoviePart | IAutoMoviePartUse;

    /** `steel` when absent. */
    readonly material?: string;

    /** `#rrggbb`; that of bright steel when absent. */
    readonly color?: string;

    /** Surface of the shaft in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a round plate, whose back face goes on a sleeve at `base`.
   *
   * `next` is where the plate after it goes on, and `grip` the plate held by its rim.
   */
  export function plate(params: IPlateParams): IAutoMoviePartLeaf {
    return declareSleevePlatePart(params);
  }

  /**
   * Declare a sleeve from its bearing at `base` along `+Y`.
   *
   * `mount` is where the next loose plate goes on, against the collar or the last plate, and
   * turns with `spin`. `end` is the far end of the bar, which does not turn.
   */
  export function create(params: ISleeveParams): IAutoMoviePartAssembly {
    return declareSleevePart(params);
  }

  /**
   * Declare a straight bar along `X` with its middle on `base`.
   *
   * `leftGrip`, toward `+X`, and `rightGrip` are held from the `-Z` side. `leftSleeveMount`,
   * `leftEnd`, `spinLeft` and those of the right are the places and the bearings of the sleeves.
   */
  export function bar(params: IBarParams): IAutoMoviePartAssembly {
    return declareLoadedBarPart(params);
  }
}
