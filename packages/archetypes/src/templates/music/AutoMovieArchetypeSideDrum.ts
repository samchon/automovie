import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareSideDrumPart } from "../../internal/templates/side-drum/declareSideDrumPart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";

const SONOR_SOURCE = {
  type: "web" as const,
  title: "Sonor marching snare drum specification",
  address: "https://www.sonor.com/",
} as const;

/** Declares a side drum with its two skins, hoops and snares. */
export namespace AutoMovieArchetypeSideDrum {
  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The dimensions the compiler resolves. */
  export type Dimension = "depth" | "diameter" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    depth: "m",
    diameter: "m",
    mass: "kg",
  };

  /** The published figures of a side drum. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = {
    diameter: AutoMovieArchetypeDraw.value("m", 14 * AutoMovieArchetypeUnits.INCH, SONOR_SOURCE),
    depth: AutoMovieArchetypeDraw.value("m", AutoMovieArchetypeUnits.FOOT, SONOR_SOURCE),
    mass: AutoMovieArchetypeDraw.value("kg", 6, SONOR_SOURCE),
  };

  /** One drum in metres and kilograms. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    diameter: 14 * AutoMovieArchetypeUnits.INCH,
    depth: AutoMovieArchetypeUnits.FOOT,
    mass: 6,
  };

  /** The affordance ids. */
  export type Affordance = "head" | "sling";

  /** A drum hoop. */
  export interface IHoop {
    wide: number;
    height: number;
    proud: number;
  }

  /** A lug on the shell. */
  export interface ILug {
    wide: number;
    high: number;
  }

  /** The tension rods round the drum. */
  export interface IRods {
    /** @type uint32 @minimum 1 */
    count: number;
    thick: number;
    lug: ILug;
  }

  /** The snares under the lower skin. */
  export interface ISnares {
    /** @type uint32 @minimum 2 */
    count: number;
    long: number;
    wide: number;
    thick: number;
  }

  /** The build of a drum. */
  export interface IBuild {
    shell: number;
    skin: number;
    hoop: IHoop;
    rods: IRods | null;
    snares: ISnares | null;
  }

  /** The build of a drum whose author states none. */
  export const BUILD: IBuild = {
    shell: 0.02,
    skin: 0.004,
    hoop: { wide: 1.05, height: 0.12, proud: 0.02 },
    rods: { count: 8, thick: 0.014, lug: { wide: 0.04, high: 0.25 } },
    snares: { count: 12, long: 0.9, wide: 0.22, thick: 0.004 },
  };

  /** Colored parts. */
  export type Colored = "chrome" | "shell" | "skin" | "snares";

  /** Authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    chrome: "#c9cdd2",
    shell: "#b03a2e",
    skin: "#efe9dc",
    snares: "#b9bcc2",
  };

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly build?: Readonly<Partial<IBuild>>;
    readonly kg?: number;
  }

  /** A side drum as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSideDrumPart(params);
  }
}
