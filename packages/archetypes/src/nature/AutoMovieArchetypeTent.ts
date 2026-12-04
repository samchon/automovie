import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeTentData } from "../internal/outdoor-structures/AutoMovieArchetypeTentData";

/** Constructs the tent archetype from its recipe. */
export namespace AutoMovieArchetypeTent {
  /**
   * A relief family tent: UNHCR's eco-design family tent, a ridge tent with a
   * vestibule at each end. Not a backpacking or camping tent, whose doors no
   * maker read gives.
   *
   * It stands on the ground at the origin, its ridge along `Z`, `+Y` up: its
   * side walls a box as wide and as long as the frame, as high as a side wall;
   * its roof two slabs from the walls' tops up to the ridge at the centre
   * height; a vestibule at each end of the frame's end width, as high as the
   * outer door, reaching out to the centre base length. The slabs' thickness is
   * a construction detail no act reads. `frontDoor` and `backDoor` are the
   * outer doors at the vestibules' ends, `+Z` and `-Z`; `frontInnerDoor` and
   * `backInnerDoor` the inner doors at the frame's ends, each an aperture at
   * its read width and height. Its mass is the specification's packed weight.
   * It stands pegged on soil, which no measured pair covers, so it carries no
   * friction.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The tent.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeTent.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeTent.Affordance,
    AutoMovieArchetypeTent.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeTent.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeTent.Dimension>(
        "tent",
        AutoMovieArchetypeTent.UNITS,
        seed,
        params,
      );
    const kind: AutoMovieArchetypeTent.Kind = params.kind;
    const d: Record<AutoMovieArchetypeTent.Dimension, number> = draw.dimensions(
      AutoMovieArchetypeTent.BANDS[kind],
    );
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeTent.Affordance,
      AutoMovieArchetypeTent.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "soft",
      id: params.id,
      name: "relief family tent",
      draw,
    });
    const canvas: string = "#c9c2a8";

    // The side walls' box, and the roof's two slabs from the walls' tops up to the ridge.
    const half: number = d.width / 2;
    builder.box(
      "walls",
      AutoMovieEngineVector3.create(d.width, d.wall, d.ridge),
      AutoMovieEngineVector3.create(0, d.wall / 2, 0),
      {
        color: canvas,
      },
    );
    const rise: number = d.centre - d.wall;
    const slope: number = Math.hypot(half, rise);
    const tilt: number = Math.atan2(rise, half);
    const thick: number = d.width * AutoMovieArchetypeTent.SLAB;
    for (const [id, sign] of [
      ["roofLeft", 1],
      ["roofRight", -1],
    ] as const)
      builder.box(
        id,
        AutoMovieEngineVector3.create(slope, thick, d.ridge),
        AutoMovieEngineVector3.create((sign * half) / 2, d.wall + rise / 2, 0),
        {
          color: canvas,
          rotation: {
            x: 0,
            y: 0,
            z: Math.sin((-sign * tilt) / 2),
            w: Math.cos((-sign * tilt) / 2),
          },
        },
      );

    // A vestibule at each end, out to half the base length, as high as the outer door.
    const reach: number = (d.base - d.ridge) / 2;
    for (const [id, sign] of [
      ["vestibuleFront", 1],
      ["vestibuleBack", -1],
    ] as const)
      builder.box(
        id,
        AutoMovieEngineVector3.create(d.endWidth, d.door, reach),
        AutoMovieEngineVector3.create(
          0,
          d.door / 2,
          sign * (d.ridge / 2 + reach / 2),
        ),
        { color: canvas },
      );

    // The doors: the outer ones at the vestibules' ends, the inner ones at the frame's ends.
    for (const [id, z, width, height] of [
      ["frontDoor", d.base / 2, d.doorWidth, d.door],
      ["backDoor", -d.base / 2, d.doorWidth, d.door],
      ["frontInnerDoor", d.ridge / 2, d.innerWidth, d.innerHeight],
      ["backInnerDoor", -d.ridge / 2, d.innerWidth, d.innerHeight],
    ] as const)
      builder.affordance({
        id,
        kind: "aperture",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(0, 0, z),
        ),
        extent: null,
        width,
        height,
      });
    return builder.build(d.mass);
  }

  /** The kinds: `reliefFamily`, UNHCR's relief family tent. */
  export type Kind = "reliefFamily";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["reliefFamily"];

  /**
   * A roof slab's thickness as a share of the frame's width: a construction
   * detail no act reads.
   */
  export const SLAB: number = 0.005;

  /**
   * The affordance ids:
   *
   * - `frontDoor`, `backDoor`: the outer doors at the vestibules' ends, `+Z` and
   *   `-Z`.
   * - `frontInnerDoor`, `backInnerDoor`: the inner doors at the frame's ends.
   */
  export type Affordance =
    | "frontDoor"
    | "backDoor"
    | "frontInnerDoor"
    | "backInnerDoor";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`: the frame across, along `X`.
   * - `ridge`: the frame's ridge length, along `Z`.
   * - `centre`: the ridge's height.
   * - `wall`: a side wall's height.
   * - `base`: the centre base length, vestibules included.
   * - `endWidth`: a vestibule's width.
   * - `door`, `doorWidth`: an outer door's height and width.
   * - `innerWidth`, `innerHeight`: an inner door's width and height.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "width"
    | "ridge"
    | "centre"
    | "wall"
    | "base"
    | "endWidth"
    | "door"
    | "doorWidth"
    | "innerWidth"
    | "innerHeight"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    ridge: "m",
    centre: "m",
    wall: "m",
    base: "m",
    endWidth: "m",
    door: "m",
    doorWidth: "m",
    innerWidth: "m",
    innerHeight: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which tent. */
    kind: Kind;

    /** The model's id, unique in a scene; `tent` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieArchetypeBand>>>
  > = {
    reliefFamily: {
      width: AutoMovieArchetypeBand.metres(
        4,
        4,
        AutoMovieArchetypeTentData.UNHCR,
      ),
      ridge: AutoMovieArchetypeBand.metres(
        4,
        4,
        AutoMovieArchetypeTentData.UNHCR,
      ),
      centre: AutoMovieArchetypeBand.metres(
        2.2,
        2.2,
        AutoMovieArchetypeTentData.UNHCR,
      ),
      wall: AutoMovieArchetypeBand.metres(
        1.25,
        1.4,
        AutoMovieArchetypeTentData.UNHCR,
      ),
      base: AutoMovieArchetypeBand.metres(
        6.6,
        6.6,
        AutoMovieArchetypeTentData.UNHCR,
      ),
      endWidth: AutoMovieArchetypeBand.metres(
        1.4,
        1.4,
        AutoMovieArchetypeTentData.UNHCR,
      ),
      door: AutoMovieArchetypeBand.metres(
        1.4,
        1.4,
        AutoMovieArchetypeTentData.UNHCR,
      ),
      doorWidth: AutoMovieArchetypeBand.metres(
        1.3,
        1.3,
        AutoMovieArchetypeTentData.UNHCR,
      ),
      innerWidth: AutoMovieArchetypeBand.metres(
        1,
        1,
        AutoMovieArchetypeTentData.UNHCR,
      ),
      innerHeight: AutoMovieArchetypeBand.metres(
        1.75,
        1.75,
        AutoMovieArchetypeTentData.UNHCR,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        49,
        53,
        AutoMovieArchetypeTentData.UNHCR,
      ),
    },
  };
}
