import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import type { IAutoMovieSolidRail } from "../../geometry/solid/IAutoMovieSolidRail";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import type { ISolidRailSolveAtlasSection } from "./ISolidRailSolveAtlasSection";

/**
 * Width-invariant contact-point reads and last-width rail solves cached per
 * curve parameter `t` across clamp and reverse-projection retries inside one
 * active `ISolidJoinComposeScope`.
 */
export interface ISolidRailContactCache {
  readonly a: ISolidSurfaceJet1;
  readonly b: ISolidSurfaceJet1;
  readonly aWarnings?: readonly IAutoMovieGeometryError[];
  readonly bWarnings?: readonly IAutoMovieGeometryError[];
  readonly normals: number;
  readonly nA: AutoMovieVector3Tuple;
  readonly nB: AutoMovieVector3Tuple;
  hostComputed: boolean;
  hostToward: number;
  hostAcross: [number, number] | null;
  hostQuantities: Readonly<Record<string, number>> | null;
  hostPlane: AutoMovieVector3Tuple | null;
  hostWorldAcross: AutoMovieVector3Tuple | null;
  // Last warning-free host rail solve keyed by exact `hostWidth` (reused on
  // unchanged columns across clamp steps and on `projectLeanAtRail` retries).
  hostRailWidth?: number;
  hostRailSettled?: ISolidRailSolveAtlasSection;
  hostRailJet?: IAutoMovieSolidSurface.IJet;
  hostRailNumbers?: Readonly<Record<string, number>>;
  // Last warning-free part rail solve keyed by `(mode, widthType, widthValue, lean)`.
  partRailMode?: IAutoMovieSolidRail.Mode;
  partRailWidthType?: "chord" | "station";
  partRailWidthValue?: number;
  partRailLean?: number;
  partRailS?: number;
  partRailPhi?: number;
  partRailSigma?: number;
  partRailAcross?: [number, number];
  partRailJet?: IAutoMovieSolidSurface.IJet;
  partRailQuantities?: Readonly<Record<string, number>>;
}
