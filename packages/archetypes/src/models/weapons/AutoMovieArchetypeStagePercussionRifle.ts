import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { StagePeriodGunConstructionContact } from "../../internal/stage-prop-geometry/StagePeriodGunConstructionContact";
import type { StagePeriodGunConstructionDimension } from "../../internal/stage-prop-geometry/StagePeriodGunConstructionDimension";
import { createStagePercussionRifleArchetype } from "../../internal/stage-prop-geometry/createStagePercussionRifleArchetype";

/** Public operations for Auto Movie Archetype Stage Percussion Rifle. */
export namespace AutoMovieArchetypeStagePercussionRifle {
  /**
   * An inert percussion rifle silhouette for the screen.
   *
   * The gun lies along `+Z` from its butt plate to its muzzle. Its lock is a
   * side hammer on the right of the breech that falls on the `nipple`, the cone
   * a percussion cap sits on; the `hammer` is the thumb's place on its spur. The
   * trigger pulls and the hammer cocks; the prop holds no charge.
   *
   * @param params The optional scene id.
   * @returns The inert model and its contact frames, metres.
   */
  export function create(
    params: AutoMovieArchetypeStagePercussionRifle.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStagePercussionRifle.Affordance,
    AutoMovieArchetypeStagePercussionRifle.Dimension
  > {
    return createStagePercussionRifleArchetype(params);
  }

  /**
   * The lock's contacts: the nipple a cap sits on, the hammer's spur and the
   * hammer's hinge.
   */
  export type Lock = "nipple" | "hammer" | "cock";

  /**
   * The affordance ids. The rifle lies along `+Z` from its butt plate at the
   * origin to its muzzle:
   *
   * - `grip`: the stock's wrist behind the breech, a 9 cm handle the trigger hand
   *   holds in a power grip round its 36 mm, with `+X` up and `+Y` toward `-Z`;
   *   the grasp exists at one turn only.
   * - `trigger`: the trigger's front face under the stock, its `+Y` ahead along
   *   `+Z`, where the finger lies and pulls back.
   * - `foreEnd`: the fore-stock under the barrel, a 0.12 m handle the other hand
   *   holds from below in a power grip round its 40 mm, with `+X` along `+Z`;
   *   any turn about it is the same grasp.
   * - `butt`: the butt plate's face, a working surface whose `+Y` points back
   *   along `-Z`, set against the shoulder.
   * - `muzzle`: the barrel's mouth at the rifle's overall length, a socket whose
   *   `+Y` points out along `+Z`.
   * - `slingFront`, `slingRear`: the sling swivels under the fore-stock's front
   *   and the butt's toe, sockets whose `+Y` points down.
   * - `nipple`, `hammer`: the nipple a percussion cap sits on and the hammer's
   *   spur (see `Lock`).
   * - `cock`: the hammer's hinge, its `+Y` along `-X`; 0 rests the nose on the
   *   nipple and its travel is full cock.
   */
  export type Affordance = StagePeriodGunConstructionContact | Lock;

  /** The read overall and barrel lengths and the mass. */
  export type Dimension = StagePeriodGunConstructionDimension;

  /** The scene id. */
  export interface IParams {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `stagePercussionRifle` when absent. */
    id?: string;
  }
}
