import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageBayonet } from "../../models/weapons/AutoMovieArchetypeStageBayonet";
import { combine } from "../model-laws/combine";
import { STAGE_BAYONET_ESTIMATES } from "../stage-prop-geometry/STAGE_BAYONET_ESTIMATES";
import { STAGE_BAYONET_MASS } from "../stage-prop-geometry/STAGE_BAYONET_MASS";
import { LONG_GUN_BARREL_RADIUS } from "./LONG_GUN_BARREL_RADIUS";

/**
 * A socket bayonet for the musket of `AutoMovieArchetypeLongGun`: the blade up
 * from its shoulder at the origin, and the socket one crank behind it, bored a
 * gap wider than the barrel.
 */
export function declareSocketBayonet(
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageBayonet.Affordance,
  AutoMovieArchetypeStageBayonet.Dimension
> {
  const { blade, socket, crank, width, wall, gap } = STAGE_BAYONET_ESTIMATES;
  const bore: number = combine([1, LONG_GUN_BARREL_RADIUS], [1, gap]);
  const outer: number = combine([2, bore], [2, wall]);
  const half: number = combine([0.5, width]);
  const steel: string = "#8d9096";
  // The crank's rear end, where the socket's mouth opens.
  const mouth = { part: "crank", align: { y: "max", z: "min" } } as const;
  return {
    id,
    name: "socket bayonet stage prop",
    dimensions: {
      family: "stageBayonet",
      units: { blade: "m", socket: "m", bore: "m" },
      values: { blade, socket, bore: combine([2, bore]) },
      choices: {},
      bands: {},
      figures: {},
    },
    parts: [
      // Four wall slabs stand for the open tube, so its bore stays clear for the muzzle.
      ...(["left", "right"] as const).map(
        (side) =>
          ({
            id: `socket-${side}`,
            color: steel,
            shape: { type: "box", width: wall, height: socket, depth: outer },
          }) as const,
      ),
      ...(["upper", "lower"] as const).map(
        (side) =>
          ({
            id: `socket-${side}`,
            color: steel,
            shape: { type: "box", width: outer, height: socket, depth: wall },
          }) as const,
      ),
      {
        id: "crank",
        color: steel,
        shape: { type: "box", width: half, height: 0.02, depth: crank },
      },
      {
        id: "blade",
        color: "#c4c7cc",
        shape: {
          type: "convex",
          points: [
            { x: -half, y: 0, z: -0.003 },
            { x: half, y: 0, z: -0.003 },
            { x: 0, y: 0, z: 0.006 },
            { x: 0, y: blade, z: 0 },
          ],
        },
      },
    ],
    connections: [
      ...(
        [
          ["left", { x: bore }, { x: "min" }],
          ["right", { x: -bore }, { x: "max" }],
          ["upper", { z: -bore }, { z: "max" }],
          ["lower", { z: bore }, { z: "min" }],
        ] as const
      ).map(
        ([side, reach, inner]) =>
          ({
            parent: { ...mouth, reach },
            child: { part: `socket-${side}`, align: { ...inner, y: "max" } },
          }) as const,
      ),
      {
        parent: { part: null },
        child: { part: "crank", align: { y: "max", z: "max" } },
      },
    ],
    sites: [
      {
        id: "socket",
        kind: "socket",
        at: mouth,
      },
      {
        id: "handle",
        kind: "handle",
        symmetry: "round",
        at: {
          ...mouth,
          offset: { y: combine([-0.5, socket]) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: outer,
        length: socket,
      },
      {
        id: "tip",
        kind: "surface",
        direction: "along",
        at: { part: "blade", align: { y: "max" } },
      },
    ],
    physics: { mass: STAGE_BAYONET_MASS, material: "foam" },
  };
}
