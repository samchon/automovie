import { SAFE_REFERENCE } from "../../internal/templates/safe/SAFE_REFERENCE";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareSafePart } from "../../internal/templates/safe/declareSafePart";

/** Constructs a hollow steel safe with a door, a lever and a dial. */
export namespace AutoMovieArchetypeSafe {
  /** The affordance ids. */
  export type Affordance = "door" | "handle" | "dial" | "inside" | "top" | `shelf${number}`;

  /** The sizes of a safe, metres unless stated otherwise. */
  export type Dimension =
    | "height"
    | "width"
    | "depth"
    | "clearHeight"
    | "clearWidth"
    | "door"
    | "wall"
    | "shelfThickness"
    | "swing"
    | "handleHeight"
    | "handleInset"
    | "handleLength"
    | "handleDiameter"
    | "handleClearance"
    | "handleTurn"
    | "dialHeight"
    | "dialDiameter"
    | "dialDepth"
    | "mass";

  /** The parts that have a color of their own. */
  export type Colored = "body" | "door" | "fittings";

  /** The authored colors of a safe whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: "#2f3236",
    door: "#3a3e43",
    fittings: "#a9adb3",
  };

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    height: "m",
    width: "m",
    depth: "m",
    clearHeight: "m",
    clearWidth: "m",
    door: "m",
    wall: "m",
    shelfThickness: "m",
    swing: "degrees",
    handleHeight: "m",
    handleInset: "m",
    handleLength: "m",
    handleDiameter: "m",
    handleClearance: "m",
    handleTurn: "degrees",
    dialHeight: "m",
    dialDiameter: "m",
    dialDepth: "m",
    mass: "kg",
  };

  /** The lock of a safe. */
  export interface IBuild {
    /**
     * @minimum 0
     * @exclusiveMaximum 1
     */
    release: number;
  }

  /** The estimated lock. */
  export const BUILD: Readonly<IBuild> = { release: 0.9 };

  /** Reference dimensions of an AMSEC BFX6030 safe in SI units. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = SAFE_REFERENCE;

  /** What a safe part is made to. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass" | "handleTurn">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    readonly hinge?: "left" | "right";
    readonly shelves?: number;
    readonly handleTurn?: number;
    readonly build?: Readonly<Partial<IBuild>>;
    readonly mass?: number;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare a safe as a part whose controls, ports and sites carry the names of {@link Affordance}. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSafePart(params);
  }
}
