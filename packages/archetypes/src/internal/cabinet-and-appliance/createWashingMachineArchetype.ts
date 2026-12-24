import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetypeWashingMachine } from "../../models/architecture/interior/AutoMovieArchetypeWashingMachine";
import { touching } from "../contact-surfaces/touching";
import { WASHER_BUILD } from "./WASHER_BUILD";
import { drawAppliance } from "./drawAppliance";

/** The flat sides of the drum; one lies underneath and carries a bundle. */
const SIDES: number = 8;

/** A regular polygon's corner, from its axis, over the way square to a side. */
const CORNER: number = 1 / Math.cos(Math.PI / SIDES);

/** Straight sides of the round walls of the tub and of the lip. */
const ROUND: number = 48;

/**
 * A front-loading washing machine with a hinged round door, a hollow drum that
 * turns in its tub and a worktop.
 */
export function createWashingMachineArchetype(
  params: AutoMovieArchetypeWashingMachine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWashingMachine.Affordance,
  AutoMovieArchetypeAppliance.Dimension
> {
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const {
    panel,
    door,
    swing,
    lip,
    sheet,
    gap,
    shaft,
    handle,
    dial,
    bodyColor: white,
    darkColor: dark,
    metalColor: metal,
    ringColor,
  } = {
    ...WASHER_BUILD,
    ...params.build,
  };
  const diameter = { dimension: "door" } as const;
  const half = (dimension: "height" | "width" | "depth", side: number) =>
    ({ operator: "*", left: 0.5 * side, right: { dimension } } as const);
  const radius = { operator: "/", left: diameter, right: 2 } as const;
  const free = { operator: "-", left: radius, right: handle.inset } as const;
  const drumFlat = { dimension: "drumFlat" } as const;
  const drumDepth = { dimension: "drumDepth" } as const;
  const lipRadius = { dimension: "lipRadius" } as const;
  const clear = { operator: "*", left: 2, right: lipRadius } as const;
  // The drum with its back and the room before and behind it.
  const well = { operator: "+", left: drumDepth, right: sheet + 2 * gap } as const;
  const back = {
    operator: "-",
    left: { operator: "-", left: depth, right: door + lip },
    right: well,
  } as const;
  const inside = { operator: "*", left: CORNER, right: drumFlat } as const;
  const shell = {
    operator: "*",
    left: CORNER,
    right: { operator: "+", left: drumFlat, right: sheet },
  } as const;
  const tub = { operator: "+", left: shell, right: gap } as const;
  const hole = { operator: "-", left: { operator: "-", left: half("height", 1), right: radius }, right: panel } as const;
  const seat = { operator: "-", left: hole, right: drumFlat } as const;
  const grip = handle.length / 2;
  // The dial's root on the panel, halfway up it.
  const knob = {
    part: "lip",
    align: { x: "max", y: "max", z: "max" },
  } as const;
  // The lip's opening, round the hole's centre, at its front and back faces.
  const mouth = { part: "lip", align: { z: "max" }, offset: { y: hole } } as const;
  const entry = { part: "lip", align: { z: "min" }, offset: { y: hole } } as const;
  // The door's front face, its centre on the opening's axis.
  const face = { part: "door-ring", align: { y: "max" }, axes: "model" } as const;
  const left = half("width", -1);
  const right = half("width", 1);
  const front: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, AutoMovieArchetypeAppliance.Dimension>[] = [
    { x: left, y: half("height", -1) },
    { x: right, y: half("height", -1) },
    { x: right, y: half("height", 1) },
    { x: left, y: half("height", 1) },
  ];
  // A flat lies underneath at rest, which carries a folded bundle.
  const octagon = (
    corner: typeof inside | typeof shell,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, AutoMovieArchetypeAppliance.Dimension>[] => [
    {
      center: { x: 0, y: 0 },
      radii: { x: corner, y: corner },
      from: 180 / SIDES,
      to: 360 + 180 / SIDES,
      segments: SIDES,
    },
  ];
  const rear = half("depth", -1);
  const forward = half("depth", 1);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "appliance",
    name: "washing machine",
    draw: drawAppliance("washingMachine", params, seed),
    parts: [
      {
        id: "body-back",
        shape: { type: "box", width, height, depth: back },
        color: white,
      },
      {
        id: "tub",
        shape: {
          type: "extrusion",
          outer: front,
          holes: [
            [
              {
                center: { x: 0, y: hole },
                radii: { x: tub, y: tub },
                from: 0,
                to: 360,
                segments: ROUND,
              },
            ],
          ],
          depth: well,
        },
        color: white,
      },
      {
        id: "drum",
        shape: {
          type: "extrusion",
          outer: octagon(shell),
          holes: [octagon(inside)],
          depth: drumDepth,
        },
        color: metal,
      },
      {
        id: "drum-back",
        shape: {
          type: "extrusion",
          outer: octagon(shell),
          depth: sheet,
        },
        color: metal,
      },
      {
        id: "drum-shaft",
        shape: {
          type: "strut",
          radius: shaft,
          from: { part: "drum-back", align: { z: "min" } },
          to: {
            part: "drum-back",
            align: { z: "min" },
            offset: { z: -gap },
          },
        },
        color: metal,
      },
      {
        id: "lip",
        shape: {
          type: "extrusion",
          outer: front,
          holes: [
            [
              {
                center: { x: 0, y: hole },
                radii: { x: lipRadius, y: lipRadius },
                from: 0,
                to: 360,
                segments: ROUND,
              },
            ],
          ],
          depth: lip,
        },
        color: white,
      },
      {
        id: "door-ring",
        shape: {
          type: "strut",
          radius,
          from: mouth,
          to: { ...mouth, offset: { y: hole, z: door } },
        },
        color: ringColor,
      },
      {
        id: "door-handle",
        shape: {
          type: "strut",
          radius: handle.radius,
          // Upright at the door's free edge, standing proud of its face.
          from: {
            ...face,
            offset: { x: free, y: -grip, z: handle.radius },
          },
          to: {
            ...face,
            offset: { x: free, y: grip, z: handle.radius },
          },
        },
        color: dark,
      },
      {
        id: "dial",
        shape: {
          type: "strut",
          radius: dial.radius,
          from: { ...knob, offset: { x: -dial.inset, y: -panel / 2 } },
          to: {
            ...knob,
            offset: { x: -dial.inset, y: -panel / 2, z: dial.length },
          },
        },
        color: metal,
      },
      {
        // The pointer on the dial's face, up at rest.
        id: "dial-mark",
        shape: {
          type: "box",
          width: dial.radius / 6,
          height: dial.radius,
          depth: 0.001,
        },
        color: dark,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "body-back", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "body-back", align: { z: "max" } },
        child: { part: "tub", align: { z: "min" } },
      },
      {
        parent: { part: "tub", align: { z: "max" } },
        child: { part: "lip", align: { z: "min" } },
      },
      {
        parent: { ...entry, offset: { y: hole, z: -gap } },
        child: { part: "drum", align: { z: "max" } },
      },
      {
        parent: {
          ...knob,
          offset: {
            x: -dial.inset,
            y: (dial.radius - panel) / 2,
            z: dial.length,
          },
        },
        child: { part: "dial-mark", align: { z: "min" } },
      },
      {
        parent: { part: "drum", align: { z: "min" } },
        child: { part: "drum-back", align: { z: "max" } },
      },
    ],
    joints: [
      {
        id: "door",
        kind: "hinge",
        // On the door's `-X` edge at its front face, a door's thickness
        // ahead of the opening.
        at: {
          ...mouth,
          offset: { x: { operator: "*", left: -1, right: radius }, y: hole, z: door },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        carries: ["door-ring", "door-handle"],
        travel: swing,
      },
      {
        id: "dial",
        kind: "knob",
        at: {
          ...knob,
          offset: { x: -dial.inset, y: -panel / 2, z: dial.length },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: dial.turn,
        reverse: dial.turn,
        carries: ["dial", "dial-mark"],
        rides: null,
      },
      {
        // The motor turns it either way without end.
        id: "drum",
        kind: "crank",
        at: {
          ...entry,
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: drumFlat,
        carries: ["drum", "drum-back", "drum-shaft"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "doorHandle",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "door-handle",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        length: handle.length,
        aperture: 2 * handle.radius,
      },
      {
        id: "drumAperture",
        kind: "aperture",
        at: { ...mouth, facing: { out: { x: 0, y: 0, z: 1 } } },
        width: clear,
        height: clear,
      },
      {
        id: "loadOpening",
        kind: "socket",
        at: mouth,
      },
      {
        id: "drumEntry",
        kind: "socket",
        at: entry,
      },
      {
        id: "drumSeat",
        kind: "socket",
        // On the drum's floor, below the opening's centre. It stays there while
        // the drum turns.
        at: { ...entry, offset: { y: seat, z: -gap } },
      },
      {
        id: "top",
        kind: "stack-top",
        at: { part: null, offset: { y: height, z: forward } },
        extent: [
          { x: left, y: 0, z: rear },
          { x: right, y: 0, z: rear },
          { x: right, y: 0, z: forward },
          { x: left, y: 0, z: forward },
        ],
      },
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
