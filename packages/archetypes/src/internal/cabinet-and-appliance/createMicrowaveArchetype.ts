import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetypeMicrowave } from "../../models/architecture/interior/AutoMovieArchetypeMicrowave";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { MICROWAVE_BUILD } from "./MICROWAVE_BUILD";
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
  Dimension
> {
  const {
    floor,
    side,
    door,
    gap,
    swing,
    bodyColor: white,
    darkColor: dark,
  } = { ...MICROWAVE_BUILD, ...params.build };
  const height = quantity<Dimension>("height");
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const cavityHeight = quantity<Dimension>("cavityHeight");
  const cavityWidth = quantity<Dimension>("cavityWidth");
  const cavityDepth = quantity<Dimension>("cavityDepth");
  // Roof, back and control panel take what floor, side, door and cavity leave.
  const roof = difference<Dimension>(difference(height, cavityHeight), floor);
  const oven = sum<Dimension>(side, cavityWidth);
  const shell = difference<Dimension>(depth, door);
  const left = scaled<Dimension>(-0.5, width);
  const right = scaled<Dimension>(0.5, width);
  const front = scaled<Dimension>(0.5, depth);
  const back = scaled<Dimension>(-0.5, depth);
  const cavityLeft = scaled<Dimension>(-0.5, cavityWidth);
  const cavityRight = scaled<Dimension>(0.5, cavityWidth);
  const cavityBack = scaled<Dimension>(-0.5, cavityDepth);
  const cavityFront = scaled<Dimension>(0.5, cavityDepth);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "appliance",
    name: "microwave",
    draw: drawAppliance("microwave", params, seed),
    parts: [
      {
        id: "bottom",
        shape: { type: "box", width: oven, height: floor, depth: shell },
        color: white,
      },
      {
        id: "roof",
        shape: { type: "box", width: oven, height: roof, depth: shell },
        color: white,
      },
      {
        id: "side",
        shape: { type: "box", width: side, height: cavityHeight, depth: shell },
        color: white,
      },
      {
        id: "back",
        shape: {
          type: "box",
          width: cavityWidth,
          height: cavityHeight,
          depth: difference(shell, cavityDepth),
        },
        color: white,
      },
      {
        id: "panel",
        shape: { type: "box", width: difference(width, oven), height, depth },
        color: dark,
      },
      {
        id: "door-leaf",
        // Its far edge swings past the panel's side.
        shape: { type: "box", width: difference(oven, gap), height, depth: door },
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
        parent: { part: "bottom", align: { x: "min", y: "min", z: "max" } },
        child: { part: "door-leaf", align: { x: "min", y: "min", z: "min" } },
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
        travel: swing,
        carries: ["door-leaf"],
        rides: null,
      },
    ],
    sites: touching([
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
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}

type Dimension = AutoMovieArchetypeAppliance.Dimension;
