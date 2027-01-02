import { VOLLEYBALL_NET_BANDS } from "../../internal/templates/volleyball-net/VOLLEYBALL_NET_BANDS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareVolleyballNetPart } from "../../internal/templates/volleyball-net/declareVolleyballNetPart";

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
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = VOLLEYBALL_NET_BANDS;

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
