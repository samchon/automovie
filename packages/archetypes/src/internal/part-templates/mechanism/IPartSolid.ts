import type {
  IAutoMovieColor,
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { MATERIAL_DENSITIES } from "../../authored-measures/MATERIAL_DENSITIES";
import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";

/** One solid of a member, laid in the frame of the whole model at rest. */
export interface IPartSolid {
  readonly shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>;

  /** Origin of the shape: the middle of a box or a ball, the lower end of a tube's axis. */
  readonly at: PartPoint;

  /** Turn of the shape. Absent, it stands upright. */
  readonly turn?: PartTurn;

  readonly material: keyof typeof MATERIAL_DENSITIES;

  /** What it is painted, `#rrggbb`. Absent, its bare material shows. */
  readonly color?: string;

  /** How much of what is behind it the solid hides, from 0 to 1. Absent, as its bare material does. */
  readonly opacity?: number;

  /** Microfacet roughness from 0 to 1. Absent, as its bare material does. */
  readonly roughness?: number;

  /** Linear emissive RGB radiance when switched on. Absent, non-emitting. */
  readonly emissive?: IAutoMovieColor;

  /** What it weighs. Absent, its volume at the density of its material. */
  readonly weight?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string>;

  /** Origins of its keyed copies in place of `at`. Absent, it stands once. */
  readonly copies?: Readonly<Record<string, PartPoint>>;

  /** High-detail form of this solid in its own frame. Absent, the mechanism's dress or default finish. */
  readonly drawing?: IAutoMoviePartLeaf["drawing"];

  /** How this solid yields under load (e.g. a compressible mattress). Absent, rigid. */
  readonly yields?: IAutoMoviePartLeaf["yields"];
}
