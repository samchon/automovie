import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/** Public operations for Auto Movie Archetype Ice Skate. */
export namespace AutoMovieArchetypeIceSkate {
  /**
   * One coarse hockey skate, resting on the runner with the toe toward +Z. Its
   * intended foot length and runner length are from the CCM 2016 size guide.
   * The boot, holder and steel cross section use provisional outer dimensions.
   * https://www.iceglace.com/catalogues/Catalogue_ICE_CCM_2016.pdf
   *
   * @param params The scene id and optional mass in kilograms.
   * @param seed Draws the mass if the author leaves it open.
   * @returns A skate with a boot socket and three runner contact sites.
   */
  export function create(
    params: AutoMovieArchetypeIceSkate.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<AutoMovieArchetypeIceSkate.Affordance, "mass"> {
    const draw: AutoMovieArchetypeDrawSession<"mass"> =
    new AutoMovieArchetypeDrawSession("iceSkate", { mass: "kg" }, seed, params);
    const { mass }: Record<"mass", number> = draw.dimensions({
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.7,
        1.1,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    });
    const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeIceSkate.Affordance,
    "mass"
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: "hockey skate",
    draw,
  });
    const sole: number = GEOMETRY.steel + GEOMETRY.holder;
    const heel: number = -FIT.foot / 4;
    builder.box(
      "boot",
      AutoMovieEngineVector3.create(GEOMETRY.width, GEOMETRY.sole, FIT.foot),
      AutoMovieEngineVector3.create(0, sole + GEOMETRY.sole / 2, 0),
      { color: "#182432" },
    );
    builder.box(
      "ankle-shell",
      AutoMovieEngineVector3.create(
        GEOMETRY.width,
        GEOMETRY.collar,
        FIT.foot / 2,
      ),
      AutoMovieEngineVector3.create(
        0,
        sole + GEOMETRY.sole + GEOMETRY.collar / 2,
        heel,
      ),
      { color: "#273645" },
    );
    builder.box(
      "runner",
      AutoMovieEngineVector3.create(
        GEOMETRY.thickness,
        GEOMETRY.steel,
        FIT.blade,
      ),
      AutoMovieEngineVector3.create(0, GEOMETRY.steel / 2, 0),
      { color: "#adb8c0" },
    );
    for (const [end, sign] of [
    ["front", 1],
    ["rear", -1],
  ] as const)
    builder.box(
      `holder-${end}`,
      AutoMovieEngineVector3.create(
        GEOMETRY.width / 3,
        GEOMETRY.holder,
        FIT.blade / 5,
      ),
      AutoMovieEngineVector3.create(
        0,
        GEOMETRY.steel + GEOMETRY.holder / 2,
        (sign * FIT.blade) / 3,
      ),
      { color: "#ecf0ee" },
    );
    const boot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      sole + GEOMETRY.sole,
      heel,
    );
    builder.affordance({
      id: "boot",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(boot),
      extent: null,
    });
    for (const [id, x] of [
    ["blade", 0],
    ["leftEdge", GEOMETRY.thickness / 2],
    ["rightEdge", -GEOMETRY.thickness / 2],
  ] as const)
    builder.affordance({
      id,
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(x, 0, 0),
      ),
      extent: null,
    });
    return builder.build(mass);
  }

  /**
   * The affordance ids, each an unrotated socket frame with `+Y` up:
   *
   * - `boot`: the top of the boot's sole under the heel, a quarter of the foot's
   *   length behind the boot's middle, where the wearer's foot seats.
   * - `blade`: the runner's lowest line at its middle, the model's origin, where
   *   the skate meets the ice.
   * - `leftEdge`, `rightEdge`: the runner's two lower edges at its middle, half
   *   the steel's thickness to `+X` and `-X`, the left and right of a skater
   *   facing the toe; a skater carves on one of them.
   */
  export type Affordance = "boot" | "blade" | "leftEdge" | "rightEdge";

  /** A scene id and optional fixed mass in kilograms. */
  export interface IParams {
    /** Scene id, unique when staging more than one skate. */
    id?: string;

    /**
     * Mass in kilograms, drawn from the documented provisional band when
     * absent.
     */
    mass?: number;
  }
}

/*
 * CCM 2016 men's size 6 chart, in metres.
 */
const FIT: Readonly<IFit> = {
  foot: 0.252,
  blade: 0.263,
};

/*
 * Provisional outer dimensions of the shell, holder and runner, in metres.
 */
const GEOMETRY: Readonly<IGeometry> = {
  width: 0.1,
  sole: 0.045,
  collar: 0.115,
  holder: 0.029,
  steel: 0.015,
  thickness: 0.003,
};

interface IFit {
  foot: number;
  blade: number;
}

interface IGeometry {
  width: number;
  sole: number;
  collar: number;
  holder: number;
  steel: number;
  thickness: number;
}
