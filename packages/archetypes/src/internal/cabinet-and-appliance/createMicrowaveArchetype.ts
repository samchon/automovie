import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetypeMicrowave } from "../../models/architecture/interior/AutoMovieArchetypeMicrowave";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";
import { drawAppliance } from "./drawAppliance";

/**
 * A countertop microwave with a cavity floor, a top support and a left-hinged
 * door.
 */
export function createMicrowaveArchetype(
  params: AutoMovieArchetypeMicrowave.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrowave.Affordance,
  AutoMovieArchetypeAppliance.Dimension
> {
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const cavityHeight = { dimension: "cavityHeight" } as const;
  const cavityWidth = { dimension: "cavityWidth" } as const;
  const cavityDepth = { dimension: "cavityDepth" } as const;
  const mass = { dimension: "mass" } as const;
  const { white, dark } = APPLIANCE_LOOK;
  const wall = { operator: "/", left: { operator: "-", left: height, right: cavityHeight }, right: 2 } as const;
  const door = { operator: "/", left: { operator: "-", left: depth, right: cavityDepth }, right: 2 } as const;
  const oven = { operator: "+", left: wall, right: cavityWidth } as const;
  const shell = { operator: "-", left: depth, right: door } as const;
  const panel = { operator: "-", left: width, right: oven } as const;
  const left = { operator: "*", left: -0.5, right: width } as const;
  const right = { operator: "*", left: 0.5, right: width } as const;
  const front = { operator: "*", left: 0.5, right: depth } as const;
  const back = { operator: "*", left: -0.5, right: depth } as const;
  const cavityLeft = { operator: "*", left: -0.5, right: cavityWidth } as const;
  const cavityRight = { operator: "*", left: 0.5, right: cavityWidth } as const;
  const cavityBack = { operator: "*", left: -0.5, right: cavityDepth } as const;
  const cavityFront = { operator: "*", left: 0.5, right: cavityDepth } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "appliance",
    name: "microwave",
    draw: drawAppliance("microwave", params, seed),
    parts: [
      {
        id: "bottom",
        shape: { type: "box", width: oven, height: wall, depth: shell },
        color: white,
      },
      {
        id: "roof",
        shape: { type: "box", width: oven, height: wall, depth: shell },
        color: white,
      },
      {
        id: "side",
        shape: { type: "box", width: wall, height: cavityHeight, depth: shell },
        color: white,
      },
      {
        id: "back",
        shape: {
          type: "box",
          width: cavityWidth,
          height: cavityHeight,
          depth: door,
        },
        color: white,
      },
      {
        id: "panel",
        shape: { type: "box", width: panel, height, depth },
        color: dark,
      },
      {
        id: "door-leaf",
        shape: { type: "box", width: oven, height, depth: door },
        color: dark,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { x: left } },
        child: { part: "bottom", align: { x: "min", y: "min", z: "min" } },
      },
      {
        parent: { part: "bottom", align: { x: "min", y: "max" } },
        child: { part: "side", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "side", align: { x: "min", y: "max" } },
        child: { part: "roof", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "side", align: { x: "max", z: "min" } },
        child: { part: "back", align: { x: "min", z: "min" } },
      },
      {
        parent: { part: "bottom", align: { x: "max", y: "min", z: "min" } },
        child: { part: "panel", align: { x: "min", y: "min", z: "min" } },
      },
      {
        parent: { part: "bottom", align: { y: "min", z: "max" } },
        child: { part: "door-leaf", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      {
        id: "door",
        kind: "hinge",
        at: {
          part: "door-leaf",
          align: { x: "min", z: "max" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        carries: ["door-leaf"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "floor",
        kind: "stack-top",
        at: {
          part: "bottom",
          align: { x: "max", y: "max", z: "max" },
          offset: { x: cavityLeft, z: cavityBack },
        },
        extent: [
          { x: cavityLeft, y: 0, z: cavityBack },
          { x: cavityRight, y: 0, z: cavityBack },
          { x: cavityRight, y: 0, z: cavityFront },
          { x: cavityLeft, y: 0, z: cavityFront },
        ],
      },
      {
        id: "top",
        kind: "stack-top",
        at: { part: null, offset: { y: height, z: front } },
        extent: [
          { x: left, y: 0, z: back },
          { x: right, y: 0, z: back },
          { x: right, y: 0, z: front },
          { x: left, y: 0, z: front },
        ],
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
