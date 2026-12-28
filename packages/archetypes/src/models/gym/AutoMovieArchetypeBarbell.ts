import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareBarbellPart } from "../../internal/gym-parts/declareBarbellPart";
import { BARBELL_BANDS } from "../../internal/load-models/BARBELL_BANDS";
import { BARBELL_UNITS } from "../../internal/load-models/BARBELL_UNITS";
import { LOAD_COLORS } from "../../internal/load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../../internal/load-models/LOAD_DRESSES";
import { createBarbellArchetype } from "../../internal/load-models/createBarbellArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeSleeve } from "./AutoMovieArchetypeSleeve";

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
   * - `leftGrip`: where the left hand holds the shaft, on `+X`, taken from the
   *   `-Z` side.
   * - `rightGrip`: where the right hand holds it, on `-X`.
   * - `leftSleeveMount`, `rightSleeveMount`: where the next loose plate goes on, against the
   *   collar or the discs of `load`, `+Y` out of the bar. The plate's `bore` is
   *   set here.
   * - `spinLeft`, `spinRight`: the bearing each sleeve turns on with its discs and
   *   its plates, without limit, while the hands hold the shaft still.
   * - `leftEnd`, `rightEnd`: the ends of the bar, `+Y` out of it, one of which a
   *   landmine's `sleeve` takes.
   */
  export type Affordance =
    | "leftGrip" | "rightGrip"
    | "leftSleeveMount" | "rightSleeveMount"
    | "spinLeft" | "spinRight"
    | "leftEnd" | "rightEnd";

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
   * The parts that have a color of their own:
   *
   * - `shaft`, `sleeves`, `discs`: each its own.
   */
  export type Colored = "shaft" | "sleeves" | "discs";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = LOAD_COLORS.barbell;

  /**
   * The parameters. A bar of a `kind` takes its length, diameter and mass from the
   * rules where the author states none. A bar without one is its author's own, who
   * states all three.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** Distance between grip centres and length of each occupied grip, metres. */
    grip: number;
    hand: number;
    /** Per-side kilograms. A nonzero load requires stack thickness and outer diameter in metres. */
    load: number;
    /** Which of the rules' bars; the author's own when absent. */
    kind?: Kind;

    /** The model's id, unique in a scene; `barbell` when absent. */
    id?: string;
  }

  /**
   * A weightlifting barbell: a steel bar with a sleeve at each end, and the
   * discs loaded on the sleeves when a load is given.
   *
   * The bar lies along `X` with its middle at the origin. The origin is on the
   * bar's axis, so a scene that rests the bar on the floor places it a loaded
   * disc's radius up. `leftGrip` (on `+X`) and `rightGrip` are where the two
   * hands hold it, taken from the `-Z` side, `grip` apart.
   *
   * A shaft with a stated `whip` bends. The channel `whip` says how many metres the
   * inner collars lie below the shaft's middle, negative where they lie above it. The
   * staging sets it, since the load does not bend the shaft by itself.
   *
   * Use `detail: "high"` for the knurls and rings of the shaft, the sleeves' collars and
   * end caps and discs with a rim and a hub. A shaft that bends stays plain.
   *
   * @param params The kind or the bar's own sizes, the hands and the load.
   * @param seed The draw's seed.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBarbell.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBarbell.Affordance,
    AutoMovieArchetypeBarbell.Dimension
  > {
    const { detail, ...bar } = params;
    return dressModel(
      createBarbellArchetype(bar, seed),
      detail,
      LOAD_DRESSES.barbell,
    );
  }

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BARBELL_UNITS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = BARBELL_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      mens: true,
      womens: true,
    }),
  } as const;

  /** Reference grip spacing, hand width and load in metres and kilograms. */
  export const REFERENCE = { grip: 0.6, hand: 0.1, load: 0 } as const;

  /** A straight bar that is one part, metres and kilograms, with the plates on it. */
  export interface IPartParams
    extends
      AutoMovieArchetypeSleeve.ILoading,
      Readonly<
        Partial<
          Record<
            | "length" | "diameter" | "between" | "shoulder" | "sleeve"
            | "grip" | "hand",
            PartMeasure
          >
        >
      > {
    /** Which of the rules' bars gives the sizes that are not stated; `mens` when absent. */
    readonly kind?: Kind;

    /** The whole bar without plates. */
    readonly massKg?: PartMeasure;

    /** The shaft of it between the two sleeves, which share the rest; an estimate when absent. */
    readonly shaftKg?: PartMeasure;

    /** What differs from {@link COLORS}, as `#rrggbb`; each plate states its own. */
    readonly colors?: Readonly<Partial<Record<Exclude<Colored, "discs">, string>>>;
  }

  /**
   * Declare a barbell as one part along `X` with the middle of its axis on `base`.
   *
   * The sites and the bearings are those of the bar that {@link create} makes. The plates of
   * either side are parts of their own, fixed on the sleeve from its collar out. The shaft does
   * not bend.
   *
   * @param params The kind, the sizes, the hands and the plates; an empty men's bar when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBarbellPart(params);
  }
}
