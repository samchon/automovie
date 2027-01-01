import { CHOPSTICKS_REFERENCE } from "../../internal/templates/chopsticks/CHOPSTICKS_REFERENCE";
import { CHOPSTICKS_COLORS } from "../../internal/templates/chopsticks/CHOPSTICKS_COLORS";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareChopsticksPart } from "../../internal/templates/chopsticks/declareChopsticksPart";

/** Constructs a pair of chopsticks as a hand holds them, or a single one. */
export namespace AutoMovieArchetypeChopsticks {
  /** Fixed grip, index pad and tip contact. */
  export type Affordance = "pinch" | "grip" | "index" | "tips";

  /** Every size measurement. */
  export type Dimension = keyof ISize;

  /** `pair` or `single`. */
  export type Kind = "pair" | "single";

  /** Coloured parts. */
  export type Colored = "sticks";

  /** Authored default colours. */
  export const COLORS: Readonly<Record<Colored, string>> = CHOPSTICKS_COLORS;

  /** Compatibility create-style parameters. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    kind?: Kind;
    fixed?: Readonly<Partial<ISize>>;
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Measurements of the wooden rods. */
  export interface ISize {
    length: number;
    diameter: number;
    hold: number;
    gripLength: number;
    spread: number;
    mass: number;
  }

  /** Names a caller may choose from. */
  export const CHOICES = { kind: ["pair", "single"] as const } as const;

  /** Estimated sizes of a pair. */
  export const REFERENCE: Readonly<Omit<ISize, "hold">> = CHOPSTICKS_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Kind, sizes, travel and mass of chopsticks. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly kg?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare one chopstick or a pair in a hand. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareChopsticksPart(params);
  }
}
