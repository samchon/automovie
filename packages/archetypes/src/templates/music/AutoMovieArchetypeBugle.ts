import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareBuglePart } from "../../internal/templates/bugle/declareBuglePart";

/** Declares a bugle of one coiled tube with a flared bell. */
export namespace AutoMovieArchetypeBugle {
  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The dimensions the compiler resolves. */
  export type Dimension = "bell" | "length" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    bell: "m",
    length: "m",
    mass: "kg",
  };

  /** The affordance ids. */
  export type Affordance = "grip" | "mouthpiece";

  /** Colored parts. */
  export type Colored = "tube" | "mouthpiece";

  /** The color of each where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    tube: "#d4af37",
    mouthpiece: "#d4af37",
  };

  /** One row of the bell. */
  export interface IBellRow {
    along: number;
    open: number;
  }

  /** The mouthpiece, in tube diameters. */
  export interface IMouthpiece {
    length: number;
    shank: number;
    narrows: number;
    throat: number;
    bore: number;
    opens: number;
    back: number;
    wide: number;
    cup: number;
  }

  /** The build of a bugle. */
  export interface IBuild {
    bore: number;
    fold: number;
    bell: readonly IBellRow[];
    mouthpiece: IMouthpiece;
  }

  /** The build of a bugle whose author states none. */
  export const BUILD: IBuild = {
    bore: 0.86,
    fold: 0.4,
    bell: [
      { along: 0.3, open: 0.06 },
      { along: 0.6, open: 0.2 },
      { along: 0.82, open: 0.45 },
      { along: 0.94, open: 0.72 },
    ],
    mouthpiece: {
      length: 4,
      shank: 1.15,
      narrows: 0.65,
      throat: 0.9,
      bore: 0.35,
      opens: 0.8,
      back: 1.71,
      wide: 1.9,
      cup: 1.2,
    },
  };

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    length: 0.381,
    bell: 0.126,
    mass: 0.68,
    tube: 0.013,
    flare: 0.06,
  } as const;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<"bell" | "flare" | "length" | "tube", PartMeasure>>> {
    readonly build?: Readonly<Partial<IBuild>>;
    readonly kg?: number;
  }

  /** A bugle as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBuglePart(params);
  }
}
