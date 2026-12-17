import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";
import { PROJECTILE_STEEL_OVER_ASH } from "../stage-prop-geometry/PROJECTILE_STEEL_OVER_ASH";
import { STAGE_SHAFT_TOKEN_PINCH } from "../stage-prop-geometry/STAGE_SHAFT_TOKEN_PINCH";
import { STAGE_TOKEN_NAMES } from "../stage-prop-geometry/STAGE_TOKEN_NAMES";
import { projectileFlight } from "../stage-prop-geometry/projectileFlight";

/**
 * An arrow or a crossbow bolt upright on its nock: a wooden shaft, with a steel
 * head on a bolt.
 */
export function declareProjectileShaft(
  kind: "arrow" | "bolt",
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeProjectile.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
> {
  const {
    length,
    diameter,
    headWidth,
    mass,
    head = 0,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeProjectile.Dimension, number>
  >;
  const headed: boolean = kind === "bolt";
  const pinched = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  return {
    id,
    name: STAGE_TOKEN_NAMES[kind],
    dimensions,
    parts: [
      {
        id: "shaft",
        color: "#b98d5b",
        surface: "wood",
        shape: {
          type: "cylinder",
          radius: diameter / 2,
          height: length - head,
        },
      },
      ...(headed
        ? ([
            {
              id: "head",
              color: "#55595f",
              density: PROJECTILE_STEEL_OVER_ASH,
              surface: "steel",
              shape: { type: "cylinder", radius: headWidth / 2, height: head },
            },
          ] as const)
        : []),
    ],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
      ...(headed
        ? ([
            {
              parent: { part: "shaft", align: { y: "max" } },
              child: { part: "head", align: { y: "min" } },
            },
          ] as const)
        : []),
    ],
    sites: [
      {
        id: "shaft",
        kind: "handle",
        symmetry: "round",
        at: { part: "shaft", facing: pinched },
        grip: "precision",
        aperture: diameter,
        length: length - head,
      },
      {
        // The fingers pinch the shaft just ahead of the nock to set it on a string.
        id: "nockGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: STAGE_SHAFT_TOKEN_PINCH },
          facing: pinched,
        },
        grip: "precision",
        aperture: diameter,
        length: STAGE_SHAFT_TOKEN_PINCH,
      },
      {
        id: "nock",
        kind: "socket",
        at: {
          part: "shaft",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "tip",
        kind: "surface",
        direction: "along",
        at: { part: headed ? "head" : "shaft", align: { y: "max" } },
      },
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: "metal",
      rests: "wood",
      ...projectileFlight(kind, undefined, diameter / 2),
    },
  };
}
