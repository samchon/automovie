import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { DRINKWARE_BANDS } from "./constants/DRINKWARE_BANDS";
import { DrinkwareRecipe } from "./internal/DrinkwareRecipe";
import { AutoMovieArchetypeRefusal } from "../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/** Creates drinking vessels with named grip, rim and opening affordances. */
export namespace AutoMovieArchetypeDrinkware {
  /**
   * Creates a drinking vessel with its contacts on the generated geometry.
   *
   * The vessel stands at the origin with `+Y` up. Choose `body` for a grip on
   * the body and `lip` for the rim on the `+Z` side. A mug or cup adds a hook
   * on the `+X` handle bar. The hook follows the bar centre when the lower stub
   * rests at the base. A wine glass adds a `stem` grip. A bottle adds `neck`
   * and `mouth`. Grip aperture measures the bar or cylinder diameter. On a
   * hook, length measures the clear loop height.
   *
   * The vessel is empty by default. Fill adds the modeled liquid mass in
   * kilograms and selects the composite material. Empty mugs and cups use
   * ceramic, water bottles use plastic, and the other empty vessels use glass.
   *
   * @param params The kind, optional catalogue record, fill and dimensions.
   * @param seed Seed for omitted catalogue choices and band values. Omit it to
   *   use the first applicable record and each band midpoint.
   * @returns The vessel and its kind-specific affordances.
   * @throws {AutoMovieArchetypeRefusal} For an invalid kind, unavailable
   *   catalogue record or dimension, a value outside its band or fixed
   *   catalogue figure, or a fill other than a ratio from zero to one.
   */
  export function create(
    params: AutoMovieArchetypeDrinkware.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeDrinkware.Affordance,
    AutoMovieArchetypeDrinkware.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeDrinkware.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeDrinkware.Dimension>(
        "drinkware",
        AutoMovieArchetypeDrinkware.UNITS,
        seed,
        params,
      );
    const kind: AutoMovieArchetypeDrinkware.Kind = params.kind;
    const fill: number = params.fill ?? 0;
    if (fill < 0 || fill > 1)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: "drinkware",
        axis: "fill",
        value: fill,
        feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
        reason: `a vessel is from empty to full, not ${fill}`,
        fix: "give a fill from 0 to 1",
      });
    const drawn: Partial<
      Record<AutoMovieArchetypeDrinkware.Dimension, number>
    > = draw.dimensions(DrinkwareRecipe.BANDS[kind], DrinkwareRecipe.BANDS);
    // A beer bottle is one of the longnecks read, whole.
    const model: ICreateDrinkwareModel =
      draw.model<AutoMovieArchetypeDrinkware.Model>(
        "model",
        params.model,
        AutoMovieArchetypeDrinkware.MODELS[kind],
      );
    const d: Partial<Record<AutoMovieArchetypeDrinkware.Dimension, number>> = {
      ...drawn,
      ...model.figures,
    };
    const height: number = d.height!;
    const radius: number = d.diameter! / 2;
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeDrinkware.Affordance,
      AutoMovieArchetypeDrinkware.Dimension
    > = new AutoMovieArchetypeBuilder({
      material:
        fill > 0
          ? "composite"
          : kind === "mug" || kind === "cup"
            ? "ceramic"
            : kind === "waterBottle"
              ? "plastic"
              : "glass",
      acoustic:
        kind === "mug" || kind === "cup"
          ? "stone"
          : kind === "waterBottle"
            ? "plastic"
            : "glass",
      id: params.id,
      name: NAMES[kind],
      draw,
    });
    const bottle: boolean =
      kind === "beerBottle" || kind === "waterBottle" || kind === "wineBottle";
    const color: string = COLORS[kind];

    // Where the body starts and ends: above a wine glass's stem, below a bottle's neck.
    const stem: number = d.stemLength ?? 0;
    const neck: number = bottle ? height * 0.3 : 0;
    const top: number = height - neck;
    builder.rod(
      "body",
      radius,
      AutoMovieEngineVector3.create(0, stem, 0),
      AutoMovieEngineVector3.create(0, top, 0),
      { color },
    );
    builder.affordance({
      id: "body",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, (stem + top) / 2, 0),
        AutoMovieEngineVector3.create(-1, 0, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: 2 * radius,
      length: top - stem,
    });

    if (kind === "mug" || kind === "cup") {
      // The handle: an upright bar the fingers hook, held off the body by two stubs whose inner faces bound the loop.
      const bar: number = d.handleDiameter! / 2;
      const reach: number = radius + d.handleOpening! + bar;
      // Centred on the body's half height, unless the loop and its stubs are taller than half the body allows: then the lower stub rests at the base.
      const low: number = Math.max(height / 2 - d.handleLoop! / 2 - bar, bar);
      const high: number = low + d.handleLoop! + 2 * bar;
      builder.rod(
        "handle",
        bar,
        AutoMovieEngineVector3.create(reach, low, 0),
        AutoMovieEngineVector3.create(reach, high, 0),
        { color, round: true },
      );
      builder.rod(
        "handle-low",
        bar,
        AutoMovieEngineVector3.create(radius, low, 0),
        AutoMovieEngineVector3.create(reach, low, 0),
        { color },
      );
      builder.rod(
        "handle-high",
        bar,
        AutoMovieEngineVector3.create(radius, high, 0),
        AutoMovieEngineVector3.create(reach, high, 0),
        { color },
      );
      builder.affordance({
        id: "handle",
        kind: "handle",
        symmetry: "none",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(reach, (low + high) / 2, 0),
          AutoMovieEngineVector3.create(1, 0, 0),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        grip: "hook",
        aperture: 2 * bar,
        length: d.handleLoop!,
      });
    }

    if (kind === "wineGlass") {
      const thin: number = d.stemDiameter! / 2;
      builder.rod(
        "foot",
        d.baseDiameter! / 2,
        AutoMovieEngineVector3.create(0, 0, 0),
        AutoMovieEngineVector3.create(0, 0.004, 0),
        { color },
      );
      builder.rod(
        "stem",
        thin,
        AutoMovieEngineVector3.create(0, 0.004, 0),
        AutoMovieEngineVector3.create(0, stem, 0),
        { color },
      );
      builder.affordance({
        id: "stem",
        kind: "handle",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, (0.004 + stem) / 2, 0),
          AutoMovieEngineVector3.create(-1, 0, 0),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        grip: "precision",
        aperture: 2 * thin,
        length: stem - 0.004,
      });
    }

    // The rim the mouth meets: of the body, or of a bottle's neck.
    const rim: number = bottle ? d.neckDiameter! / 2 : radius;
    if (bottle) {
      builder.rod(
        "neck",
        rim,
        AutoMovieEngineVector3.create(0, top, 0),
        AutoMovieEngineVector3.create(0, height, 0),
        { color },
      );
      builder.affordance({
        id: "neck",
        kind: "handle",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, top + neck / 2, 0),
          AutoMovieEngineVector3.create(-1, 0, 0),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        grip: "power",
        aperture: 2 * rim,
        length: neck,
      });
      builder.affordance({
        id: "mouth",
        kind: "socket",
        direction: "along",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(0, height, 0),
        ),
        extent: null,
      });
    }
    builder.affordance({
      id: "lip",
      kind: "ledge",
      direction: "along",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, height, rim),
      ),
      extent: null,
    });
    // A beer bottle breaks at the energies a drop tower measured on half-litre beer bottles: its body leaves as shards and its neck stays in the hand.
    const breaking: number | undefined =
      kind === "beerBottle"
        ? AutoMovieArchetypeDrinkware.BREAKING[fill]
        : undefined;
    if (breaking !== undefined)
      builder.fracture([
        { id: "shards", parts: ["body"], affordances: ["body"] },
      ]);
    return builder.build(
      d.mass! + fill * CAPACITY[kind],
      breaking === undefined ? undefined : { outcome: { fracture: breaking } },
    );
  }

  /**
   * A beer bottle's breaking energy, joules, by its fill: "Full bottles broke
   * at 30J impact energy, empty bottles at 40J", standard half-litre beer
   * bottles in a drop tower (Bolliger et al., Are full or empty beer bottles
   * sturdier and does their fracture-threshold suffice to break the human
   * skull?, J. Forensic Leg. Med. 16(3):138-142, 2009, abstract,
   * https://britglass.org.uk/knowledge-base/digital-library-and-information-services/are-full-or-empty-beer-bottles-sturdier-and).
   * These two fill endpoints publish fracture thresholds in the model.
   */
  export const BREAKING: Readonly<Record<number, number>> = { 0: 40, 1: 30 };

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
  export const KINDS: readonly AutoMovieArchetypeDrinkware.Kind[] = [
    "mug",
    "cup",
    "glass",
    "wineGlass",
    "beerBottle",
    "waterBottle",
    "wineBottle",
  ];

  /**
   * The affordance ids:
   *
   * - `body`: a power grip round the body, taken from the `-X` side; every kind.
   * - `handle`: the centre of a mug's or a cup's hook bar.
   * - `stem`: a wine glass's stem, pinched.
   * - `neck`: a bottle's neck.
   * - `mouth`: a bottle's opening, a socket facing up.
   * - `lip`: the rim on the `+Z` side, an edge the mouth meets; every kind.
   */
  export type Affordance =
    | "body"
    | "handle"
    | "stem"
    | "neck"
    | "mouth"
    | "lip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the rim above the base.
   * - `diameter`: the body's outer diameter.
   * - `handleDiameter`: the thickness of a mug's or a cup's handle bar.
   * - `handleOpening`: the gap between the body and the handle bar, which the
   *   fingers pass through.
   * - `handleLoop`: the loop's inside height between its stubs, which the fingers
   *   pass through side by side.
   * - `stemLength`: the top of a wine glass's stem above its base.
   * - `stemDiameter`: a wine glass's stem.
   * - `baseDiameter`: a wine glass's foot.
   * - `neckDiameter`: a bottle's neck at its finish.
   * - `mass`: the empty vessel, kilograms.
   */
  export type Dimension =
    | "height"
    | "diameter"
    | "handleDiameter"
    | "handleOpening"
    | "handleLoop"
    | "stemLength"
    | "stemDiameter"
    | "baseDiameter"
    | "neckDiameter"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeDrinkware.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    height: "m",
    diameter: "m",
    handleDiameter: "m",
    handleOpening: "m",
    handleLoop: "m",
    stemLength: "m",
    stemDiameter: "m",
    baseDiameter: "m",
    neckDiameter: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, the fill, and any free dimension fixed to a value
   * inside its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Which vessel. */
    kind: K;

    /** A beer bottle's model; drawn from the seed when absent. */
    model?: IKindModels[K];

    /** The model's id, unique in a scene; `drinkware` when absent. */
    id?: string;

    /**
     * Finite fraction of capacity from zero to one, empty by default. Adds one
     * kilogram per litre of modeled contents.
     */
    fill?: number;
  }

  /**
   * A mug's and a cup's handle bands: the loop admitting the women's to the
   * men's two fingers, and the industrial-handle analogue bar, as
   * `DRINKWARE_BANDS` holds them.
   */
  export const LOOP: Readonly<
    Record<
      "handleDiameter" | "handleOpening" | "handleLoop",
      IAutoMovieArchetypeBand
    >
  > = {
    handleDiameter: DRINKWARE_BANDS.cup.handleDiameter!,
    handleOpening: DRINKWARE_BANDS.cup.handleOpening!,
    handleLoop: DRINKWARE_BANDS.cup.handleLoop!,
  };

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
    beerBottle: "oi30416" | "oi30242" | "oi30001" | "berlinSE330";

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
   * Each kind's models whole, the default first, height, body diameter and
   * mass: O-I's 30416 222.9 x 60.9 mm and 205 g, 30242 222.4 x 60.4 mm and 285
   * g, 30001 209 x 61.3 mm and 210 g (O-I Beer and Cider Bottle Selection 2017,
   * pp. 5-6,
   * https://brewersguild.org.nz/wp-content/uploads/2024/04/2017-O-I-Glass-Guide-Beer-Cider-Bottle-Selection.pdf),
   * and Berlin's 226.5 x 60.4 mm and 220 g
   * (https://berlinpackaging.eu/en-international/products/long-neck-se-330ml-cr-26-flint).
   */
  export const MODELS: Readonly<{
    [DrinkwareRecipe.K in AutoMovieArchetypeDrinkware.Kind]?: Readonly<
      Record<
        AutoMovieArchetypeDrinkware.IKindModels[DrinkwareRecipe.K],
        AutoMovieArchetypeDrinkware.Figures
      >
    >;
  }> = {
    beerBottle: {
      oi30416: { height: 0.2229, diameter: 0.0609, mass: 0.205 },
      oi30242: { height: 0.2224, diameter: 0.0604, mass: 0.285 },
      oi30001: { height: 0.209, diameter: 0.0613, mass: 0.21 },
      berlinSE330: { height: 0.2265, diameter: 0.0604, mass: 0.22 },
    },
  };

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = DrinkwareRecipe.BANDS;
}

/*
 * The readable name of each kind.
 */
const NAMES: Readonly<Record<AutoMovieArchetypeDrinkware.Kind, string>> = {
  mug: "mug",
  cup: "cup",
  glass: "drinking glass",
  wineGlass: "wine glass",
  beerBottle: "beer bottle",
  waterBottle: "water bottle",
  wineBottle: "wine bottle",
};

/*
 * The flat colour each kind is drawn in, picture only: a glazed mug, clear
 * glass, brown glass for beer, a clear pale blue for water and dark green glass
 * for wine, so the bottles are told apart on a still.
 */
const COLORS: Readonly<Record<AutoMovieArchetypeDrinkware.Kind, string>> = {
  mug: "#e8e4da",
  cup: "#f4f2ec",
  glass: "#a9c8d8",
  wineGlass: "#a9c8d8",
  beerBottle: "#6b3f1d",
  waterBottle: "#cdeaf8",
  wineBottle: "#1f4d2b",
};

/*
 * What each kind holds when full, litres: the capacity its sources state.
 */
const CAPACITY: Readonly<Record<AutoMovieArchetypeDrinkware.Kind, number>> = {
  mug: 0.24,
  cup: 0.18,
  glass: 0.473,
  wineGlass: 0.215,
  beerBottle: 0.33,
  waterBottle: 0.5,
  wineBottle: 0.75,
};

interface ICreateDrinkwareModel {
  name: AutoMovieArchetypeDrinkware.Model | undefined;
  figures: AutoMovieArchetypeDrinkware.Figures;
}
