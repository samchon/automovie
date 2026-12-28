import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { declareDrinkwarePart } from "../../../internal/container-parts/declareDrinkwarePart";
import type { IObjectPart } from "../../../internal/object-parts/IObjectPart";
import { DRINKWARE_BREAKING } from "../../../internal/tableware-geometry/DRINKWARE_BREAKING";
import { DRINKWARE_FORMS } from "../../../internal/tableware-geometry/DRINKWARE_FORMS";
import { DRINKWARE_MODELS } from "../../../internal/tableware-geometry/DRINKWARE_MODELS";
import { DRINKWARE_REFERENCE } from "../../../internal/tableware-geometry/DRINKWARE_REFERENCE";
import { DRINKWARE_UNITS } from "../../../internal/tableware-geometry/DRINKWARE_UNITS";
import { createDrinkwareArchetype } from "../../../internal/tableware-geometry/createDrinkwareArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Creates drinking vessels with named grip, rim and opening affordances. */
export namespace AutoMovieArchetypeDrinkware {
  /**
   * A drinking vessel with its grips, rim and opening.
   * Use `detail: "high"` for a rounded lip, a shaped foot and the drawn stem or handle mounts.
   *
   * The vessel stands at the origin with `+Y` up. A mug and a glass run straight
   * from floor to rim, a cup opens to its rim, a wine glass opens to its belly
   * and closes to its rim, and a bottle stands upright to its shoulder and
   * closes to its neck. Choose `body` for a grip on the body and `lip` for the
   * rim on the `+Z` side. A mug or cup adds a hook on the `+X` handle bar. A
   * wine glass adds a `stem` grip. A bottle adds `neck` and `mouth`. Grip
   * aperture measures the bar or cylinder diameter. On a hook, length measures
   * the clear loop height.
   *
   * A vessel without a fill is empty. A fill puts a drink into the body, `fill`
   * times `fullContents` heavy, which stands at `level`.
   * It is seen level however the vessel tilts, and the channel `filling` adds to it
   * or takes from it as a share of the whole inside, up to the mouth: 0 is the stated
   * drink. Its weight goes with it, while the model's own `mass` stays that of the empty
   * vessel. Mugs and cups are of ceramic, water bottles of plastic and the other vessels
   * of glass.
   *
   * @example
   *   // A glass beer mug, by its parts: a clear tumbler with a loop.
   *   const stein = AutoMovieArchetypeDrinkware.create({
   *     location,
   *     form: { ...AutoMovieArchetypeDrinkware.FORMS.glass, name: "beer mug", handle: true },
   *     ...AutoMovieArchetypeDrinkware.REFERENCE.mug,
   *     mass: 0.6,
   *   });
   *
   * @param params The kind or the parts, the empty mass, a beer bottle's catalogue record,
   *   the fill and any other size.
   * @param seed Picks a beer bottle's catalogue record where none is named.
   * @returns The vessel declaration with grips and optional breakage.
   */
  export function create(
    params: AutoMovieArchetypeDrinkware.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDrinkware.Affordance,
    AutoMovieArchetypeDrinkware.Dimension
  > {
    return createDrinkwareArchetype(params, seed);
  }

  /**
   * The energy that broke a half-litre beer bottle in a drop tower, joules, by
   * its fill, for the `fracture` of {@link IKindParams}. Only an empty bottle, 0,
   * and a full one, 1, were tested: any other fill has no figure here. No vessel
   * takes it by itself.
   */
  export const BREAKING: Readonly<Partial<Record<number, number>>> =
    DRINKWARE_BREAKING;

  /**
   * The kinds of drinking vessel: a `mug`, a `cup`, a tumbler `glass`, a
   * stemmed `wineGlass`, a `beerBottle`, a `waterBottle` and a `wineBottle`.
   */
  export type Kind =
    | "mug"
    | "cup"
    | "glass"
    | "wineGlass"
    | "beerBottle"
    | "waterBottle"
    | "wineBottle";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    mug: true,
    cup: true,
    glass: true,
    wineGlass: true,
    beerBottle: true,
    waterBottle: true,
    wineBottle: true,
  });

  /** The parts, matter and look of each named kind, to state another from. */
  export const FORMS: Readonly<Record<Kind, IForm>> = DRINKWARE_FORMS;

  /**
   * The parts a vessel has, its matter and its look. Its sizes, limits, grips and
   * openings follow from them, whether or not it has a name among the kinds.
   */
  export interface IForm {
    /** What the vessel is called. */
    name: string;

    /**
     * The body: `straight` from floor to rim, `opening` to its rim, widest at its
     * `belly` and closing to its rim, or upright to its `shoulder` and closing to
     * a neck.
     */
    outline: "straight" | "opening" | "belly" | "shoulder";

    /**
     * How steeply an opening body leaves its floor, degrees from level along the
     * ellipse of its bowl; 30 when absent.
     *
     * @minimum 0
     * @exclusiveMaximum 90
     */
    opens?: number;

    /**
     * How far a belly or a shoulder closes toward level, degrees from upright along
     * its ellipse; 60 when absent.
     *
     * @exclusiveMinimum 0
     * @maximum 90
     */
    closes?: number;

    /** Whether a loop stands off the body at `+X`. */
    handle: boolean;

    /** Whether the body stands on a stem over a foot. */
    stem: boolean;

    /** What the vessel is of. */
    material: AutoMovieModelMaterial;

    /** What it sounds like when it is set down. */
    acoustic: AutoMovieAcousticMaterial;

    /** Color of the vessel, as `#rrggbb`. */
    color: string;

    /** How much its wall hides what stands behind it, picture only. */
    opacity: number;

    /** Color of what stands in it, picture only. */
    drinkColor: string;

    /** Where a full charge stands, as a share of the height inside the body. */
    full: number;
  }

  /**
   * The affordance ids. Which a vessel has follows from its parts; the kinds
   * named here are those that have the part:
   *
   * - `body`: a power grip round the body, taken from the `-X` side; every kind.
   * - `grip`: the centre of a mug's or a cup's hook bar.
   * - `stem`: a wine glass's stem, pinched.
   * - `neck`: a bottle's neck.
   * - `mouth`: a bottle's opening, a socket facing up.
   * - `lip`: the rim on the `+Z` side, an edge the mouth meets; every kind.
   */
  export type Affordance =
    | "body"
    | "grip"
    | "stem"
    | "neck"
    | "mouth"
    | "lip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the rim above the base.
   * - `diameter`: the body's outer diameter at its widest.
   * - `floorDiameter`: a mug's, cup's, glass's or wine glass's bowl at its floor;
   *   a mug's and a glass's follows `diameter` when absent.
   * - `rimDiameter`: a mug's, glass's or wine glass's rim; a mug's and a glass's
   *   follows `diameter` when absent.
   * - `belly`: the share of the body's height up to a wine glass's widest place
   *   or a bottle's shoulder, between zero and one.
   * - `handleDiameter`: the thickness of a mug's or a cup's handle bar.
   * - `handleOpening`: the gap between the body and the handle bar, which the
   *   fingers pass through.
   * - `handleLoop`: the loop's inside height between its stubs, which the fingers
   *   pass through side by side.
   * - `stemLength`: the top of a wine glass's stem above its base.
   * - `stemDiameter`: a wine glass's stem.
   * - `baseDiameter`: a wine glass's foot.
   * - `neckDiameter`: a bottle's neck at its finish.
   * - `neckHeight`: a bottle's straight neck above its shoulder.
   * - `wall`: bottom, side and wine-glass foot thickness.
   * - `fullContents`: mass of a full liquid charge, kilograms; stated for a filled
   *   vessel.
   * - `mass`: the empty vessel, kilograms; stated for every kind but a cup and a
   *   catalogued beer bottle.
   * - `fill`: the share of the capacity filled, from zero to one.
   * - `level`: where the drink's surface stands, as a share of the height inside
   *   the body; a common level of the kind times `fill` when absent.
   */
  export type Dimension =
    | "height"
    | "diameter"
    | "floorDiameter"
    | "rimDiameter"
    | "belly"
    | "handleDiameter"
    | "handleOpening"
    | "handleLoop"
    | "stemLength"
    | "stemDiameter"
    | "baseDiameter"
    | "neckDiameter"
    | "neckHeight"
    | "wall"
    | "fullContents"
    | "mass"
    | "fill"
    | "level";

  /** What has a color of its own: the `vessel` and the `drink` in it. */
  export type Colored = "vessel" | "drink";

  /** Each dimension's unit, which its reference and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DRINKWARE_UNITS;

  /** The parameters: the kind, the fill and any size other than the reference. */
  export type IParams =
    | {
        [K in Kind]: IKindParams<K>;
      }[Kind]
    | IFormedParams;

  /**
   * A vessel by its own parts. It has no reference sizes, so its author states
   * each one the parts need, or takes them from {@link REFERENCE}.
   */
  export interface IFormedParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    /** Never present: the parts are stated instead. */
    kind?: never;

    /** The parts the vessel has. */
    form: IForm;

    /** What differs from the colors of its form, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** An impact threshold measured on this vessel at this fill, joules. */
    fracture?: number;

    /** Never present: the author states the sizes. */
    model?: never;

    /** The model's id, unique in a scene; `drinkware` when absent. */
    id?: string;

    /** Finite fraction of the full contents, from zero to one; empty when absent. */
    fill?: number;
  }

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends AutoMovieArchetypeDetail.IOptions, Partial<
    Record<Dimension, number>
  > {
    /** Which vessel. */
    kind: K;

    /** Never present: the kind states the parts. */
    form?: never;

    /** What differs from the colors of its form, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;
    /** An impact threshold measured on this beer bottle at this fill, joules. */
    fracture?: K extends "beerBottle" ? number : never;

    /** A beer bottle's model; drawn from the seed when absent. */
    model?: IKindModels[K];

    /** The model's id, unique in a scene; `drinkware` when absent. */
    id?: string;

    /**
     * Finite fraction of the full contents, from zero to one. Absent, the vessel
     * is empty and publishes no fill.
     */
    fill?: number;
  }

  /** A model's read figures, by dimension. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** None: a mug has no read models. */
    mug: never;

    /** None: a cup has no read models. */
    cup: never;

    /** None: a glass has no read models. */
    glass: never;

    /** None: a wine glass has no read models. */
    wineGlass: never;

    /**
     * The longneck beer bottles read: O-I's 30416, 30242 and 30001, and Berlin
     * Packaging's Long Neck SE 330 ml.
     */
    beerBottle: keyof typeof DRINKWARE_MODELS.beerBottle | "specimen";

    /** None: a water bottle has no read models. */
    waterBottle: never;

    /** None: a wine bottle has no read models. */
    wineBottle: never;
  }

  /**
   * The longneck beer bottles read: O-I's 30416 (30415 the same glass), 30242
   * and 30001, and Berlin Packaging's Long Neck SE 330 ml.
   */
  export type Model = IKindModels[Kind];

  /**
   * Each kind's models whole, height, body diameter and
   * mass: O-I's 30416 222.9 x 60.9 mm and 205 g, 30242 222.4 x 60.4 mm and 285
   * g, 30001 209 x 61.3 mm and 210 g (O-I Beer and Cider Bottle Selection 2017,
   * pp. 5-6,
   * https://brewersguild.org.nz/wp-content/uploads/2024/04/2017-O-I-Glass-Guide-Beer-Cider-Bottle-Selection.pdf),
   * and Berlin's 226.5 x 60.4 mm and 220 g
   * (https://berlinpackaging.eu/en-international/products/long-neck-se-330ml-cr-26-flint).
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<
      Record<Exclude<IKindModels[K], "specimen">, Figures>
    >;
  }> = DRINKWARE_MODELS;

  /**
   * Reference measurements for each kind, including specimen empty masses where
   * a kind leaves `mass` to the author. Passing `create` without `mass` still
   * requires it for those kinds.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    mug: { ...DRINKWARE_REFERENCE.mug, mass: 0.31 },
    cup: DRINKWARE_REFERENCE.cup,
    glass: { ...DRINKWARE_REFERENCE.glass, mass: 0.23 },
    wineGlass: { ...DRINKWARE_REFERENCE.wineGlass, mass: 0.19 },
    beerBottle: DRINKWARE_REFERENCE.beerBottle,
    waterBottle: { ...DRINKWARE_REFERENCE.waterBottle, mass: 0.0225 },
    wineBottle: { ...DRINKWARE_REFERENCE.wineBottle, mass: 0.5 },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What of a vessel's sizes a {@link part} reads, which says nothing of a drink. */
  export type PartDimension = Exclude<Dimension, "fullContents" | "fill" | "level">;

  /**
   * Kind, sizes, handle and mass of a vessel. Of the sizes, each kind reads those that its
   * {@link REFERENCE} states, which also gives those its author leaves out.
   */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<PartDimension, "mass">, PartMeasure>>> {
    /** The kind; a mug when absent. */
    readonly kind?: Kind;

    /** The read bottle whose sizes and mass a `beerBottle` takes; O-I's 30416 when absent. */
    readonly model?: Exclude<IKindModels["beerBottle"], "specimen">;

    /** What it is made of; the matter of its kind when absent. */
    readonly matter?: IObjectPart.Matter;

    /**
     * Another handle. Its port `base` comes to the wall at the middle of the body, `+Y`
     * outward toward `+X` and `+X` along the wall, and it has the site `grip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the empty vessel, kilograms. Absent, the default of its kind has its own mass
     * and any other one weighs by its wall.
     */
    readonly kg?: number;
  }

  /**
   * Declare an empty vessel standing on the origin.
   *
   * Every kind has `rest`, `inside`, `mouth`, `edge`, `leftGrip`, `rightGrip`, `body` and `lip`.
   * A handle adds `grip`, a stem `stem` and a bottle `neck`.
   *
   * @param params What differs from the reference vessel of its kind.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDrinkwarePart(params, REFERENCE);
  }
}
