import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

/** A thing without joints: one even box around its origin. */
export function createBlockRig(props: {
  readonly id: string;
  readonly half: IAutoMovieVector3;
  /** Kilograms. `null` for a thing that never moves. */
  readonly mass: number | null;
  readonly sites: readonly {
    readonly id: string;
    readonly frame: IAutoMovieRigidTransform;
    /** Half the sides of its flat patch. Absent, the site is a point. */
    readonly patch?: { readonly x: number; readonly z: number };
  }[];
}): IAutoMovieRig {
  return testInputs.createBlockRig(props);
}
