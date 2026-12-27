import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { declareTablePart } from "../../internal/part-templates/furniture/declareTablePart";
import { TABLE_COLORS } from "../../internal/table-geometry/TABLE_COLORS";
import { TABLE_FORMS } from "../../internal/table-geometry/TABLE_FORMS";
import { TABLE_REFERENCE } from "../../internal/table-geometry/TABLE_REFERENCE";
import { TABLE_SIZES } from "../../internal/table-geometry/TABLE_SIZES";
import { TABLE_UNITS } from "../../internal/table-geometry/TABLE_UNITS";
import { createTableArchetype } from "../../internal/table-geometry/createTableArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Creates tables and counters with named work surfaces and edges. */
export namespace AutoMovieArchetypeTable {
  /**
   * Creates a table or counter with its physical top and contact frames.
   * Use `detail: "high"` to round the corners of the work surface.
   *
   * The top sits above the floor origin, with length along `+X` and front
   * toward `+Z`. Use `top` for surface contact and `stack` to support a placed
   * prop on the same area. The named edges give their respective ledges. The
   * base of a counter or a bar stands back from the front by its `knee`.
   *
   * @example
   *   const counter = AutoMovieArchetypeTable.create({
   *     location, kind: "serviceCounter", mass: 62,
   *     size: "length36",
   *   });
   *   const publication = compiler.model.compile(counter);
   *
   * @example
   *   // A dining table on two pedestals has no name here, so its parts are stated.
   *   const refectory = AutoMovieArchetypeTable.create({
   *     location,
   *     form: { name: "refectory table", support: "pedestals" },
   *     ...AutoMovieArchetypeTable.REFERENCE.altar,
   *     height: 0.75,
   *     length: 2.4,
   *     mass: 80,
   *   });
   *
   * @param params The kind or the parts, what the author measures and any other
   *   size.
   * @param seed Finite numeric seed for an omitted `size`. Without it a service
   *   counter and a pupil desk state theirs.
   * @returns The table declaration with its named sites.
   */
  export function create(
    params: AutoMovieArchetypeTable.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTable.Affordance,
    AutoMovieArchetypeTable.Dimension
  > {
    return createTableArchetype(params, seed);
  }

  /**
   * The kinds of table, each selecting its support geometry and dimension
   * choices:
   *
   * - `dining`: a dining table.
   * - `desk`: a desk.
   * - `counter`: a kitchen counter whose top reaches past its base at the front.
   * - `coffee`: a low coffee table.
   * - `bar`: a bar counter, its base set back for the knees of who sits at it.
   * - `serviceCounter`: a service counter, in Delfield's 30, 36 or 50 in lengths.
   * - `workbench`: a workbench.
   * - `pupilDesk`: a pupil's desk, in Smith System's 19 to 31 in heights.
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
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    dining: true,
    desk: true,
    counter: true,
    coffee: true,
    bar: true,
    serviceCounter: true,
    workbench: true,
    pupilDesk: true,
    altar: true,
  });

  /** What a table is by its parts, whether or not it has a name. */
  export interface IForm {
    /** What it is called, which is the model's name. */
    name: string;

    /**
     * What carries the top: four `legs` near its corners, two hollow `pedestals`
     * near its ends, or one hollow `base` under all of it but the `knee` room at
     * its front. The sizes, limits and lifting grips follow from it.
     */
    support: "legs" | "pedestals" | "base";
  }

  /** The parts of each named kind, to state another table from. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = TABLE_FORMS;

  /** The parts that have a color of their own; a table has the one of its support. */
  export type Colored = "top" | "legs" | "pedestals" | "base";

  /** The authored colors of a table whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TABLE_COLORS;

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

    /** Delfield's 30, 36 and 50 in service counter lengths, or the author's. */
    serviceCounter: keyof typeof TABLE_SIZES.serviceCounter | "specimen";

    /** None: a workbench has no read sizes. */
    workbench: never;

    /** Smith System's desk heights, 19 to 31 in in 1 in steps, or the author's. */
    pupilDesk: keyof typeof TABLE_SIZES.pupilDesk | "specimen";

    /** None: an altar has no read sizes. */
    altar: never;
  }

  /**
   * The sizes a sheet lists in steps: a service counter's lengths (`length30`,
   * `length36`, `length50`, Delfield's 30, 36 and 50 in) and a pupil desk's
   * heights (`height19` to `height31`, Smith System's 19 to 31 in in 1 in
   * steps). A `specimen` states that size itself.
   */
  export type Size = IKindSizes[Kind];

  /**
   * Each kind's listed sizes, each with the dimension it
   * fixes, metres; a kind not listed has none.
   */
  export const SIZES: Readonly<{
    [K in Kind]?: Readonly<
      Record<
        Exclude<IKindSizes[K], "specimen">,
        Readonly<Partial<Record<Dimension, number>>>
      >
    >;
  }> = TABLE_SIZES;

