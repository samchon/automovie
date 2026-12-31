import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareTablePart } from "../../internal/templates/table/declareTablePart";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const TOP = { top: 0.04, perchDepth: 0.15 } as const;
const LEGS = { ...TOP, leg: 0.05, legInset: 0.05, gripInset: 0.03, gripOffset: 0.1 } as const;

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
  }> = {
    serviceCounter: {
      length30: { length: 30 * INCH },
      length36: { length: 36 * INCH },
      length50: { length: 50 * INCH },
    },
    pupilDesk: {
      height19: { height: 19 * INCH },
      height20: { height: 20 * INCH },
      height21: { height: 21 * INCH },
      height22: { height: 22 * INCH },
      height23: { height: 23 * INCH },
      height24: { height: 24 * INCH },
      height25: { height: 25 * INCH },
      height26: { height: 26 * INCH },
      height27: { height: 27 * INCH },
      height28: { height: 28 * INCH },
      height29: { height: 29 * INCH },
      height30: { height: 30 * INCH },
      height31: { height: 31 * INCH },
    },
  };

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
  > = {
    dining: { ...LEGS, height: 29 * INCH, length: 1.2, depth: 0.8, mass: 34 },
    desk: { ...LEGS, height: 0.74, depth: 0.8, length: 1.2, mass: 30 },
    counter: { ...TOP, height: 0.914, depth: 0.635, knee: 0.05, panel: 0.018, length: 1.8, mass: 65 },
    coffee: { ...LEGS, length: 1.05, depth: 0.5, height: 0.45, mass: 18 },
    bar: { ...TOP, height: 1.067, depth: 0.94, knee: 0.305, panel: 0.018, length: 1.8, mass: 79 },
    serviceCounter: { ...TOP, height: 36 * INCH, depth: 30 * INCH, knee: 0.05, panel: 0.018, mass: 90 },
    workbench: { ...LEGS, height: 0.92, length: 1.2, depth: 0.635, mass: 50 },
    pupilDesk: {
      ...LEGS,
      top: (5 / 8) * INCH,
      length: 24 * INCH,
      depth: 18 * INCH,
      mass: 33 * AutoMovieArchetypeUnits.POUND,
    },
    altar: {
      ...TOP,
      height: 40 * INCH,
      length: 72 * INCH,
      depth: 30 * INCH,
      pedestalWidth: 0.36,
      pedestalDepth: 0.53,
      pedestalInset: 0.05,
      panel: 0.025,
      gripInset: 0.03,
      gripOffset: 0.1,
      mass: 145,
    },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** What a table part is made to. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    readonly kind?: Kind;
    readonly form?: Readonly<IForm>;
    readonly size?: Exclude<Size, "specimen">;
    readonly mass?: number;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare a table as a part whose sites and ports carry the names of {@link Affordance}. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTablePart(params);
  }
}
