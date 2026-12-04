import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeLoadingTowerData } from "../internal/building-access/AutoMovieArchetypeLoadingTowerData";

/**
 * Creates a deterministic loading tower fixture and exposes its construction
 * parameters.
 */
export namespace AutoMovieArchetypeLoadingTower {
  /**
   * A fictional timber loading tower with fixed wheel faces and a stage
   * gangway.
   *
   * The scene origin lies at floor level under the middle of the tower. The
   * rear boarding area projects along `-Z`. The upper platform opens through
   * the front doorway onto the level gangway along `+Z`.
   *
   * @param params Dimensions the author fixes, and an optional scene id.
   * @param seed Seed for dimensions left free, or the band midpoints when
   *   absent.
   * @returns The fixed scenery and its model-local staging contacts.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeLoadingTower.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeLoadingTower.Affordance,
    AutoMovieArchetypeLoadingTower.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeLoadingTower.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "loading tower",
        AutoMovieArchetypeLoadingTower.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeLoadingTower.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeLoadingTower.BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeLoadingTower.Affordance,
      AutoMovieArchetypeLoadingTower.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id,
      name: "loading tower",
      material: "composite",
      acoustic: "metal",
      draw,
    });
    const timber: string = "#71503a";
    const floor: string = "#906b4a";
    const trim: string = "#4b3930";
    const iron: string = "#353130";
    const thickness: number = 0.12;
    const boardingY: number = 0.35;
    const front: number = d.depth / 2;
    const openingWidth: number = d.width * 0.56;
    const openingHeight: number = 2.05;

    // Contact rectangles are the top faces of the corresponding slabs.
    function slab(
      id: Exclude<AutoMovieArchetypeLoadingTower.Affordance, "door">,
      width: number,
      depth: number,
      y: number,
      z: number,
    ): void {
      builder.box(
        id,
        AutoMovieEngineVector3.create(width, thickness, depth),
        AutoMovieEngineVector3.create(0, y - thickness / 2, z),
        { color: floor },
      );
      builder.affordance({
        id,
        kind: "surface",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(0, y, z),
        ),
        extent: null,
        width,
        depth,
      });
    }
    slab("boarding", openingWidth, 0.85, boardingY, -front - 0.85 / 2);
    slab("platform", d.width - 2 * thickness, d.depth, d.platformHeight, 0);
    slab(
      "gangway",
      openingWidth,
      d.gangwayDepth,
      d.platformHeight,
      front + d.gangwayDepth / 2,
    );

    builder.box(
      "lower-floor",
      AutoMovieEngineVector3.create(
        d.width - 2 * thickness,
        thickness,
        d.depth,
      ),
      AutoMovieEngineVector3.create(0, boardingY - thickness / 2, 0),
      { color: floor },
    );

    const sideX: number = (d.width - thickness) / 2;
    const rearJambWidth: number = (d.width - openingWidth) / 2;
    const jambX: number = (d.width + openingWidth) / 4;
    const lowerHeight: number = d.platformHeight - boardingY;
    const upperHeight: number = openingHeight + thickness;
    for (const side of [-1, 1]) {
      const suffix: string = side < 0 ? "left" : "right";
      builder.box(
        `lower-side-${suffix}`,
        AutoMovieEngineVector3.create(thickness, lowerHeight, d.depth),
        AutoMovieEngineVector3.create(
          side * sideX,
          boardingY + lowerHeight / 2,
          0,
        ),
        { color: timber },
      );
      builder.box(
        `rear-jamb-${suffix}`,
        AutoMovieEngineVector3.create(rearJambWidth, lowerHeight, thickness),
        AutoMovieEngineVector3.create(
          side * jambX,
          boardingY + lowerHeight / 2,
          -front + thickness / 2,
        ),
        { color: trim },
      );
      builder.box(
        `front-jamb-${suffix}`,
        AutoMovieEngineVector3.create(rearJambWidth, upperHeight, thickness),
        AutoMovieEngineVector3.create(
          side * jambX,
          d.platformHeight + upperHeight / 2,
          front - thickness / 2,
        ),
        { color: timber },
      );
      builder.box(
        `upper-side-${suffix}`,
        AutoMovieEngineVector3.create(thickness, openingHeight * 0.46, d.depth),
        AutoMovieEngineVector3.create(
          side * sideX,
          d.platformHeight + openingHeight * 0.23,
          0,
        ),
        { color: timber },
      );

      // Shallow scenic wheel faces sit on the outside of the side walls.
      for (const end of [-1, 1]) {
        const wheel: string = `wheel-${suffix}-${end < 0 ? "rear" : "front"}`;
        const y: number = 0.44;
        const z: number = (end * d.depth) / 4;
        const inner: number = (side * d.width) / 2;
        const outer: number = inner + side * 0.16;
        builder.rod(
          wheel,
          y,
          AutoMovieEngineVector3.create(inner, y, z),
          AutoMovieEngineVector3.create(outer, y, z),
          { color: trim },
        );
        builder.rod(
          `${wheel}-hub`,
          y * 0.24,
          AutoMovieEngineVector3.create(outer, y, z),
          AutoMovieEngineVector3.create(outer + side * 0.05, y, z),
          { color: iron },
        );
      }
    }
    builder.box(
      "front-panel",
      AutoMovieEngineVector3.create(d.width, lowerHeight, thickness),
      AutoMovieEngineVector3.create(
        0,
        boardingY + lowerHeight / 2,
        front - thickness / 2,
      ),
      { color: timber },
    );
    builder.box(
      "door-lintel",
      AutoMovieEngineVector3.create(openingWidth, thickness, thickness),
      AutoMovieEngineVector3.create(
        0,
        d.platformHeight + openingHeight + thickness / 2,
        front - thickness / 2,
      ),
      { color: trim },
    );
    builder.affordance({
      id: "door",
      kind: "aperture",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, d.platformHeight, front),
      ),
      extent: null,
      width: openingWidth,
      height: openingHeight,
    });
    return builder.build(d.mass);
  }

  /* Dimensions and staging contacts of {@link AutoMovieArchetypeLoadingTower}. */
  /**
   * The affordance ids, each an unrotated frame with `+Y` up:
   *
   * - `boarding`: the rear boarding slab's top behind the tower, 0.35 m above the
   *   floor, a surface 0.85 m deep along `-Z` and the doorway's width (56% of
   *   the tower's `width`) across, where performers wait to climb in.
   * - `platform`: the upper floor's top inside the tower at `platformHeight`, a
   *   surface the inside width across and the tower's `depth` deep.
   * - `gangway`: the level gangway's top in front of the doorway at
   *   `platformHeight`, a surface the doorway's width across and `gangwayDepth`
   *   long along `+Z`, where performers cross out.
   * - `door`: the front doorway between the platform and the gangway, an aperture
   *   at the platform's height in the tower's front plane, the doorway's width
   *   across and 2.05 m tall.
   */
  export type Affordance = "boarding" | "platform" | "gangway" | "door";

