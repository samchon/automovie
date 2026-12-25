import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageBayonet } from "../../models/weapons/AutoMovieArchetypeStageBayonet";
import { touching } from "../contact-surfaces/touching";

/**
 * A socket bayonet for a musket whose barrel has a given radius: the blade up
 * from its shoulder at the origin, and the socket one crank behind it, bored a
 * gap wider than the barrel. The socket's upper wall is slotted from its lower
 * end for the stud on the barrel.
 */
export function declareSocketBayonet(
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  barrelRadius: number,
  build: Readonly<AutoMovieArchetypeStageBayonet.IBuild>,
  colors: Readonly<Record<AutoMovieArchetypeStageBayonet.Colored, string>>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageBayonet.Affordance,
  AutoMovieArchetypeStageBayonet.Dimension
> {
  const { blade, socket, crank, width, wall, gap, slot, slotEnd } = build;
  const bore: number = barrelRadius + gap;
  const outer: number = 2 * bore + 2 * wall;
  const half: number = 0.5 * width;
  const steel: string = colors.socket;
  // The socket's mouth, one crank behind the blade.
  const mouth = { part: null, offset: { z: -crank } } as const;
  return {
    type: "model",
    location,
    id: id ?? "stageBayonet",
    name: "socket bayonet stage prop",
    draw: {
      family: "stageBayonet",
      units: { blade: "m", socket: "m", bore: "m" },
      fixed: { blade, socket, bore: 2 * bore },
    },
    parts: [
      // Four wall slabs stand for the open tube, so its bore stays clear for the muzzle.
      ...(["left", "right"] as const).map(
        (side) =>
          ({
            id: `socket-${side}`,
            color: steel,
            shape: { type: "box", width: wall, height: socket, depth: 2 * bore },
          }) as const,
      ),
      {
        id: "socket-upper",
        color: steel,
        // Open at its lower end, where the stud comes in, and closed above.
        shape: {
          type: "extrusion",
          outer: [
            { x: -0.5 * outer, y: -socket },
            { x: -0.5 * slot, y: -socket },
            { x: -0.5 * slot, y: -slotEnd },
            { x: 0.5 * slot, y: -slotEnd },
            { x: 0.5 * slot, y: -socket },
            { x: 0.5 * outer, y: -socket },
            { x: 0.5 * outer, y: 0 },
            { x: -0.5 * outer, y: 0 },
          ],
          depth: wall,
        },
      },
      {
        id: "socket-lower",
        color: steel,
        shape: { type: "box", width: outer, height: socket, depth: wall },
      },
      {
        id: "crank",
        color: steel,
        // From the socket's outside, so that the muzzle comes up to its mouth.
        shape: {
          type: "box",
          width: half,
          height: build.crankHeight,
          depth: Math.max(wall, crank - bore - wall),
        },
      },
      {
        id: "blade",
        color: colors.blade,
        shape: {
          type: "convex",
          points: [
            { x: -half, y: 0, z: -build.back },
            { x: half, y: 0, z: -build.back },
            { x: 0, y: 0, z: build.ridge },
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
    sites: touching([
      {
        id: "mount",
        at: mouth,
      },
      {
        id: "grip",
        symmetry: "round",
        at: {
          ...mouth,
          offset: { y: -0.5 * socket, z: -crank },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: outer,
        length: socket,
      },
      {
        id: "tip",
        at: { part: "blade", align: { y: "max" } },
      },
    ]),
    physics: { mass: build.mass, material: "foam" },
  };
}
