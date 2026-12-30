import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { FOOTBALL_FLAG_BANDS } from "../../../internal/sport-implements/FOOTBALL_FLAG_BANDS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { createFootballFlagArchetype } from "../../../internal/sport-implements/createFootballFlagArchetype";
import { declareFootballFlagPart } from "../../../internal/sport-parts/declareFootballFlagPart";

/** One flag of flag football, the strip that hangs from a player's belt. */
export namespace AutoMovieArchetypeFootballFlag {
  /**
   * One flag of a flag football belt at the IFAF Flag Football Rules'
   * dimensions: a strip 15 to 16 inches long from its socket (the middle, 15.5
   * in), 1.8 to 2.0 inches wide (1.9 in) and 0.02 to 0.10 inches thick (0.06
   * in), hanging down along -Y from its socket at the origin. It is limp: hinges
   * across it let it swing and fold as the wearer runs. A player wears one at each
   * hip on a belt of its own model; the belt lets go of `mount` when a
   * defender's hand pulls the flag.
   *
   * `mount` is where it clips to the belt, worn on the hips; `tip` its free
   * end, `grip` the middle a pulling hand closes on.
   *
   * @param params The mass and any size or stiffness the author states.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeFootballFlag.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFootballFlag.Affordance,
    AutoMovieArchetypeFootballFlag.Dimension
  > {
    return createFootballFlagArchetype(params, seed);
  }

  /* Companion types and constants of {@link AutoMovieArchetypeFootballFlag.create}. */
  /**
   * `mount`, where it clips to the belt; `grip`, its middle; `tip`, its free
   * end; `fold1` and on, the hinges across it from the top.
   */
  export type Affordance = "mount" | "grip" | "tip" | `fold${number}`;

  /** The strip's sizes, metres. */
  export type Size = "length" | "width" | "thickness";

  /**
   * The dimensions: a {@link Size}; `fold`, how far the strip turns at a hinge
   * either way, degrees; `lengths`, the number of strips; and `mass`, kilograms.
   */
  export type Dimension = Size | "fold" | "mass" | "lengths";

  /** What the rules allow of each size, which binds no stated one. */
  export const BANDS: Readonly<Record<Size, IAutoMovieModelBand>> =
    FOOTBALL_FLAG_BANDS;

  /**
   * The parts that have a color of their own:
   *
   * - `flag`: the strip.
   */
  export type Colored = "flag";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.footballFlag;

  /**
   * The author states the mass. A size left out is the middle of the rules'
   * range.
   */
  export interface IParams extends Partial<Record<Size, number>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** How far the strip turns at a hinge either way, degrees; 80 when absent. */
    fold?: number;

    /**
     * How many equal lengths the strip hangs in, with a hinge between each two; 5
     * when absent.
     *
     * @type uint32
     * @minimum 1
     */
    lengths?: number;

    /** The flag's mass, kilograms. */
    mass: number;

    /** The model's id, unique in a scene; `footballFlag` when absent. */
    id?: string;
  }

  /** Reference mass in kilograms. */
  export const REFERENCE = { mass: 0.02 } as const;

  /** A football flag as one part, metres, degrees and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Size | "fold", PartMeasure>>> {
    readonly lengths?: number;
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a flag football strip as one part exposing `mount`, `grip`, `tip` and `fold1..N-1`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFootballFlagPart(params);
  }
}
