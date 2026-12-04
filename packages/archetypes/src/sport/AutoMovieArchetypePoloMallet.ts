import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { PoloMalletRecipe } from "../internal/sport-implements/PoloMalletRecipe";

/** Public operations for Auto Movie Archetype Polo Mallet. */
export namespace AutoMovieArchetypePoloMallet {
  /**
   * The affordance ids:
   *
   * - `grip`: the grip, taken from `-Z`, its length along the shaft.
   * - `sling`: the wrist loop at the grip's end.
   * - `head`: the head's centre, its `+Y` down the shaft's line out of the
   *   mallet.
   * - `face`: the head's forehand side toward `+Z`.
   */
  export type Affordance = "grip" | "sling" | "head" | "face";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the head's underside to the grip's end.
   * - `headLength`: the head from end to end.
   * - `headDiameter`: the head across.
   * - `gripDiameter`: the grip's.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "headLength"
    | "headDiameter"
    | "gripDiameter"
    | "mass";

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The model's id, unique in a scene; `poloMallet` when absent. */
    id?: string;
  }

  /**
   * A polo mallet: a cane shaft with a rubber-wrapped grip and a wrist sling at
   * its top, and a cigar-shaped head set across its foot, struck with the
   * head's long side.
   *
   * It stands on its head at the origin, the shaft straight up along `+Y` to
   * the grip's end, the head lying along `X`. `grip` is the grip the hand
   * closes on; `sling` the loop at the grip's end the wrist passes through;
   * `head` the head's centre, its `+Y` running out of the mallet down the
   * shaft's line, the working point a swing carries through the ball (`tip`);
   * `face` the head's side toward `+Z`, its `+Y` out of it, the striking side
   * of a forehand (a backhand strikes with the other side).
   *
   * @param params Any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The mallet.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypePoloMallet.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypePoloMallet.Affordance,
    AutoMovieArchetypePoloMallet.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypePoloMallet.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypePoloMallet.Dimension>(
      "poloMallet",
      PoloMalletRecipe.UNITS,
      seed,
      params,
    );
    const d: Record<AutoMovieArchetypePoloMallet.Dimension, number> =
    draw.dimensions(PoloMalletRecipe.BANDS);
    const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypePoloMallet.Affordance,
    AutoMovieArchetypePoloMallet.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "wood",
    id: params.id,
    name: "poloMallet",
    draw,
  });
    const r: number = d.headDiameter / 2;
    builder.rod(
      "head",
      r,
      AutoMovieEngineVector3.create(-d.headLength / 2 + r, r, 0),
      AutoMovieEngineVector3.create(d.headLength / 2 - r, r, 0),
      { color: "#d9c7a0", density: 1.2, round: true },
    );
    builder.rod(
      "shaft",
      PoloMalletRecipe.CANE / 2,
      AutoMovieEngineVector3.create(0, 2 * r, 0),
      AutoMovieEngineVector3.create(
        0,
        d.length - PoloMalletRecipe.GRIP_LENGTH,
        0,
      ),
      {
        color: "#c8a86b",
      },
    );
    builder.rod(
      "grip",
      d.gripDiameter / 2,
      AutoMovieEngineVector3.create(
        0,
        d.length - PoloMalletRecipe.GRIP_LENGTH,
        0,
      ),
      AutoMovieEngineVector3.create(0, d.length, 0),
      {
        color: "#2b2622",
      },
    );
    const top: number = d.length;
    const corners: readonly ReturnType<typeof AutoMovieEngineVector3.create>[] = [
      AutoMovieEngineVector3.create(0, top, 0),
      AutoMovieEngineVector3.create(
        PoloMalletRecipe.SLING / 2,
        top - PoloMalletRecipe.SLING / 2,
        0,
      ),
      AutoMovieEngineVector3.create(0, top - PoloMalletRecipe.SLING, 0),
      AutoMovieEngineVector3.create(
        -PoloMalletRecipe.SLING / 2,
        top - PoloMalletRecipe.SLING / 2,
        0,
      ),
    ];
    corners.forEach((from, k: number): void => {
      builder.rod(
        `sling${k}`,
        0.004,
        from,
        corners[(k + 1) % corners.length]!,
        {
          color: "#4a3b2a",
        },
      );
    });
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          d.length - PoloMalletRecipe.GRIP_LENGTH / 2,
          0,
        ),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: d.gripDiameter,
      length: PoloMalletRecipe.GRIP_LENGTH,
    });
    builder.affordance({
      id: "sling",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, top - PoloMalletRecipe.SLING / 2, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: PoloMalletRecipe.SLING,
      length: PoloMalletRecipe.SLING,
    });
    builder.affordance({
      id: "head",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, r, 0),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, r, r),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      width: d.headLength,
    });
    return builder.build(d.mass);
  }

  /** The cane shaft's diameter, metres: an estimate. */
  export const CANE: number = PoloMalletRecipe.CANE;

  /** The grip's length, metres: an estimate. */
  export const GRIP_LENGTH: number = PoloMalletRecipe.GRIP_LENGTH;

  /** The sling loop's height, metres: an estimate, wide enough for a wrist. */
  export const SLING: number = PoloMalletRecipe.SLING;

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = PoloMalletRecipe.UNITS;

  /** The band of each free dimension. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> =
    PoloMalletRecipe.BANDS;
}
