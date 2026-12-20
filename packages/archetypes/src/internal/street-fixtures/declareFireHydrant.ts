import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import type { AutoMovieArchetypeFireHydrant } from "../../models/architecture/structure/AutoMovieArchetypeFireHydrant";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { FIRE_HYDRANT_BORES } from "./FIRE_HYDRANT_BORES";

/**
 * A barrel under its operating nut, with the pumper nozzle toward `+Z` and a
 * hose nozzle to either side, all three from the barrel's axis.
 */
export function declareFireHydrant(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStreetFixture.Dimension>,
  params: { location: IAutoMovieCompilerLocation; id?: string },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFireHydrant.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const nozzleHeight = { dimension: "nozzleHeight" } as const;
  const pumperReach = { dimension: "pumperReach" } as const;
  const hoseReach = { dimension: "hoseReach" } as const;
  const mass = { dimension: "mass" } as const;
  const { pumper, hose, nut } = FIRE_HYDRANT_BORES;
  const red: string = "#c8102e";
  const axis = { part: null, offset: { y: nozzleHeight } } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "hydrant",
    name: "fire hydrant",
    draw,
    parts: [
      {
        id: "barrel",
        color: red,
        shape: {
          type: "cylinder",
          radius: { operator: "*", left: 0.5, right: diameter },
          // Up to the operating nut.
          height: { operator: "-", left: height, right: nut },
        },
      },
      {
        id: "nut",
        color: "#8a8d91",
        shape: { type: "cylinder", radius: nut / 2, height: nut },
      },
      {
        id: "pumper",
        color: red,
        shape: {
          type: "strut",
          radius: pumper / 2,
          from: { ...axis, reach: { z: { operator: "*", left: 0.5, right: diameter } } },
          to: { ...axis, reach: { z: pumperReach } },
        },
      },
      {
        id: "hose-left",
        color: red,
        shape: {
          type: "strut",
          radius: hose / 2,
          from: { ...axis, reach: { x: { operator: "*", left: 0.5, right: diameter } } },
          to: { ...axis, reach: { x: hoseReach } },
        },
      },
      {
        id: "hose-right",
        color: red,
        shape: {
          type: "strut",
          radius: hose / 2,
          from: { ...axis, reach: { x: { operator: "*", left: -0.5, right: diameter } } },
          to: {
            ...axis,
            reach: {
              x: { operator: "*", left: -1, right: hoseReach },
            },
          },
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "barrel", align: { y: "min" } },
      },
      {
        parent: { part: "barrel", align: { y: "max" } },
        child: { part: "nut", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "nut",
        kind: "knob",
        at: { part: "nut", align: { y: "max" } },
        carries: [],
      },
    ],
    sites: [
      {
        id: "pumper",
        kind: "socket",
        at: {
          part: "pumper",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "hoseLeft",
        kind: "socket",
        at: {
          part: "hose-left",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "hoseRight",
        kind: "socket",
        at: {
          part: "hose-right",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