  /**
   * Shell width along X, shell depth along Z, upper floor above grade, gangway
   * projection from the front, and scenic mass.
   */
  export type Dimension =
    | "width"
    | "depth"
    | "platformHeight"
    | "gangwayDepth"
    | "mass";

  /** Author-fixed dimensions within the scene bands and an optional model id. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene-unique model id, defaulting to the producer's name. */
    id?: string;
  }

  /** Model lengths are metres and mass is kilograms. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    depth: "m",
    platformHeight: "m",
    gangwayDepth: "m",
    mass: "kg",
  };

  /** Scene blockout bands, chosen for actor staging and silhouette. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    width: AutoMovieArchetypeBand.of(
      "m",
      1.8,
      2.6,
      `Fictional scene footprint. Finish reference: ${AutoMovieArchetypeLoadingTowerData.OAK_AND_IRON}`,
      true,
    ),
    depth: AutoMovieArchetypeBand.of(
      "m",
      1.9,
      2.7,
      "Fictional scene footprint",
      true,
    ),
    platformHeight: AutoMovieArchetypeBand.of(
      "m",
      2.3,
      3.1,
      "Fictional upper staging level",
      true,
    ),
    gangwayDepth: AutoMovieArchetypeBand.of(
      "m",
      0.7,
      1.2,
      "Fictional gangway staging area",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      160,
      240,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  };
}
