import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import * as StagePeriodGunConstruction from "../internal/stage-prop-geometry/StagePeriodGunConstruction";

/** Public operations for Auto Movie Archetype Stage Percussion Rifle. */
export namespace AutoMovieArchetypeStagePercussionRifle {
  /**
   * An inert percussion rifle silhouette for the screen.
   *
   * The gun lies along `+Z` from its butt plate to its muzzle. Its lock is a
   * side hammer on the right of the breech that falls on the `nipple`, the cone
   * a percussion cap sits on; the `hammer` is the thumb's place on its spur. No
   * mechanism moves: the prop is exterior geometry for the camera.
   *
   * @param params The optional scene id.
   * @returns The inert model and its contact frames, metres.
   */
  export function create(
    params: AutoMovieArchetypeStagePercussionRifle.IParams = {},
  ): AutoMovieArchetype<
    AutoMovieArchetypeStagePercussionRifle.Affordance,
    AutoMovieArchetypeStagePercussionRifle.Dimension
  > {
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeStagePercussionRifle.Affordance,
      AutoMovieArchetypeStagePercussionRifle.Dimension
    > =
      StagePeriodGunConstruction.lay<AutoMovieArchetypeStagePercussionRifle.Lock>(
        PROFILE,
        params.id ?? "stagePercussionRifle",
      );
    const breech: number = PROFILE.overall - PROFILE.barrel;

    // The nipple stands up on the right of the breech; the hammer pivots
    // behind it and its face rests on the nipple.
    builder.rod(
      "nipple",
      0.003,
      AutoMovieEngineVector3.create(0.012, 0.004, breech + 0.01),
      AutoMovieEngineVector3.create(0.012, 0.016, breech + 0.01),
      {
        color: "#55595f",
      },
    );
    builder.box(
      "hammer",
      AutoMovieEngineVector3.create(0.008, 0.045, 0.01),
      AutoMovieEngineVector3.create(0.014, 0.01, breech - 0.025),
      {
        color: "#55595f",
      },
    );
    builder.affordance({
      id: "nipple",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0.012, 0.016, breech + 0.01),
      ),
      extent: null,
    });
    builder.affordance({
      id: "hammer",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0.014, 0.034, breech - 0.025),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
    });
    return StagePeriodGunConstruction.build(builder, PROFILE);
  }

  /** The lock's contacts: the nipple a cap sits on and the hammer's spur. */
  export type Lock = "nipple" | "hammer";

  /**
   * The affordance ids. The rifle lies along `+Z` from its butt plate at the
   * origin to its muzzle:
   *
   * - `grip`: the stock's wrist behind the breech, a 9 cm handle the trigger hand
   *   holds in a power grip round its 36 mm, with `+X` up and `+Y` toward `-Z`;
   *   the grasp exists at one turn only.
   * - `trigger`: the trigger's face under the stock, its `+Y` back along `-Z`,
   *   which the trigger finger pulls.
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
   */
  export type Affordance = StagePeriodGunConstruction.Contact | Lock;

  /** The read overall and barrel lengths and the mass. */
  export type Dimension = StagePeriodGunConstruction.Dimension;

  /** The scene id. */
  export interface IParams {
    /** The model's id, unique in a scene; `stagePercussionRifle` when absent. */
    id?: string;
  }
}

/*
 * The Metropolitan Museum of Art 1974.10, Carl Stiegele, Munich, percussion
 * rifle, ca. 1865, steel, walnut, gold, glass and silver: "L. 43 3/8 in. (110.2
 * cm); L. of barrel 27 5/8 in. (70.2 cm); Cal. .45 in. (11.4 mm); Wt. 8 lb. 1
 * oz. (3657.1 g)", Rogers Fund, 1974, not public domain, no primary image in
 * the open record (collectionapi.metmuseum.org object 27294, read 2026-11-21).
 * The record gives no stock depth or width, barrel wall or length of pull, so
 * those are provisional estimates.
 */
const PROFILE: Readonly<StagePeriodGunConstruction.IProfile> = {
  name: "stage percussion rifle",
  record:
    "Met 1974.10: overall 110.2 cm, barrel 70.2 cm, calibre 11.4 mm and mass 3657.1 g read; stock depth and width, barrel wall and pull estimated",
  overall: 1.102,
  barrel: 0.702,
  depth: 0.12,
  width: 0.045,
  radius: 0.0114 / 2 + 0.008,
  pull: 0.35,
  mass: 3.6571,
};
