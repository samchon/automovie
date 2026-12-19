import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetypeWashingMachine } from "../../models/architecture/interior/AutoMovieArchetypeWashingMachine";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { HALF } from "../model-laws/HALF";
import { TWICE } from "../model-laws/TWICE";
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
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      { height, width, depth, diameter },
    );
  const half = (of: "height" | "width" | "depth", side: number) =>
    law([{ factor: 0.5 * side, powers: { [of]: 1 } }]);
  const radius: number = law([{ factor: 0.5, powers: { diameter: 1 } }]);
  const free: number = law([
    { factor: 0.5, powers: { diameter: 1 } },
    { factor: -HANDLE.inset },
  ]);
  const back: number = law([
    { factor: 1, powers: { depth: 1 } },
    { factor: -door - LIP.depth - DRUM.depth },
  ]);
  // The door's centre from the middle of the front.
  const hole: number = law([
    { factor: 0.5, powers: { height: 1 } },
    { factor: -0.5, powers: { diameter: 1 } },
    { factor: -PANEL },
  ]);
  const seat: number = law([
    { factor: 0.5, powers: { height: 1 } },
    { factor: -0.5, powers: { diameter: 1 } },
    { factor: -PANEL - DRUM.floor },
  ]);
  const grip: number = AutoMovieCoreModelCompiler.derive(HALF, {
    a: HANDLE.length,
  });
  const dial: number = AutoMovieCoreModelCompiler.derive(HALF, { a: PANEL });
  // The lip's opening, round the hole's centre, at its front and back faces.
  const mouth = { part: "lip", align: { z: "max" }, offset: { y: hole } } as const;
  const entry = { part: "lip", align: { z: "min" }, offset: { y: hole } } as const;
  // The door's front face, its centre on the opening's axis.
  const face = { part: "door-ring", align: { y: "max" }, axes: "model" } as const;
  const left: number = half("width", -1);
  const right: number = half("width", 1);
  const front: readonly IAutoMovieModelOutlinePoint[] = [
    { x: left, y: half("height", -1) },
    { x: right, y: half("height", -1) },
    { x: right, y: half("height", 1) },
    { x: left, y: half("height", 1) },
  ];
  const rear: number = half("depth", -1);
  const forward: number = half("depth", 1);
  return {
    id,
    name: "washing machine",
    dimensions,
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
          offset: { x: -radius, y: hole, z: door },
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
        aperture: AutoMovieCoreModelCompiler.derive(TWICE, { a: HANDLE.radius }),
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
