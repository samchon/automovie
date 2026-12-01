import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypePoloMalletData } from "./internal/AutoMovieArchetypePoloMalletData";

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
        AutoMovieArchetypePoloMallet.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypePoloMallet.Dimension, number> =
      draw.dimensions(AutoMovieArchetypePoloMallet.BANDS);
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
      AutoMovieArchetypePoloMallet.CANE / 2,
      AutoMovieEngineVector3.create(0, 2 * r, 0),
      AutoMovieEngineVector3.create(
        0,
        d.length - AutoMovieArchetypePoloMallet.GRIP_LENGTH,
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
        d.length - AutoMovieArchetypePoloMallet.GRIP_LENGTH,
        0,
      ),
      AutoMovieEngineVector3.create(0, d.length, 0),
      {
        color: "#2b2622",
      },
    );
    const top: number = d.length;
    const corners: readonly ReturnType<typeof AutoMovieEngineVector3.create>[] =
      [
        AutoMovieEngineVector3.create(0, top, 0),
        AutoMovieEngineVector3.create(
          AutoMovieArchetypePoloMallet.SLING / 2,
          top - AutoMovieArchetypePoloMallet.SLING / 2,
          0,
        ),
        AutoMovieEngineVector3.create(
          0,
          top - AutoMovieArchetypePoloMallet.SLING,
          0,
        ),
        AutoMovieEngineVector3.create(
          -AutoMovieArchetypePoloMallet.SLING / 2,
          top - AutoMovieArchetypePoloMallet.SLING / 2,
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
          d.length - AutoMovieArchetypePoloMallet.GRIP_LENGTH / 2,
          0,
        ),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: d.gripDiameter,
      length: AutoMovieArchetypePoloMallet.GRIP_LENGTH,
    });
    builder.affordance({
      id: "sling",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          top - AutoMovieArchetypePoloMallet.SLING / 2,
          0,
        ),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: AutoMovieArchetypePoloMallet.SLING,
      length: AutoMovieArchetypePoloMallet.SLING,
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
  export const CANE: number = 0.014;

  /** The grip's length, metres: an estimate. */
  export const GRIP_LENGTH: number = 0.2;

  /** The sling loop's height, metres: an estimate, wide enough for a wrist. */
  export const SLING: number = 0.12;

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypePoloMallet.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    length: "m",
    headLength: "m",
    headDiameter: "m",
    gripDiameter: "m",
    mass: "kg",
  };

  /** The band of each free dimension. */
  export const BANDS: Readonly<
    Record<AutoMovieArchetypePoloMallet.Dimension, IAutoMovieArchetypeBand>
  > = {
    length: AutoMovieArchetypeBand.metres(
      48 * AutoMovieArchetypeUnits.INCH,
      54 * AutoMovieArchetypeUnits.INCH,
      `polo mallets are sold from 48 to 54 in by the pony's height; ${AutoMovieArchetypePoloMalletData.UNREAD}`,
      true,
    ),
    headLength: AutoMovieArchetypeBand.metres(
      0.21,
      0.24,
      AutoMovieArchetypePoloMalletData.UNREAD,
      true,
    ),
    headDiameter: AutoMovieArchetypeBand.metres(
      0.045,
      0.055,
      AutoMovieArchetypePoloMalletData.UNREAD,
      true,
    ),
    gripDiameter: AutoMovieArchetypeBand.metres(
      0.025,
      0.03,
      AutoMovieArchetypePoloMalletData.UNREAD,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.45,
      0.6,
      AutoMovieArchetypePoloMalletData.UNREAD,
      true,
    ),
  };
}
