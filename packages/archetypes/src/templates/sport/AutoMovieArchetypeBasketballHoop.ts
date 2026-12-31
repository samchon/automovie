import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareBasketballHoopPart } from "../../internal/templates/basketball-hoop/declareBasketballHoopPart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";

const GOAL_FIBA_SOURCE = {
  type: "web",
  title: "FIBA Official Basketball Rules 2026, Basketball Equipment",
  address: "https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-equipment-v1-0.pdf",
  reads: "backboard 1,800 x 1,050 mm (1.1.3), 11.8 to 13.5 mm thick (1.1.1), its bottom edge 150 mm below the ring's top (1.1.5); ring's top 3,050 mm above the floor (1.2.4), inside diameter 450 to 459 mm, metal 16 to 20 mm (1.2.1), its nearest inside point 151 mm from the backboard's face (1.2.5)",
} as const;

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
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
    width: AutoMovieArchetypeDraw.value("m", 1.8, { ...GOAL_FIBA_SOURCE, reads: `${GOAL_FIBA_SOURCE.reads}; the backboard` }),
    board: AutoMovieArchetypeDraw.value("m", 1.05, { ...GOAL_FIBA_SOURCE, reads: `${GOAL_FIBA_SOURCE.reads}; the backboard` }),
    thickness: AutoMovieArchetypeDraw.band("m", 0.0118, 0.0135, GOAL_FIBA_SOURCE),
    height: AutoMovieArchetypeDraw.value("m", 3.05, { ...GOAL_FIBA_SOURCE, reads: `${GOAL_FIBA_SOURCE.reads}; the ring's top` }),
    ring: AutoMovieArchetypeDraw.band("m", 0.45, 0.459, { ...GOAL_FIBA_SOURCE, reads: `${GOAL_FIBA_SOURCE.reads}; inside diameter` }),
    bar: AutoMovieArchetypeDraw.band("m", 0.016, 0.02, { ...GOAL_FIBA_SOURCE, reads: `${GOAL_FIBA_SOURCE.reads}; the ring's metal` }),
    offset: AutoMovieArchetypeDraw.value("m", 0.151, GOAL_FIBA_SOURCE),
  };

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
