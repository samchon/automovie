import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageBayonet } from "../../models/weapons/AutoMovieArchetypeStageBayonet";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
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
  type Dimension = AutoMovieArchetypeStageBayonet.Dimension;
  const diameter = quantity<Dimension>("bore");
  const bore = scaled<Dimension>(0.5, diameter);
  const outside = sum<Dimension>(bore, wall);
  const outer = scaled<Dimension>(2, outside);
  const half = scaled<Dimension>(0.5, width);
  const left = scaled<Dimension>(-0.5, slot);
  const right = scaled<Dimension>(0.5, slot);
  const steel: string = colors.socket;
  // The socket's mouth, one crank behind the blade.
  const mouth = { part: null, offset: { z: scaled<Dimension>(-1, crank) } } as const;
  return {
    type: "model",
    location,
    id: id ?? "stageBayonet",
    name: "socket bayonet stage prop",
    draw: {
      family: "stageBayonet",
      units: { blade: "m", socket: "m", bore: "m" },
      fixed: { blade, socket },
      laws: { bore: scaled<Dimension>(2, sum<Dimension>(barrelRadius, gap)) },
    },
    parts: [
      // Four wall slabs stand for the open tube, so its bore stays clear for the muzzle.
      ...(["left", "right"] as const).map(
        (side) =>
          ({
            id: `socket-${side}`,
            color: steel,
            shape: { type: "box", width: wall, height: socket, depth: diameter },
          }) as const,
      ),
      {
        id: "socket-upper",
        color: steel,
        // Open at its lower end, where the stud comes in, and closed above.
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled<Dimension>(-1, outside), y: scaled<Dimension>(-1, socket) },
            { x: left, y: scaled<Dimension>(-1, socket) },
            { x: left, y: scaled<Dimension>(-1, slotEnd) },
            { x: right, y: scaled<Dimension>(-1, slotEnd) },
            { x: right, y: scaled<Dimension>(-1, socket) },
            { x: outside, y: scaled<Dimension>(-1, socket) },
            { x: outside, y: 0 },
            { x: scaled<Dimension>(-1, outside), y: 0 },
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
          depth: larger<Dimension>(wall, difference<Dimension>(crank, outside)),
        },
      },
      {
        id: "blade",
        color: colors.blade,
        shape: {
          type: "convex",
          points: [
            { x: scaled<Dimension>(-1, half), y: 0, z: scaled<Dimension>(-1, build.back) },
            { x: half, y: 0, z: scaled<Dimension>(-1, build.back) },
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
          ["right", { x: scaled<Dimension>(-1, bore) }, { x: "max" }],
          ["upper", { z: scaled<Dimension>(-1, bore) }, { z: "max" }],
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
          offset: { y: scaled<Dimension>(-0.5, socket), z: scaled<Dimension>(-1, crank) },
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
