import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { TableRecipe } from "./internal/TableRecipe";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";

/** Creates tables and counters with named work surfaces and edges. */
export namespace AutoMovieArchetypeTable {
  /**
   * Creates a table or counter with its physical top and contact frames.
   *
   * The top sits above the floor origin, with length along `+X` and front
   * toward `+Z`. Use `top` for surface contact and `stack` to support a placed
   * prop on the same area. The named edges give their respective ledges. A bar
   * counter sets its base back by 0.305 m under the front.
   *
   * @example
   *   const counter = AutoMovieArchetypeTable.create({
   *     kind: "serviceCounter",
   *     size: "length36",
   *   });
   *   const stack = counter.affordance("stack");
   *
   * @param params The kind, optional catalogue size and fixed band dimensions.
   * @param seed Finite numeric seed for omitted band and catalogue choices.
   *   Omit it for the first applicable record and each band's midpoint.
   * @returns The generated top, supports and affordances.
   * @throws {AutoMovieArchetypeRefusal} For an unsupported size or fixed
   *   dimension. Select catalogue-owned height or length via `size`.
   */
  export function create(
    params: AutoMovieArchetypeTable.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeTable.Affordance,
    AutoMovieArchetypeTable.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeTable.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeTable.Dimension>(
        "table",
        AutoMovieArchetypeTable.UNITS,
        seed,
        params,
      );
    const kind: AutoMovieArchetypeTable.Kind = params.kind;
    const d: Partial<Record<AutoMovieArchetypeTable.Dimension, number>> =
      draw.dimensions(TableRecipe.BANDS[kind], TableRecipe.BANDS);
    // A service counter's length and a pupil desk's height are one of the sizes their sheets list, never a value between two.
    const size: ICreateTableSize = draw.model(
      "size",
      params.size,
      AutoMovieArchetypeTable.SIZES[kind],
    );
    const sized: Partial<Record<AutoMovieArchetypeTable.Dimension, number>> = {
      ...d,
      ...size.figures,
    };
    const height: number = sized.height!;
    const length: number = sized.length!;
    const depth: number = sized.depth!;
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeTable.Affordance,
      AutoMovieArchetypeTable.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "wood",
      id: params.id,
      name: NAMES[kind],
      draw,
    });
    const slab: number =
      kind === "pupilDesk" ? AutoMovieArchetypeTable.PUPIL_TOP : 0.04;
    builder.box(
      "top",
      AutoMovieEngineVector3.create(length, slab, depth),
      AutoMovieEngineVector3.create(0, height - slab / 2, 0),
      { color: "#a9825a" },
    );
    if (kind === "altar") {
      // Two pedestals under the top's ends, each standing the legs' inset in from its end.
      const wide: number =
        length * AutoMovieArchetypeTable.ALTAR_PEDESTAL.width;
      const deep: number = depth * AutoMovieArchetypeTable.ALTAR_PEDESTAL.depth;
      for (const [name, sx] of [
        ["pedestal-left", 1],
        ["pedestal-right", -1],
      ] as const)
        builder.box(
          name,
          AutoMovieEngineVector3.create(wide, height - slab, deep),
          AutoMovieEngineVector3.create(
            sx * (length / 2 - AutoMovieArchetypeTable.LEG_INSET - wide / 2),
            (height - slab) / 2,
            0,
          ),
          { color: "#a9825a" },
        );
    } else if (
      kind === "counter" ||
      kind === "bar" ||
      kind === "serviceCounter"
    ) {
      const overhang: number =
        kind === "bar" ? KNEE : AutoMovieArchetypeTable.COUNTER_OVERHANG;
      builder.box(
        "base",
        AutoMovieEngineVector3.create(length, height - slab, depth - overhang),
        AutoMovieEngineVector3.create(0, (height - slab) / 2, -overhang / 2),
        { color: "#d9d5cc", density: 0.3 },
      );
    } else
      for (const [name, sx, sz] of [
        ["leg-front-left", 1, 1],
        ["leg-front-right", -1, 1],
        ["leg-back-left", 1, -1],
        ["leg-back-right", -1, -1],
      ] as const)
        builder.rod(
          name,
          AutoMovieArchetypeTable.LEG_RADIUS,
          AutoMovieEngineVector3.create(
            sx * (length / 2 - AutoMovieArchetypeTable.LEG_INSET),
            0,
            sz * (depth / 2 - AutoMovieArchetypeTable.LEG_INSET),
          ),
          AutoMovieEngineVector3.create(
            sx * (length / 2 - AutoMovieArchetypeTable.LEG_INSET),
            height - slab,
            sz * (depth / 2 - AutoMovieArchetypeTable.LEG_INSET),
          ),
          { color: "#a9825a" },
        );

    builder.affordance({
      id: "top",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, height, 0),
      ),
      extent: null,
      width: length,
      depth,
    });
    builder.affordance({
      id: "stack",
      kind: "stack-top",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, height, 0),
      ),
      extent: [
        AutoMovieEngineVector3.create(-length / 2, 0, -depth / 2),
        AutoMovieEngineVector3.create(length / 2, 0, -depth / 2),
        AutoMovieEngineVector3.create(length / 2, 0, depth / 2),
        AutoMovieEngineVector3.create(-length / 2, 0, depth / 2),
      ],
    });

    // Each edge of the top: the edge along the affordance's +X, +Z out from the table.
    for (const [id, x, z, span] of [
      ["front", 0, 1, length],
      ["back", 0, -1, length],
      ["left", 1, 0, depth],
      ["right", -1, 0, depth],
    ] as const)
      builder.affordance({
        id,
        kind: "ledge",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(
            (x * length) / 2,
            height,
            (z * depth) / 2,
          ),
          AutoMovieEngineVector3.create(0, 1, 0),
          AutoMovieEngineVector3.create(z, 0, -x),
        ),
        extent: null,
        length: span,
      });
    return builder.build(d.mass!);
  }

  /**
   * The kinds of table, each selecting its support geometry and dimension
   * choices:
   *
   * - `dining`: a dining table.
   * - `desk`: a desk.
   * - `counter`: a counter whose top reaches past its base at the front.
   * - `coffee`: a low coffee table.
   * - `bar`: a bar counter, its base set back 0.305 m under the front.
   * - `serviceCounter`: a service counter in Delfield's 30, 36 or 50 in lengths.
   * - `workbench`: a workbench.
   * - `pupilDesk`: a pupil's desk in Smith System's 19 to 31 in heights.
   * - `altar`: an altar top on two pedestals.
   */
  export type Kind =
    | "dining"
    | "desk"
    | "counter"
    | "coffee"
    | "bar"
    | "serviceCounter"
    | "workbench"
    | "pupilDesk"
    | "altar";

  /** Lists the kinds accepted by the factory at runtime. */
  export const KINDS: readonly AutoMovieArchetypeTable.Kind[] = [
    "dining",
    "desk",
    "counter",
    "coffee",
    "bar",
    "serviceCounter",
    "workbench",
    "pupilDesk",
    "altar",
  ];

  /**
   * The read size names each kind selects from in `SIZES`, `never` for a kind
   * without read sizes.
   */
  export interface IKindSizes {
    /** None: a dining table has no read sizes. */
    dining: never;

    /** None: a desk has no read sizes. */
    desk: never;

    /** None: a counter has no read sizes. */
    counter: never;

    /** None: a coffee table has no read sizes. */
    coffee: never;

    /** None: a bar table has no read sizes. */
    bar: never;

    /** Delfield's 30, 36 and 50 in service counter lengths. */
    serviceCounter: "length30" | "length36" | "length50";

    /** None: a workbench has no read sizes. */
    workbench: never;

    /** Smith System's pupil desk heights, 19 to 31 in in 1 in steps. */
    pupilDesk:
      | "height19"
      | "height20"
      | "height21"
      | "height22"
      | "height23"
      | "height24"
      | "height25"
      | "height26"
      | "height27"
      | "height28"
      | "height29"
      | "height30"
      | "height31";

    /** None: an altar has no read sizes. */
    altar: never;
  }

  /**
   * The sizes a sheet lists in steps: a service counter's lengths (`length30`,
   * `length36`, `length50`, Delfield's 30, 36 and 50 in) and a pupil desk's
   * heights (`height19` to `height31`, Smith System's 19 to 31 in in 1 in
   * steps).
   */
  export type Size = IKindSizes[Kind];

  /**
   * Each kind's listed sizes, the default first, each with the dimension it
   * fixes, metres; a kind not listed has none.
   */
  export const SIZES: Readonly<{
    [TableRecipe.K in AutoMovieArchetypeTable.Kind]?: Readonly<
      Record<
        AutoMovieArchetypeTable.IKindSizes[TableRecipe.K],
        Readonly<Partial<Record<AutoMovieArchetypeTable.Dimension, number>>>
      >
    >;
  }> = {
    serviceCounter: {
      length30: { length: 30 * AutoMovieArchetypeUnits.INCH },
      length36: { length: 36 * AutoMovieArchetypeUnits.INCH },
      length50: { length: 50 * AutoMovieArchetypeUnits.INCH },
    },
    pupilDesk: {
      height19: { height: 19 * AutoMovieArchetypeUnits.INCH },
      height20: { height: 20 * AutoMovieArchetypeUnits.INCH },
      height21: { height: 21 * AutoMovieArchetypeUnits.INCH },
      height22: { height: 22 * AutoMovieArchetypeUnits.INCH },
      height23: { height: 23 * AutoMovieArchetypeUnits.INCH },
      height24: { height: 24 * AutoMovieArchetypeUnits.INCH },
      height25: { height: 25 * AutoMovieArchetypeUnits.INCH },
      height26: { height: 26 * AutoMovieArchetypeUnits.INCH },
      height27: { height: 27 * AutoMovieArchetypeUnits.INCH },
      height28: { height: 28 * AutoMovieArchetypeUnits.INCH },
      height29: { height: 29 * AutoMovieArchetypeUnits.INCH },
      height30: { height: 30 * AutoMovieArchetypeUnits.INCH },
      height31: { height: 31 * AutoMovieArchetypeUnits.INCH },
    },
  };

  /**
   * How far in from the top's edges the legs' centres stand, metres: a
   * construction estimate no act reads.
   */
  export const LEG_INSET: number = 0.05;

  /** A leg's radius, metres: a construction estimate no act reads. */
  export const LEG_RADIUS: number = 0.025;

  /**
   * How far a counter's and a service counter's top reaches past its base at
   * the front, metres: a construction estimate no act reads.
   */
  export const COUNTER_OVERHANG: number = 0.05;

  /** A pupil desk's top thickness, metres: its sheet's 5/8 in. */
  export const PUPIL_TOP: number = (5 / 8) * AutoMovieArchetypeUnits.INCH;

  /**
   * An altar's two pedestals as shares of its top's length and depth:
   * construction estimates no act reads, since the catalog draws but does not
   * size them.
   */
  export const ALTAR_PEDESTAL: Readonly<AutoMovieArchetypeTable.IAltarPedestal> =
    {
      width: 0.2,
      depth: 0.7,
    };

  /**
   * The affordance ids:
   *
   * - `top`: the top as a face a person writes, leans or places a hand on.
   * - `stack`: the same top as a face an object is set down on.
   * - `front`, `back`, `left`, `right`: the top's edges on `+Z`, `-Z`, `+X` and
   *   `-X`, each facing out.
   */
  export type Affordance =
    | "top"
    | "stack"
    | "front"
    | "back"
    | "left"
    | "right";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the top above the floor.
   * - `length`: the top along `+X`.
   * - `depth`: the top along `+Z`.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "length" | "depth" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeTable.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    height: "m",
    length: "m",
    depth: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Table or counter kind. */
    kind: K;

    /**
     * A service counter's nominal length or a pupil desk's height. Unseeded
     * defaults are 30 inches and 19 inches respectively.
     */
    size?: IKindSizes[K];

    /** Scene ID, defaulting to `table`. */
    id?: string;
  }

  /**
   * The band of each free dimension, by kind: every dimension's, except a
   * service counter's length and a pupil desk's height, which are picked from
   * `SIZES`.
   */
  export const BANDS: Readonly<
    Record<
      Exclude<Kind, "serviceCounter" | "pupilDesk">,
      Readonly<Record<Dimension, IAutoMovieArchetypeBand>>
    > & {
      serviceCounter: Readonly<
        Record<Exclude<Dimension, "length">, IAutoMovieArchetypeBand>
      >;
      pupilDesk: Readonly<
        Record<Exclude<Dimension, "height">, IAutoMovieArchetypeBand>
      >;
    }
  > = TableRecipe.BANDS;

  /**
   * An altar pedestal's size as shares of the top, the shape of
   * `ALTAR_PEDESTAL`.
   */
  export interface IAltarPedestal {
    /** Each pedestal's width as a share of the top's length. */
    width: number;

    /** Each pedestal's depth as a share of the top's depth. */
    depth: number;
  }
}

/*
 * The readable name of each kind.
 */
const NAMES: Readonly<Record<AutoMovieArchetypeTable.Kind, string>> = {
  dining: "dining table",
  desk: "desk",
  counter: "counter",
  coffee: "coffee table",
  bar: "bar counter",
  serviceCounter: "service counter",
  workbench: "workbench",
  pupilDesk: "pupil desk",
  altar: "altar",
};

/*
 * A bar counter's knee space under its top's front, metres: NKBA Guideline 9's
 * 12 in (305 mm) for a 42 in counter.
 */
const KNEE: number = 0.305;

interface ICreateTableSize {
  figures: Readonly<Partial<Record<AutoMovieArchetypeTable.Dimension, number>>>;
}
