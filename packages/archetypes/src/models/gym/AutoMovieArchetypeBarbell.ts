import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { BARBELL_BANDS } from "../../internal/load-models/BARBELL_BANDS";
import { BARBELL_RULE } from "../../internal/load-models/BARBELL_RULE";
import { BARBELL_UNITS } from "../../internal/load-models/BARBELL_UNITS";
import { createBarbellArchetype } from "../../internal/load-models/createBarbellArchetype";

/** A weightlifting barbell: the long steel bar that weight plates slide onto. */
export namespace AutoMovieArchetypeBarbell {
  /**
   * The kinds of bar, by the IWF's rules:
   *
   * - `mens`: the men's bar, 2.2 m long, 28 mm thick and 20 kg.
   * - `womens`: the women's bar, 2.01 m long, 25 mm thick and 15 kg.
   */
  export type Kind = "mens" | "womens";

  /**
   * The affordance ids:
   *
   * - `gripLeft`: where the left hand holds the shaft, on `+X`, taken from the
   *   `-Z` side.
   * - `gripRight`: where the right hand holds it, on `-X`.
   * - `sleeveLeft`, `sleeveRight`: where the next loose plate goes on, against the
   *   collar or the discs of `load`, `+Y` out of the bar. The plate's `bore` is
   *   set here.
   * - `spinLeft`, `spinRight`: the bearing each sleeve turns on with its discs and
   *   its plates, without limit, while the hands hold the shaft still.
   * - `endLeft`, `endRight`: the ends of the bar, `+Y` out of it, one of which a
   *   landmine's `sleeve` takes.
   */
  export type Affordance =
    | "gripLeft" | "gripRight"
    | "sleeveLeft" | "sleeveRight"
    | "spinLeft" | "spinRight"
    | "endLeft" | "endRight";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: the whole bar, end to end.
   * - `diameter`: the shaft where it is gripped.
   * - `mass`: the bar alone, kilograms.
   * - `grip`: between the middles of the two hands.
   * - `load`: the discs and collar on each side, kilograms; 0 is the empty bar.
   * - `hand`: the length of shaft one hand closes on.
   * - `stack`, `disc`: how thick the discs of one side are together, and how wide.
   * - `between`: between the two inner collars.
   * - `shoulder`: the width of an inner collar, which the first disc sits against.
   * - `sleeve`: a sleeve's diameter.
   * - `whip`: how far the inner collars go down at most against the shaft's middle.
   */
  export type Dimension = "length" | "diameter" | "mass" | "grip" | "load" | "hand" | "stack" | "disc"
    | "between" | "shoulder" | "sleeve" | "whip";

  /**
   * The parameters: the kind, and any dimension of a bar of another build. The
   * kind's published figure holds for each size of the bar left out.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    /** Distance between grip centres and length of each occupied grip, metres. */
    grip: number;
    hand: number;
    /** Per-side kilograms. A nonzero load requires stack thickness and outer diameter in metres. */
    load: number;
    /** Which bar. */
    kind: Kind;

    /** The model's id, unique in a scene; `barbell` when absent. */
    id?: string;
  }

  /**
   * A weightlifting barbell: a steel bar with a sleeve at each end, and the
   * discs loaded on the sleeves when a load is given.
   *
   * The bar lies along `X` with its middle at the origin. The origin is on the
   * bar's axis, so a scene that rests the bar on the floor places it a loaded
   * disc's radius up. `gripLeft` (on `+X`) and `gripRight` are where the two
   * hands hold it, taken from the `-Z` side, `grip` apart.
   *
   * A shaft with a stated `whip` bends. The channel `whip` says how many metres the
   * inner collars lie below the shaft's middle, negative where they lie above it. The
   * staging sets it, since the load does not bend the shaft by itself.
   *
   * @param params The kind, any dimension the author fixes, and the load.
   * @param seed Selects any free catalogue dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBarbell.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBarbell.Affordance,
    AutoMovieArchetypeBarbell.Dimension
  > {
    return createBarbellArchetype(params, seed);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    mens: true,
    womens: true,
  });

  /**
   * The distance between the inner collars, metres (IWF, the rules on the
   * barbell).
   */
  export const BETWEEN: number = BARBELL_RULE.between;

  /** A sleeve's diameter, metres (IWF, the rules on the barbell). */
  export const SLEEVE: number = BARBELL_RULE.sleeve;

  /** The largest disc's diameter, metres (IWF, the rules on the barbell). */
  export const DISC: number = BARBELL_RULE.disc;

  /**
   * The inner collar's width, which the first disc sits against, metres (IWF,
   * the rules on the barbell: 30 mm).
   */
  export const SHOULDER: number = BARBELL_RULE.shoulder;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BARBELL_UNITS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = BARBELL_BANDS;
}
