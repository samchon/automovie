import { BASKETBALL_HOOP_BANDS } from "../../internal/templates/basketball-hoop/BASKETBALL_HOOP_BANDS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareBasketballHoopPart } from "../../internal/templates/basketball-hoop/declareBasketballHoopPart";

/** A basketball hoop: a backboard with its ring and net, on a wall or a pole. */
export namespace AutoMovieArchetypeBasketballHoop {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The backboard, ring and pole sizes. */
  export type Size =
    | "bar" | "board" | "height" | "mass" | "offset" | "ring" | "thickness" | "width";

  /** The dimensions, including derived ring measurements. */
  export type Dimension =
    | Size
    | "rimRadius" | "mouthRadius" | "halfSector"
    | "rimEdge" | "rimNear" | "mouthEdge" | "mouthNear";

  /** The net under the ring. */
  export interface IBasket {
    readonly loops: number;
    readonly length: number;
    readonly mouth: number;
    readonly pitch: number;
    readonly twine: number;
  }

  /** Measured netting that hangs limp from the rim loops and gives under a ball. */
  export interface IMesh extends Pick<IAutoMovieModelYieldSheet, "fabric" | "source"> {
    readonly mass: number;
  }

  /** The unit of each size of a basketball hoop. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    bar: "m", board: "m", height: "m", mass: "kg", offset: "m", ring: "m",
    thickness: "m", width: "m", rimRadius: "m", mouthRadius: "m",
    halfSector: "degrees", rimEdge: "m", rimNear: "m", mouthEdge: "m", mouthNear: "m",
  };

  /** The sizes the rules give a basketball hoop. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = BASKETBALL_HOOP_BANDS;

  /** Reference mass in kilograms. */
  export const REFERENCE = { mass: 40 } as const;

  /** A basketball hoop as one part, metres, degrees and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Size, "mass">, Measure>>> {
    readonly massKg?: Measure;
    readonly hold?: Measure;
    readonly drop?: Measure;
    readonly basket?: Partial<IBasket> | null;
    readonly mesh?: IMesh;
    readonly pole?: Readonly<{ readonly radius: Measure; readonly behind: Measure }>;
    readonly hemLoops?: boolean;
    readonly colors?: Readonly<Partial<Record<"board" | "ring" | "net" | "pole", string>>>;
  }

  /** Declare a basketball hoop as one part with its backboard at z = 0 facing +Z. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBasketballHoopPart(params);
  }
}
