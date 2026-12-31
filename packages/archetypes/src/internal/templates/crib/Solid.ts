import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { MaterialKind } from "./MaterialKind";
import type { Point } from "./Point";
import type { Site } from "./Site";
import type { Turn } from "./Turn";
import type { Vec } from "./Vec";
import type { Weight } from "./Weight";

/** A solid declaration laid in a member frame. */
export interface Solid {
  readonly shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>;
  readonly at?: Point;
  readonly out?: Vec;
  readonly turn?: Turn;
  readonly origin?: Point;
  readonly material: MaterialKind;
  readonly color?: string;
  readonly opacity?: number;
  readonly roughness?: number;
  readonly baseColor?: readonly [number, number, number];
  readonly emissive?: readonly [number, number, number];
  readonly weight?: Weight;
  readonly copies?: Readonly<Record<string, Point>>;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
  readonly yields?: IAutoMoviePartLeaf["yields"];
  readonly sites?: Readonly<Record<string, Site>>;
  readonly ports?: Readonly<Record<string, IAutoMoviePartPort>>;
  readonly course?: IAutoMoviePartUse["course"];
}
