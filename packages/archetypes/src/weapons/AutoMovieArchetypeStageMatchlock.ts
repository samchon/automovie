import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import * as StagePeriodGunConstruction from "../internal/stage-prop-geometry/StagePeriodGunConstruction";

/** Public operations for Auto Movie Archetype Stage Matchlock. */
export namespace AutoMovieArchetypeStageMatchlock {
  /**
   * An inert matchlock silhouette for the screen.
   *
   * The gun lies along `+Z` from its butt plate to its muzzle. Its lock is a
   * serpentine, the S-shaped arm that lowers the glowing match into the pan, on
   * the right of the breech, and a coil of match cord hangs from it. The
   * `serpentine` is the thumb's place on the arm and the `match` the cord's
   * burning end over the `pan`. No mechanism moves: the prop is exterior
   * geometry for the camera.
   *
   * @param params The optional scene id.
   * @returns The inert model and its contact frames, metres.
   */
  export function create(
    params: AutoMovieArchetypeStageMatchlock.IParams = {},
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageMatchlock.Affordance,
    AutoMovieArchetypeStageMatchlock.Dimension
  > {
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeStageMatchlock.Affordance,
      AutoMovieArchetypeStageMatchlock.Dimension
    > = StagePeriodGunConstruction.lay<AutoMovieArchetypeStageMatchlock.Lock>(
      PROFILE,
      params.id ?? "stageMatchlock",
    );
    const breech: number = PROFILE.overall - PROFILE.barrel;

    // The pan sits on the right of the breech; the serpentine pivots behind it
    // and its upper jaw holds the match over the pan.
    builder.box(
      "pan",
      AutoMovieEngineVector3.create(0.02, 0.008, 0.03),
      AutoMovieEngineVector3.create(0.02, 0.005, breech + 0.02),
      {
        color: "#55595f",
      },
    );
    builder.box(
      "serpentine",
      AutoMovieEngineVector3.create(0.008, 0.07, 0.012),
      AutoMovieEngineVector3.create(0.025, 0.0, breech - 0.04),
      {
        color: "#55595f",
      },
    );
    builder.rod(
      "match",
      0.004,
      AutoMovieEngineVector3.create(0.025, 0.035, breech - 0.04),
      AutoMovieEngineVector3.create(0.022, 0.012, breech + 0.02),
      { color: "#3b2a1e" },
    );
    builder.affordance({
      id: "pan",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0.02, 0.009, breech + 0.02),
      ),
      extent: null,
    });
    builder.affordance({
      id: "serpentine",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0.029, -0.03, breech - 0.04),
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "match",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0.022, 0.012, breech + 0.02),
      ),
      extent: null,
    });
    return StagePeriodGunConstruction.build(builder, PROFILE);
  }

  /**
   * The lock's contacts: the pan, the serpentine's thumb place and the match's
   * burning end.
   */
  export type Lock = "pan" | "serpentine" | "match";

  /**
   * The affordance ids. The gun lies along `+Z` from its butt plate at the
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
   * - `muzzle`: the barrel's mouth at the gun's overall length, a socket whose
   *   `+Y` points out along `+Z`.
   * - `slingFront`, `slingRear`: the sling swivels under the fore-stock's front
   *   and the butt's toe, sockets whose `+Y` points down.
   * - `pan`, `serpentine`, `match`: the lock's pan, the serpentine's thumb place
   *   and the match's burning end (see `Lock`).
   */
  export type Affordance = StagePeriodGunConstruction.Contact | Lock;

  /** The read overall and barrel lengths and the mass. */
  export type Dimension = StagePeriodGunConstruction.Dimension;

  /** The scene id. */
  export interface IParams {
    /** The model's id, unique in a scene; `stageMatchlock` when absent. */
    id?: string;
  }
}

/*
 * Detroit Institute of Arts 53.220, German matchlock gun, late 16th century and
 * later, steel, wood, staghorn and pigment: "Overall: 5 9/16 × 2 13/16 × 44 7/8
 * inches (14.2 × 7.1 × 114 cm) Overall (barrel): 31 15/16 inches (81.1 cm)",
 * photographed in seven gallery views, reproduction credited to the Gift of the
 * William Randolph Hearst Foundation
 * (https://dia.org/collection/matchlock-gun/31695, read 2026-11-21). The record
 * gives no mass, barrel radius or length of pull, so those are provisional
 * estimates.
 */
const PROFILE: Readonly<StagePeriodGunConstruction.IProfile> = {
  name: "stage matchlock",
  record:
    "DIA 53.220: overall 114 cm, barrel 81.1 cm, depth 14.2 cm and width 7.1 cm read; mass, barrel radius and pull estimated",
  overall: 1.14,
  barrel: 0.811,
  depth: 0.142,
  width: 0.071,
  radius: 0.013,
  pull: 0.34,
  mass: 4.5,
};
