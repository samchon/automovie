import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
} from "@automovie/interface";

import type { IHumanHairBody } from "../hair-style/IHumanHairBody";
import type { IHumanHairGrowth } from "../hair-style/IHumanHairGrowth";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanHairlineSkin } from "./IHumanHairlineSkin";

/**
 * Immutable head and upper-body collision tables shared across cuts on one skin.
 *
 * Prepared once from the temporary cranial ray index, which is released immediately
 * after building the shell. The body maps are only needed at the shoulders.
 */
export interface IHumanHairPreparedSurface {
  /** Check the immutable geometry, registration and hairline inputs before reuse. */
  readonly matches: (
    skin: IHumanHairlineSkin & Pick<IAutoMovieHumanPreparedSkin, "restBones">,
  ) => boolean;
  /** Last successful planting on this surface, independent of the cut. */
  readonly plant: (
    line: IAutoMovieHumanScalpHair["hairline"],
    raised: number,
    density: number,
    seed: number,
  ) => IHumanHairRoots;
  /** A named design keeps its lock choices while its uniform draw agrees. */
  readonly ribbons: (
    roots: IHumanHairRoots,
    count: number,
    design: IAutoMovieHumanHairDesign,
    points: number,
    length: number,
    helix: IHumanHairHelix | null,
    fibre: number,
    make: (retain: (draw: IHumanHairGrowth) => void) => IHumanHairStrands,
  ) => IHumanHairStrands;
  /** Middle of the head, figure metres. */
  readonly centre: AutoMovieVector3Tuple;
  /** Height of the vertex over the middle of the head, metres. */
  readonly height: number;
  /** Height of the neck's base joint, figure metres. */
  readonly neck: number;
  /** Head and ear clearance table. */
  readonly shell: IHumanHairShell;
  /** Upper-body shoulder and torso clearance table. */
  readonly body: IHumanHairBody;
}
