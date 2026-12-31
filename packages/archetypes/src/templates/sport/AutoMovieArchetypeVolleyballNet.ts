import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareVolleyballNetPart } from "../../internal/templates/volleyball-net/declareVolleyballNetPart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";

const GOAL_FIVB_SOURCE = {
  type: "web",
  title: "FIVB Official Volleyball Rules 2025-2028, Rule 2",
  address: "https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf",
  reads: "net top 2.43 m for men and 2.24 m for women (2.1.1); 1 m wide, 9.50 to 10 m long with 25 to 50 cm each side of the side bands, top band 7 cm (2.2); antennae 1.80 m long, 10 mm across, the top 80 cm above the net (2.4); posts 2.55 m high, 0.50 to 1.00 m outside the side lines (2.5.1)",
} as const;

/** A volleyball net between two posts at the height of its class, with its antennae. */
export namespace AutoMovieArchetypeVolleyballNet {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The net's free sizes, metres unless stated. */
  export type Dimension = "board" | "height" | "mass" | "offset" | "post" | "width";

  /** The class whose top the net has. */
  export type Net = "men" | "women";

  /** The size of the net's own build. */
  export interface IBuild {
    readonly side: number;
    readonly antenna: number;
    readonly band: number;
    readonly pitch: number;
    readonly twine: number;
  }

  /** Stock net build sizes, metres. */
  export const BUILD: Readonly<IBuild> = {
    side: 4.5, antenna: 0.8, band: 0.07, pitch: 0.1, twine: 0.003,
  };

  /** The unit of each size of a volleyball net. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    board: "m", height: "m", mass: "kg", offset: "m", post: "m", width: "m",
  };

  /** The sizes the rules give a volleyball net. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
    width: AutoMovieArchetypeDraw.band("m", 9.5, 10, { ...GOAL_FIVB_SOURCE, reads: `${GOAL_FIVB_SOURCE.reads}; the net's length` }),
    board: AutoMovieArchetypeDraw.value("m", 1, { ...GOAL_FIVB_SOURCE, reads: `${GOAL_FIVB_SOURCE.reads}; the net's width` }),
    offset: AutoMovieArchetypeDraw.band("m", 0.5, 1, { ...GOAL_FIVB_SOURCE, reads: `${GOAL_FIVB_SOURCE.reads}; posts outside the side lines` }),
    post: AutoMovieArchetypeDraw.value("m", 2.55, GOAL_FIVB_SOURCE),
  };

  /** Allowed discrete choice names. */
  export const CHOICES = {
    net: ["men", "women"] as const,
  } as const;

  /** Reference measurements in metres, ratios and kilograms. */
  export const REFERENCE = {
    netDensity: 0.05,
    mass: 40,
    postDiameter: 0.1,
    meshDepth: 0.005,
    antennaRadius: 0.005,
  } as const;

  /** Measured netting that hangs limp from the top tape and bottom hem corners. */
  export interface IMesh extends Pick<IAutoMovieModelYieldSheet, "fabric" | "source"> {
    readonly weight: number;
  }

  /** A volleyball net as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, Measure>>> {
    readonly sizes?: "published" | "specimen";
    readonly net?: Net;
    readonly massKg?: Measure;
    readonly postDiameter?: Measure;
    readonly meshDepth?: Measure;
    readonly antennaRadius?: Measure;
    readonly build?: Partial<IBuild>;
    readonly mesh?: IMesh;
    readonly hemEdges?: boolean;
    readonly colors?: Readonly<Partial<Record<"post" | "net" | "band" | "antenna", string>>>;
  }

  /** Declare a regulation volleyball net as one part spanning X at its class height. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareVolleyballNetPart(params);
  }
}
