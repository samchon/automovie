import { TABLE_SIZES } from "../../internal/templates/table/TABLE_SIZES";
import { TABLE_REFERENCE } from "../../internal/templates/table/TABLE_REFERENCE";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareTablePart } from "../../internal/templates/table/declareTablePart";

/** Creates tables and counters with named work surfaces and edges. */
export namespace AutoMovieArchetypeTable {
  /** The kinds of table. */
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

  /** Lists the kinds accepted by the factory. */
  export const KINDS: readonly Kind[] = [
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

  /** What a table is by its parts, whether or not it has a name. */
  export interface IForm {
    name: string;
    support: "legs" | "pedestals" | "base";
  }

  /** The parts of each named kind. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = {
    dining: { name: "dining table", support: "legs" },
    desk: { name: "desk", support: "legs" },
    counter: { name: "counter", support: "base" },
    coffee: { name: "coffee table", support: "legs" },
    bar: { name: "bar counter", support: "base" },
    serviceCounter: { name: "service counter", support: "base" },
    workbench: { name: "workbench", support: "legs" },
    pupilDesk: { name: "pupil desk", support: "legs" },
    altar: { name: "altar", support: "pedestals" },
  };

  /** The parts that have a color of their own. */
  export type Colored = "top" | "legs" | "pedestals" | "base";

  /** The authored colors of a table whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    top: "#a9825a",
    legs: "#a9825a",
    pedestals: "#a9825a",
    base: "#d9d5cc",
  };

  /** The read size names each kind selects from in `SIZES`. */
  export interface IKindSizes {
    dining: never;
    desk: never;
    counter: never;
    coffee: never;
    bar: never;
    serviceCounter: "length30" | "length36" | "length50" | "specimen";
    workbench: never;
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
      | "height31"
      | "specimen";
    altar: never;
  }

  /** Listed size names across table kinds. */
  export type Size = IKindSizes[Kind];

  /** Each kind's listed sizes in metres. */
  export const SIZES: Readonly<{
    [K in Kind]?: Readonly<
      Record<Exclude<IKindSizes[K], "specimen">, Readonly<Partial<Record<Dimension, number>>>>
    >;
  }> = TABLE_SIZES;

  /** The affordance ids. */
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

  /** The dimensions, metres unless stated. */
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
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    height: "m",
    length: "m",
    depth: "m",
    top: "m",
    perchDepth: "m",
    leg: "m",
    legInset: "m",
    knee: "m",
    panel: "m",
    pedestalWidth: "m",
    pedestalDepth: "m",
    pedestalInset: "m",
    gripInset: "m",
    gripOffset: "m",
    mass: "kg",
  };

  /** The sizes each kind has until its author states others. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = TABLE_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** What a table part is made to. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    readonly kind?: Kind;
    readonly form?: Readonly<IForm>;
    readonly size?: Size;
    readonly mass?: number;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare a table as a part whose sites and ports carry the names of {@link Affordance}. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTablePart(params);
  }
}