  /**
   * The affordance ids:
   *
   * - `top`: the top as a face a person writes, leans or places a hand on.
   * - `stack`: the same top as a face an object is set down on.
   * - `face`, `back`, `left`, `right`: the top's edges on `+Z`, `-Z`, `+X` and
   *   `-X`, each facing out.
   * - `perchEdge`: the front edge as a seat to perch on, facing `+Z`.
   * - `frontLeftGrip`, `frontRightGrip`, `rearLeftGrip`, `rearRightGrip`: hook
   *   grips under the corners of the top to carry the table between people, left
   *   `+X`, front `+Z`. A table on legs (dining, desk, coffee, workbench, pupil
   *   desk) is taken by the side edges, and an altar by the front and rear
   *   edges, which reach out past its pedestals. A counter, a service counter
   *   and a bar have none: they stay where they are fitted, and the base closes
   *   the back and the sides from the top to the floor. A person works at their
   *   `face` edge and never carries them.
   */
  export type Affordance =
    | "perchEdge"
    | "frontLeftGrip"
    | "frontRightGrip"
    | "rearLeftGrip"
    | "rearRightGrip"
    | "top"
    | "stack"
    | "face"
    | "back"
    | "left"
    | "right";

  /**
   * The dimensions, metres unless stated:
   *
   * - `height`: the top's upper face above the floor.
   * - `length`: the top along `+X`.
   * - `depth`: the top along `+Z`.
   * - `top`: the top's thickness, which a lifting hand wraps.
   * - `perchDepth`: the strip of the front edge a person perches on.
   * - `leg`, `legInset`: a leg's diameter, and its axis in from the edges.
   * - `knee`: how far a counter's or a bar's top reaches past its base.
   * - `panel`: the boards of a hollow base or pedestal.
   * - `pedestalWidth`, `pedestalDepth`, `pedestalInset`: an altar's pedestals,
   *   and their distance from the ends of the top.
   * - `gripInset`: a lifting hand in from the edge it takes.
   * - `gripOffset`: the middle of a lifting hand past the leg, or in from an
   *   altar's end.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "height"
    | "length"
    | "depth"
    | "top"
    | "perchDepth"
    | "leg"
    | "legInset"
    | "knee"
    | "panel"
    | "pedestalWidth"
    | "pedestalDepth"
    | "pedestalInset"
    | "gripInset"
    | "gripOffset"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TABLE_UNITS;

  /**
   * The parameters: the kind or the parts, what the author measures and any other
   * size. A size of a part that the table does not have is reported.
   */
  export type IParams =
    | {
        [K in Kind]: IKindParams<K>;
      }[Kind]
    | IFormedParams;

  /**
   * A table by its own parts. It has no reference sizes, so each size its parts
   * need is stated, or taken from {@link REFERENCE} by its author.
   */
  export interface IFormedParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** The parts it has. */
    form: Readonly<IForm>;

    /** Never present: the parts are stated instead. */
    kind?: never;

    /** Never present: only a named kind has listed sizes. */
    size?: never;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Scene ID, defaulting to `table`. */
    id?: string;
  }

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends AutoMovieArchetypeDetail.IOptions, Partial<
    Record<Dimension, number>
  > {
    readonly location?: IAutoMovieCompilerLocation;
    /** Table or counter kind. */
    kind: K;

    /** Never present: the kind states the parts. */
    form?: never;

    /**
     * A service counter's nominal length or a pupil desk's height, or `specimen`
     * for one the author states.
     */
    size?: IKindSizes[K];

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Scene ID, defaulting to `table`. */
    id?: string;
  }

  /**
   * The sizes each kind has until its author states others. The author states
   * the mass except for the pupil desk, the length of a desk, counter or bar
   * and the coffee table's height.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    dining: { ...TABLE_REFERENCE.dining, mass: 34 },
    desk: { ...TABLE_REFERENCE.desk, length: 1.2, mass: 30 },
    counter: { ...TABLE_REFERENCE.counter, length: 1.8, mass: 65 },
    coffee: { ...TABLE_REFERENCE.coffee, height: 0.45, mass: 18 },
    bar: { ...TABLE_REFERENCE.bar, length: 1.8, mass: 79 },
    serviceCounter: { ...TABLE_REFERENCE.serviceCounter, mass: 90 },
    workbench: { ...TABLE_REFERENCE.workbench, mass: 50 },
    pupilDesk: TABLE_REFERENCE.pupilDesk,
    altar: { ...TABLE_REFERENCE.altar, mass: 145 },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /**
   * What a table part is made to: its kind or its own parts, and any size over those of
   * {@link REFERENCE}. A size that a listed one of {@link SIZES} fixes is stated over it too.
   */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Table or counter kind. Default `dining`. */
    readonly kind?: Kind;

    /**
     * The parts of a table without a name, in place of `kind`. Its open sizes are those of a
     * dining table on legs, of an altar on pedestals and of a counter on a base.
     */
    readonly form?: Readonly<IForm>;

    /**
     * A service counter's nominal length or a pupil desk's height. Absent, it is the middle one
     * of its list.
     */
    readonly size?: Exclude<Size, "specimen">;

    /** Mass of the whole table, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a table as a part whose sites and ports carry the names of {@link Affordance}. Its
   * `base` port is on the floor under the middle of the top.
   *
   * @example
   *   const desk = AutoMovieArchetypeTable.part({ kind: "desk", length: 1.4 });
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTablePart(params);
  }
}
