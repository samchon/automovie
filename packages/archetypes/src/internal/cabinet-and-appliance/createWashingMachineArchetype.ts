import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../architecture/interior/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetypeWashingMachine } from "../../architecture/interior/AutoMovieArchetypeWashingMachine";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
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
  params: AutoMovieArchetypeWashingMachine.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWashingMachine.Affordance,
  AutoMovieArchetypeWashingMachine.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawAppliance("washingMachine", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareWashingMachine(dimensions.value, params.id),
  );
}

/**
 * A body with the drum and its lip open to the front, a round door across them
 * hinged on its `-X` edge, a handle at the door's free edge and the programme
 * dial on the panel's `+X` side.
 */
function declareWashingMachine(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeAppliance.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWashingMachine.Affordance,
  AutoMovieArchetypeAppliance.Dimension
> {
  const {
    height,
    width,
    depth,
    door: diameter,
    mass,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeAppliance.Dimension, number>
  >;
  const { white, dark, metal, door } = APPLIANCE_LOOK;
  const body: number = depth - door;
  const radius: number = diameter / 2;
  const centre: number = height - PANEL - radius;
  const free: number = radius - HANDLE.inset;
  const entry: number = body - LIP.depth;
  const front: readonly IAutoMovieModelOutlinePoint[] = [
    { x: -width / 2, y: -height / 2 },
    { x: width / 2, y: -height / 2 },
    { x: width / 2, y: height / 2 },
    { x: -width / 2, y: height / 2 },
  ];
  return {
    id,
    name: "washing machine",
    dimensions,
    parts: [
      {
        id: "body-back",
        shape: { type: "box", width, height, depth: entry - DRUM.depth },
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
                center: { x: 0, y: centre - height / 2 },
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
                center: { x: 0, y: centre - height / 2 },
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
          from: { part: null, offset: { y: centre, z: body } },
          to: { part: null, offset: { y: centre, z: depth } },
        },
        color: "#c9ccd1",
      },
      {
        id: "door-handle",
        shape: {
          type: "strut",
          radius: HANDLE.radius,
          from: {
            part: null,
            offset: {
              x: free,
              y: centre - HANDLE.length / 2,
              z: depth + HANDLE.radius,
            },
          },
          to: {
            part: null,
            offset: {
              x: free,
              y: centre + HANDLE.length / 2,
              z: depth + HANDLE.radius,
            },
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
            offset: { x: -0.1, y: -PANEL / 2 },
          },
          to: {
            part: "lip",
            align: { x: "max", y: "max", z: "max" },
            offset: { x: -0.1, y: -PANEL / 2, z: 0.03 },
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
        at: {
          part: null,
          offset: { x: -radius, y: centre, z: depth },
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
        at: {
          part: null,
          offset: { y: centre, z: body },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: LIP.clear,
        height: LIP.clear,
      },
      {
        id: "loadOpening",
        kind: "socket",
        at: { part: null, offset: { y: centre, z: body } },
      },
      {
        id: "drumEntry",
        kind: "socket",
        at: { part: null, offset: { y: centre, z: entry } },
      },
      {
        id: "drumSeat",
        kind: "socket",
        at: { part: null, offset: { y: centre - DRUM.floor, z: entry } },
      },
      {
        id: "top",
        kind: "stack-top",
        at: { part: null, offset: { y: height, z: depth / 2 } },
        extent: [
          { x: -width / 2, y: 0, z: -depth / 2 },
          { x: width / 2, y: 0, z: -depth / 2 },
          { x: width / 2, y: 0, z: depth / 2 },
          { x: -width / 2, y: 0, z: depth / 2 },
        ],
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
