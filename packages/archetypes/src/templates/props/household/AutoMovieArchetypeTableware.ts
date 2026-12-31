import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareTablewarePart } from "../../../internal/templates/tableware/declareTablewarePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

/**
 * Constructs plates, platters, saucers and other flat pieces with stacking and
 * carrying contacts.
 */
export namespace AutoMovieArchetypeTableware {
  /** The kinds: `plate`, `platter` and `saucer`. */
  export type Kind = "plate" | "platter" | "saucer";

  /** The admitted kinds. */
  export const KINDS: readonly Kind[] = ["plate", "platter", "saucer"];

  /** The outline, matter and look of each named kind. */
  export const FORMS: Readonly<Record<Kind, IForm>> = {
    plate: { name: "plate", outline: "round", material: "ceramic", acoustic: "stone", color: "#f2efe8" },
    platter: { name: "platter", outline: "rectangular", material: "ceramic", acoustic: "stone", color: "#f2efe8" },
    saucer: { name: "saucer", outline: "round", material: "ceramic", acoustic: "stone", color: "#f2efe8" },
  };

  /** What makes a flat piece what it is, whether or not a kind names it. */
  export interface IForm {
    /** What the piece is called. */
    name: string;

    /** `round`, or `rectangular` with its corners cut. */
    outline: "round" | "rectangular";

    /** What the piece is of. */
    material: AutoMovieModelMaterial;

    /** What it sounds like when it is set down. */
    acoustic: AutoMovieAcousticMaterial;

    /** Its color, as `#rrggbb`. */
    color: string;
  }

  /** The affordance ids. */
  export type Affordance = "top" | "leftEdge" | "rightEdge" | "underside";

  /** The free dimensions, metres unless stated. */
  export type Dimension =
    | "diameter"
    | "length"
    | "width"
    | "height"
    | "foot"
    | "footLength"
    | "footWidth"
    | "corner"
    | "thickness"
    | "mass";

  /** Unit table shared by the catalogue figures and the reference. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    diameter: "m",
    length: "m",
    width: "m",
    height: "m",
    foot: "m",
    footLength: "m",
    footWidth: "m",
    corner: "m",
    thickness: "m",
    mass: "kg",
  };

  /** Correlated dimensions and mass of one round plate or platter model. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /** The read model names each kind selects from in `MODELS`. */
  export interface IKindModels {
    plate: "sidePlate" | "dinnerPlate" | "joyn27" | "sunnyDay27" | "specimen";
    platter: "serving27" | "loft34" | "midas33" | "specimen";
    saucer: never;
  }

  /** Whole round-plate and platter measurements. */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<Record<Exclude<IKindModels[K], "specimen">, Figures>>;
  }> = {
    plate: {
      sidePlate: { diameter: 0.2, height: 0.02, mass: 0.41 },
      dinnerPlate: { diameter: 0.27, height: 0.03, mass: 0.77 },
      joyn27: { diameter: 0.27, height: 0.025, mass: 0.71 },
      sunnyDay27: { diameter: 0.27, height: 0.028, mass: 0.59 },
    },
    platter: {
      serving27: { length: 0.27, width: 0.15, height: 0.03, mass: 0.52 },
      loft34: { length: 0.338, width: 0.24, height: 0.031, mass: 0.965 },
      midas33: { length: 0.332, width: 0.212, height: 0.038, mass: 0.78 },
    },
  };

  /** What each kind measures where neither its author nor its model says it. */
  export const REFERENCE: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>> = {
    plate: { thickness: 0.004 },
    platter: { thickness: 0.004, corner: 0.02 },
    saucer: { diameter: 0.12, height: 0.014, mass: 0.106, thickness: 0.004 },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Kind, model, sizes, matter and mass of a flat piece. */
  export type IPartParams = IPlatePartParams | IPlatterPartParams | ISaucerPartParams;

  /** A round plate as a part. */
  export interface IPlatePartParams extends IPartSizes {
    readonly kind?: "plate";
    readonly model?: Exclude<IKindModels["plate"], "specimen">;
  }

  /** A rectangular serving platter as a part. */
  export interface IPlatterPartParams extends IPartSizes {
    readonly kind: "platter";
    readonly model?: Exclude<IKindModels["platter"], "specimen">;
  }

  /** A round saucer as a part. No saucer is recorded. */
  export interface ISaucerPartParams extends IPartSizes {
    readonly kind: "saucer";
    readonly model?: never;
  }

  /** Sizes, matter and mass of any flat piece. */
  export interface IPartSizes
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What it is made of; ceramic when absent. */
    readonly matter?: AutoMovieArchetypeMatter.Kind;

    /** Mass, kilograms. */
    readonly kg?: number;

    /** Its color, as `#rrggbb`; that of its matter when absent. */
    readonly color?: string;

    /** High-detail surface of the piece. */
    readonly drawing?: import("@automovie/interface").IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a flat piece standing on the origin.
   *
   * @param params What differs from the recorded dinner plate.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTablewarePart(params, MODELS, REFERENCE, UNITS);
  }
}
