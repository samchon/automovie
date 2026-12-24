import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createStageBladePropArchetype } from "../../../internal/stage-prop-geometry/createStageBladePropArchetype";
import { type AutoMovieArchetypeStageBladeProp } from "./AutoMovieArchetypeStageBladeProp";

/** Public operations for Auto Movie Archetype Stage Two Handed Sword Prop. */
export namespace AutoMovieArchetypeStageTwoHandedSwordProp {
  /**
   * A padded longsword: a long flat blade, a crossguard and a grip for two hands,
   * along +Y from the model origin. Edges and crossguard lie along Z.
   *
   * @param params Scene identity, size in metres and complete mass in kilograms.
   * @returns The padded prop declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageTwoHandedSwordProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageTwoHandedSwordProp.Affordance,
    AutoMovieArchetypeStageTwoHandedSwordProp.Dimension
  > {
    return createStageBladePropArchetype(
      { ...params, kind: "longsword" },
      seed,
    );
  }

  /** The sizes of `AutoMovieArchetypeStageBladeProp.Dimension`. */
  export type Dimension = AutoMovieArchetypeStageBladeProp.Dimension;

  /**
   * The stage blades' shared affordance ids, documented on
   * `AutoMovieArchetypeStageBladeProp.Affordance`. This producer builds the
   * `grip`, held in two hands, the `point` and the `edge` toward `+Z`.
   */
  export type Affordance = AutoMovieArchetypeStageBladeProp.Affordance;

  /** The model's scene id and the authored length, metres. */
  export type IParams = Omit<
    AutoMovieArchetypeStageBladeProp.IParams,
    "kind"
  >;
}
