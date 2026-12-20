import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";
import { FIRE_RING_SEGMENTS } from "./FIRE_RING_SEGMENTS";
import type { IFireRingChoices } from "./IFireRingChoices";

/**
 * A wall of flat plates whose outer faces touch the outside circle, the middle
 * of one of them toward `+Z`.
 */
export function declareFireRing(
  draw: IAutoMovieModelDraw<
    AutoMovieArchetypeFireRing.Dimension,
    IFireRingChoices
  >,
  params: AutoMovieArchetypeFireRing.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFireRing.Affordance,
  AutoMovieArchetypeFireRing.Dimension
> {
  const diameter = { dimension: "diameter" } as const;
  const height = { dimension: "height" } as const;
  const wall = { dimension: "wall" } as const;
  const mass = { dimension: "mass" } as const;
  const outer = { operator: "*", left: 0.5, right: diameter } as const;
  const inner = { operator: "-", left: outer, right: wall } as const;
  /** Half a plate's share of the circle: fixed by how it is drawn. */
  const turn: number = 180 / FIRE_RING_SEGMENTS;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "fireRing",
    name: "fire ring",
    draw,
    parts: [
      {
        id: "plate",
        color: "#3a3a3a",
        surface: "steel",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer, inner },
            { y: height, outer, inner },
          ],
          segments: FIRE_RING_SEGMENTS,
          arc: { from: turn, to: turn + 360 },
          radii: "face",
        },
      },
    ],
    connections: [{ parent: { part: null }, child: { part: "plate" } }],
    sites: [
      {
        id: "rim",
        kind: "ledge",
        direction: "normal",
        at: {
          part: "plate",
          align: { y: "max", z: "max" },
          offset: {
            z: { operator: "*", left: -0.5, right: wall },
          },
        },
      },
      {
        id: "fire",
        kind: "socket",
        direction: "along",
        at: { part: null },
      },
    ],
    physics: { mass, material: "steel" },
  };
}
