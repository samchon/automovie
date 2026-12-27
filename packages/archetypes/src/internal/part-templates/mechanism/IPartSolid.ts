import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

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

  /** What it weighs. Absent, its volume at the density of its material. */
  readonly weight?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string>;

  /** Origins of its keyed copies in place of `at`. Absent, it stands once. */
  readonly copies?: Readonly<Record<string, PartPoint>>;
}
