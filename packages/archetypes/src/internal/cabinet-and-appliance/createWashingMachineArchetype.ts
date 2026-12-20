import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetypeWashingMachine } from "../../models/architecture/interior/AutoMovieArchetypeWashingMachine";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";
import { drawAppliance } from "./drawAppliance";

/** The control panel above the door, an estimate, metres. */
const PANEL: number = 0.15;

/**
 * The door's opening, degrees: the WAN28255GB's "160 degree opening" on Bosch's
 * sheet
 * (https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN28255GB.pdf).
 */
const SWING: number = 160;

/**
 * The drum: an octagon standing on a flat, which gives a folded bundle a
 * support. Its corner radius, and its floor below its axis, are coarse
 * estimates in metres; its depth holds the 65 litres of the same sheet.
 */
const DRUM = { radius: 0.22, floor: 0.20325, depth: 0.4748 } as const;

/**
 * The rubber lip's twelve-sided opening, near the 300 mm porthole of the related
 * WAN282X0GB
 * (https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN282X0GB.pdf): its
 * corner radius, its clear width between flats and its depth, metres.
 */
const LIP = { radius: 0.15, clear: 0.28978, depth: 0.03 } as const;

/** The door handle's length, radius and place from the door's edge, metres. */
const HANDLE = { length: 0.1, radius: 0.01, inset: 0.04 } as const;

/**
 * A front-loading washing machine with a hinged round door, a physically hollow
 * drum and a worktop.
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
  const { white, dark, metal, door } = APPLIANCE_LOOK;
  const diameter = { dimension: "door" } as const;
  const half = (dimension: "height" | "width" | "depth", side: number) =>
    ({ operator: "*", left: 0.5 * side, right: { dimension } } as const);
  const radius = { operator: "/", left: diameter, right: 2 } as const;
  const free = { operator: "-", left: radius, right: HANDLE.inset } as const;
  const back = { operator: "-", left: depth, right: door + LIP.depth + DRUM.depth } as const;
  const hole = { operator: "-", left: { operator: "-", left: half("height", 1), right: radius }, right: PANEL } as const;
  const seat = { operator: "-", left: hole, right: DRUM.floor } as const;
  const grip = HANDLE.length / 2;
  const dial = PANEL / 2;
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
        id: "drum",
        shape: {
          type: "extrusion",
          outer: front,
          holes: [
            [
              {
                center: { x: 0, y: hole },
                radii: { x: DRUM.radius, y: DRUM.radius },
                from: 22.5,
                to: 382.5,
                segments: 8,
              },
            ],
          ],
          depth: DRUM.depth,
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
                radii: { x: LIP.radius, y: LIP.radius },
                from: 15,
                to: 375,
                segments: 12,
              },
            ],
          ],
          depth: LIP.depth,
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
        color: "#c9ccd1",
      },
      {
        id: "door-handle",
        shape: {
          type: "strut",
          radius: HANDLE.radius,
          // Upright at the door's free edge, standing proud of its face.
          from: {
            ...face,
            offset: { x: free, y: -grip, z: HANDLE.radius },
          },
          to: {
            ...face,
            offset: { x: free, y: grip, z: HANDLE.radius },
          },
        },
        color: dark,
      },
      {
        id: "dial",
        shape: {
          type: "strut",
          radius: 0.03,
          from: {
            part: "lip",
            align: { x: "max", y: "max", z: "max" },
            offset: { x: -0.1, y: -dial },
          },
          to: {
            part: "lip",
            align: { x: "max", y: "max", z: "max" },
            offset: { x: -0.1, y: -dial, z: 0.03 },
          },
        },
        color: metal,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "body-back", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "body-back", align: { z: "max" } },
        child: { part: "drum", align: { z: "min" } },
      },
      {
        parent: { part: "drum", align: { z: "max" } },
        child: { part: "lip", align: { z: "min" } },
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
        travel: SWING,
      },
    ],
    sites: [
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
        length: HANDLE.length,
        aperture: 2 * HANDLE.radius,
      },
      {
        id: "drumAperture",
        kind: "aperture",
        at: { ...mouth, facing: { out: { x: 0, y: 0, z: 1 } } },
        width: LIP.clear,
        height: LIP.clear,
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
        // On the drum's floor, below the opening's centre.
        at: { ...entry, offset: { y: seat } },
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
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
