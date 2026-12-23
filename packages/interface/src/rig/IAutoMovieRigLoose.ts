import type { IAutoMovieRigLooseCord } from "./IAutoMovieRigLooseCord";
import type { IAutoMovieRigLooseJoints } from "./IAutoMovieRigLooseJoints";
import type { IAutoMovieRigLooseSheet } from "./IAutoMovieRigLooseSheet";
import type { IAutoMovieRigLooseVolume } from "./IAutoMovieRigLooseVolume";

/** A part that moves by its own mechanics, from a rest shape. */
export type IAutoMovieRigLoose =
  | IAutoMovieRigLooseCord
  | IAutoMovieRigLooseSheet
  | IAutoMovieRigLooseVolume
  | IAutoMovieRigLooseJoints;
