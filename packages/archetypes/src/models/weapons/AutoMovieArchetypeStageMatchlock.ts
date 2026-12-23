import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { StagePeriodGunConstructionContact } from "../../internal/stage-prop-geometry/StagePeriodGunConstructionContact";
import type { StagePeriodGunConstructionDimension } from "../../internal/stage-prop-geometry/StagePeriodGunConstructionDimension";
import { createStageMatchlockArchetype } from "../../internal/stage-prop-geometry/createStageMatchlockArchetype";

/** Public operations for Auto Movie Archetype Stage Matchlock. */
export namespace AutoMovieArchetypeStageMatchlock {
  /**
   * An inert matchlock silhouette for the screen.
   *
   * The gun lies along `+Z` from its butt plate to its muzzle. Its lock is a
   * serpentine, the S-shaped arm that lowers the glowing match into the pan, on
   * the right of the breech. The `serpentine` is the thumb's place on the arm
   * and the `match` the cord's burning end over the `pan`. The trigger pulls and
   * the serpentine turns back from the pan; the prop holds no charge.
   *
   * @param params The optional scene id.
   * @returns The inert model and its contact frames, metres.
   */
  export function create(
    params: AutoMovieArchetypeStageMatchlock.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageMatchlock.Affordance,
    AutoMovieArchetypeStageMatchlock.Dimension
  > {
    return createStageMatchlockArchetype(params);
  }

  /**
   * The lock's contacts: the pan, the serpentine's thumb place, the match's
   * burning end and the hinge that turns both.
   */
  export type Lock = "pan" | "serpentine" | "match" | "cock";

  /**
   * The affordance ids. The gun lies along `+Z` from its butt plate at the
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
   * - `muzzle`: the barrel's mouth at the gun's overall length, a socket whose
   *   `+Y` points out along `+Z`.
   * - `slingFront`, `slingRear`: the sling swivels under the fore-stock's front
   *   and the butt's toe, sockets whose `+Y` points down.
   * - `pan`, `serpentine`, `match`: the lock's pan, the serpentine's thumb place
   *   and the match's burning end (see `Lock`).
   * - `cock`: the serpentine's hinge, its `+Y` along `-X`; 0 lowers the match to
   *   the pan and its travel draws it back.
   */
  export type Affordance = StagePeriodGunConstructionContact | Lock;

  /** The read overall and barrel lengths and the mass. */
  export type Dimension = StagePeriodGunConstructionDimension;

  /** The scene id. */
  export interface IParams {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `stageMatchlock` when absent. */
    id?: string;
  }
}
