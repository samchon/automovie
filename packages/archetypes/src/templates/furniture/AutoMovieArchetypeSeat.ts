import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareSeatedPart } from "../../internal/templates/seat/declareSeatedPart";

const PLAIN = {
  pan: "square",
  base: "legs",
  back: "none",
  arms: "none",
  footrest: false,
  upholstered: false,
  shared: false,
} as const;
const LEGGED = { slab: 0.04, leg: 0.04 } as const;
const LIFTED = { gripInset: 0.03, gripOffset: 0.1 } as const;
const SOFT = { panel: 0.03, arm: 0.05, cornerGap: 0.005 } as const;
const BENCH = { ...LEGGED, ...LIFTED, seatHeight: 0.4575, seatDepth: 0.56, seatWidth: 0.61 } as const;

/** Creates chairs, stools and shared seats with named body contacts. */
export namespace AutoMovieArchetypeSeat {
  /** The kinds of seat. */
  export type Kind =
    | "dining"
    | "office"
    | "armchair"
    | "stool"
    | "barStool"
    | "bench"
    | "backlessBench"
    | "sofa";

  /** Lists the kinds accepted. */
  export const KINDS: readonly Kind[] = [
    "dining",
    "office",
    "armchair",
    "stool",
    "barStool",
    "bench",
    "backlessBench",
    "sofa",
  ];

  interface IParts {
    name: string;
    pan: "square" | "round";
    back: "none" | "fixed" | "reclining";
    arms: "none" | "posts" | "panels";
    upholstered: boolean;
    shared: boolean;
  }

  /** A seat on four legs. */
  export interface IPartsOnLegs extends IParts {
    base: "legs";
    footrest: boolean;
  }

  /** A seat that swivels on a column under the middle of its pan. */
  export interface IPartsOnColumn extends IParts {
    base: "column";
    spokes: number;
    footrest: false;
  }

  /** A seat on a box under its whole pan. */
  export interface IPartsOnPlinth extends IParts {
    base: "plinth";
    footrest: false;
  }

  /** The parts a seat has. */
  export type IForm = IPartsOnLegs | IPartsOnColumn | IPartsOnPlinth;

  /** The parts of each named kind. */
  export const FORMS: Readonly<Record<Kind, IForm>> = {
    dining: { ...PLAIN, name: "dining chair", back: "fixed" },
    office: { ...PLAIN, name: "office chair", base: "column", spokes: 5, back: "reclining", arms: "posts" },
    armchair: { ...PLAIN, name: "armchair", back: "fixed", arms: "panels", upholstered: true },
    stool: { ...PLAIN, name: "stool", pan: "round" },
    barStool: { ...PLAIN, name: "bar stool", pan: "round", footrest: true },
    bench: { ...PLAIN, name: "bench", back: "fixed", shared: true },
    backlessBench: { ...PLAIN, name: "backless bench", shared: true },
    sofa: { ...PLAIN, name: "sofa", base: "plinth", back: "fixed", arms: "panels", upholstered: true, shared: true },
  };

  /** The affordance ids. */
  export type Affordance =
    | "frontLeftGrip"
    | "frontRightGrip"
    | "rearLeftGrip"
    | "rearRightGrip"
    | "seat"
    | "back"
    | "grip"
    | "leftArm"
    | "rightArm"
    | "footrest"
    | "leftFootrest"
    | "rightFootrest"
    | "top"
    | "swivel"
    | "recline"
    | "leftCornerSeat"
    | "rightCornerSeat"
    | "backTopDrape";

  /** Authored dimensions. */
  export type AuthoredDimension =
    | "seatHeight" | "seatDepth" | "seatWidth" | "backHeight" | "armHeight"
    | "footrestDrop" | "footHeight" | "slab" | "panel" | "leg" | "arm" | "armLength"
    | "footrest" | "lip" | "board" | "handRoom" | "base" | "hub" | "column" | "spoke"
    | "caster" | "casterWidth" | "post" | "tube" | "recline" | "gripInset" | "gripOffset"
    | "cornerGap" | "mass";

  /** Every dimension. */
  export type Dimension = AuthoredDimension | "places" | "cornerSpan" | "cornerSide";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    seatHeight: "m", seatDepth: "m", seatWidth: "m", backHeight: "m", armHeight: "m",
    footrestDrop: "m", footHeight: "m", slab: "m", panel: "m", leg: "m", arm: "m", armLength: "m",
    footrest: "m", lip: "m", board: "m", handRoom: "m", base: "m", hub: "m", column: "m", spoke: "m",
    caster: "m", casterWidth: "m", post: "m", tube: "m", recline: "degrees",
    gripInset: "m", gripOffset: "m", cornerGap: "m", cornerSpan: "m", cornerSide: "m",
    mass: "kg", places: "",
  };

  /** Colored parts. */
  export type Colored = "wood" | "cloth" | "metal";

  /** Authored colors of a seat. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    wood: "#a9825a",
    cloth: "#6f7f93",
    metal: "#5b5f66",
  };

  /** Reference sizes for each kind. */
  export const REFERENCE: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>> = {
    dining: { ...LEGGED, seatHeight: 0.445, seatDepth: 0.43, seatWidth: 0.43, backHeight: 0.41, panel: 0.03, mass: 5 },
    office: {
      slab: 0.04, panel: 0.03, arm: 0.05, seatHeight: 0.45, seatDepth: 0.455, seatWidth: 0.48,
      backHeight: 0.42, armHeight: 0.225, base: 0.3, hub: 0.08, column: 0.06, spoke: 0.04,
      caster: 0.05, casterWidth: 0.024, post: 0.024, tube: 0.002, recline: 25, mass: 15,
    },
    armchair: { ...LEGGED, ...LIFTED, ...SOFT, seatHeight: 0.42, seatDepth: 0.43, seatWidth: 0.48, backHeight: 0.41, armHeight: 0.25, mass: 20 },
    stool: { ...LEGGED, seatHeight: 0.45, seatWidth: 0.32, mass: 3 },
    barStool: { ...LEGGED, seatHeight: 0.79, seatWidth: 0.32, footrestDrop: 0.45, footrest: 0.024, tube: 0.002, mass: 6 },
    bench: { ...BENCH, backHeight: 0.455, panel: 0.03, places: 2, mass: 9 },
    backlessBench: { ...BENCH, places: 2, mass: 9 },
    sofa: { ...LEGGED, gripOffset: LIFTED.gripOffset, ...SOFT, seatHeight: 0.42, seatDepth: 0.55, seatWidth: 0.55, backHeight: 0.4, armHeight: 0.25, lip: 0.04, board: 0.03, handRoom: 0.05, places: 2, mass: 20 },
  };

  /** The names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;

  /** What a seat part is made to. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<AuthoredDimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    readonly kind?: Kind;
    readonly form?: Readonly<IForm>;
    readonly places?: number;
    readonly mass?: number;
    readonly squeeze?: IAutoMovieModelYieldSqueeze;
    readonly fractureEnergy?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare a seat as a part whose controls, ports and sites carry the names of {@link Affordance}. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSeatedPart(params);
  }
}
