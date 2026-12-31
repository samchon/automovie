import type {
  AutoMovieModelUnit,
  IAutoMovieEnvironmentWay,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { ESCALATOR_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeEscalator/ESCALATOR_CONSTANTS";
import { declareEscalatorPart } from "../../internal/templates/AutoMovieArchetypeEscalator/declareEscalatorPart";
import { declareEscalatorWay } from "../../internal/templates/AutoMovieArchetypeEscalator/declareEscalatorWay";

const { ESCALATOR_BANDS, ESCALATOR_BUILD, ESCALATOR_COLORS, ESCALATOR_REFERENCE, ESCALATOR_UNITS } = ESCALATOR_CONSTANTS;

/** Declares an escalator truss, landings, balustrades, handrails and run channel. */
export namespace AutoMovieArchetypeEscalator {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Ground =
    | "lowerLanding"
    | "lowerRun"
    | "lowerBend"
    | "incline"
    | "upperBend"
    | "upperRun"
    | "upperLanding";

  export const GROUNDS: readonly Ground[] = [
    "lowerLanding",
    "lowerRun",
    "lowerBend",
    "incline",
    "upperBend",
    "upperRun",
    "upperLanding",
  ];

  export type Dimension = keyof typeof ESCALATOR_UNITS;
  export type Colored = keyof typeof ESCALATOR_COLORS;
  export interface ITransition {
    readonly level: number;
    readonly upperRadius: number;
    readonly lowerRadius: number;
  }
  export interface IBuild {
    readonly pitch: number;
    readonly turn: number;
    readonly skirt: { readonly above: number; readonly thickness: number; readonly gap: number };
    readonly balustrade: { readonly thickness: number; readonly opacity: number };
  }
  export const BUILD: Readonly<IBuild> = ESCALATOR_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = ESCALATOR_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = ESCALATOR_UNITS;
  export const REFERENCE = ESCALATOR_REFERENCE;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = ESCALATOR_BANDS;

  /** Accepted authoring inputs for an escalator part. */
  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly transition?: ITransition;
    readonly build?: Readonly<{
      readonly pitch?: number;
      readonly turn?: number;
      readonly skirt?: Partial<IBuild["skirt"]>;
      readonly balustrade?: Partial<IBuild["balustrade"]>;
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** What a way over an escalator joins. */
  export interface IWayProps {
    readonly id?: string;
    readonly lower: IAutoMovieEnvironmentWay["from"];
    readonly upper: IAutoMovieEnvironmentWay["to"];
    readonly runs: "up" | "down";
    readonly height?: number;
  }

  /** Declare an escalator as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareEscalatorPart(params);
  }

  /** The way over the steps from one floor to the other, in the direction of the band. */
  export function way(props: IWayProps): IAutoMovieEnvironmentWay {
    return declareEscalatorWay(props);
  }
}
