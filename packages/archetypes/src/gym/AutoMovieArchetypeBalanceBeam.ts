import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeBalanceBeamData } from "../internal/balance-apparatus/AutoMovieArchetypeBalanceBeamData";

/** Constructs the balance beam archetype from its recipe. */
export namespace AutoMovieArchetypeBalanceBeam {
  /**
   * A competition balance beam with a narrow flat bearing surface, shaped sides
   * and two floor stands. The beam runs along Z with its base at floor level
   * and its top socket at the centre of the bearing surface.
   *
   * @param params Fixed dimensions within the admitted model bands and its id.
   * @param seed Draws any unspecified size inside its band; absent selects the
   *   midpoint.
   * @returns A beam whose collision hull and bearing surface share the same
   *   corners.
   * @throws {AutoMovieArchetypeRefusal} When a fixed dimension lies outside its
   *   band.
   */
  export function create(
    params: AutoMovieArchetypeBalanceBeam.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeBalanceBeam.Affordance,
    AutoMovieArchetypeBalanceBeam.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBalanceBeam.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "balanceBeam",
        AutoMovieArchetypeBalanceBeam.UNITS,
        seed,
        params,
      );
    const values: Record<AutoMovieArchetypeBalanceBeam.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeBalanceBeam.BANDS);
    const length: number = values.length;
    const height: number = values.height;
    const width: number = values.width;
    const depth: number = values.sectionDepth;
    const half: number = width / 2;
    const widest: number = values.sectionWidth / 2;
    const section: readonly (readonly [number, number])[] = [
      [-half, height],
      [half, height],
      [widest, height - depth / 2],
      [half, height - depth],
      [-half, height - depth],
      [-widest, height - depth / 2],
    ];
    const corners: IAutoMovieVector3[] = [-length / 2, length / 2].flatMap(
      (z: number): IAutoMovieVector3[] =>
        section.map(([x, y]: readonly [number, number]): IAutoMovieVector3 =>
          AutoMovieEngineVector3.create(x, y, z),
        ),
    );
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeBalanceBeam.Affordance,
      AutoMovieArchetypeBalanceBeam.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "wood",
      id: params.id,
      name: "balance beam",
      draw,
    });
    builder.convex("beam", corners, undefined, { color: "#ccaa79" });

    // The stand placement and construction are simplified. Each foot stays
    // inside the published maximum base width and reaches the floor.
    const base: number = 0.08;
    for (const side of [-1, 1] as const) {
      const name: string = side < 0 ? "back" : "front";
      const z: number = side * length * 0.28;
      builder.box(
        `foot-${name}`,
        AutoMovieEngineVector3.create(1.06, base, 0.2),
        AutoMovieEngineVector3.create(0, base / 2, z),
        {
          color: "#484e5b",
        },
      );
      const leg: number = height - depth - base;
      builder.box(
        `stand-${name}`,
        AutoMovieEngineVector3.create(0.12, leg, 0.14),
        AutoMovieEngineVector3.create(0, base + leg / 2, z),
        {
          color: "#636d82",
        },
      );
    }
    builder.affordance({
      id: "surface",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, height, 0),
      ),
      extent: null,
      width,
      depth: length,
    });
    return builder.build(values.mass);
  }

  /* Companion dimensions and support for the competition balance beam. */
  /**
   * The affordance id `surface`: the beam's flat top, where a gymnast's feet
   * and hands land, an unrotated frame at its middle `height` above the floor
   * with `+Y` up. It is the top's `width` across along `X` and the beam's
   * `length` along `Z`.
   */
  export type Affordance = "surface";

  /**
   * Length along Z, top height, top width, section width and depth, and total
   * mass.
   */
  export type Dimension =
    | "length"
    | "height"
    | "width"
    | "sectionWidth"
    | "sectionDepth"
    | "mass";

  /** Fixed dimension overrides and the scene model id. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Model id, defaulting to the producer id. */
    id?: string;
  }

  /** Metres for geometry and kilograms for model mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    height: "m",
    width: "m",
    sectionWidth: "m",
    sectionDepth: "m",
    mass: "kg",
  };

  /** Competition tolerances and a provisional mass for the coarse model. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      4.99,
      5.01,
      AutoMovieArchetypeBalanceBeamData.NORMS,
    ),
    height: AutoMovieArchetypeBand.metres(
      1.24,
      1.26,
      AutoMovieArchetypeBalanceBeamData.NORMS,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.095,
      0.105,
      AutoMovieArchetypeBalanceBeamData.NORMS,
    ),
    sectionWidth: AutoMovieArchetypeBand.metres(
      0.125,
      0.135,
      AutoMovieArchetypeBalanceBeamData.NORMS,
    ),
    sectionDepth: AutoMovieArchetypeBand.metres(
      0.155,
      0.165,
      AutoMovieArchetypeBalanceBeamData.NORMS,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      75,
      95,
      "Provisional model mass. SPIETH Soft Touch lists a 96 kg shipping weight (https://www.spieth-gymnastics.com/balance-beam-soft-touch/1414210).",
      true,
    ),
  };
}
