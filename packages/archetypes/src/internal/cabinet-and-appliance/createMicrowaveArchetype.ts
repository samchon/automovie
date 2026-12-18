import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetypeMicrowave } from "../../models/architecture/interior/AutoMovieArchetypeMicrowave";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";
import { drawAppliance } from "./drawAppliance";

/**
 * A countertop microwave with a cavity floor, a top support and a left-hinged
 * door.
 */
export function createMicrowaveArchetype(
  params: AutoMovieArchetypeMicrowave.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeMicrowave.Affordance,
  AutoMovieArchetypeMicrowave.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawAppliance("microwave", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareMicrowave(dimensions.value, params.id),
  );
}

/**
 * Walls round the maker's cavity, which lies on the `-X` side behind the door,
 * with the control panel on the `+X` side.
 *
 * The top, the bottom and the side wall share one thickness, and so do the door
 * and the back. The maker gives no opening angle, so the hinge states no travel.
 */
function declareMicrowave(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeAppliance.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrowave.Affordance,
  AutoMovieArchetypeAppliance.Dimension
> {
  const { height, width, depth, cavityHeight, cavityWidth, cavityDepth, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeAppliance.Dimension, number>
    >;
  const { white, dark } = APPLIANCE_LOOK;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      { height, width, depth, cavityHeight, cavityWidth, cavityDepth },
    );
  const wall: number = law([
    { factor: 0.5, powers: { height: 1 } },
    { factor: -0.5, powers: { cavityHeight: 1 } },
  ]);
  const door: number = law([
    { factor: 0.5, powers: { depth: 1 } },
    { factor: -0.5, powers: { cavityDepth: 1 } },
  ]);
  // The wall and the cavity together: the width of the door's side.
  const oven: number = law([
    { factor: 0.5, powers: { height: 1 } },
    { factor: -0.5, powers: { cavityHeight: 1 } },
    { factor: 1, powers: { cavityWidth: 1 } },
  ]);
  const shell: number = law([
    { factor: 0.5, powers: { depth: 1 } },
    { factor: 0.5, powers: { cavityDepth: 1 } },
  ]);
  const panel: number = law([
    { factor: 1, powers: { width: 1 } },
    { factor: -0.5, powers: { height: 1 } },
    { factor: 0.5, powers: { cavityHeight: 1 } },
    { factor: -1, powers: { cavityWidth: 1 } },
  ]);
  const left: number = law([{ factor: -0.5, powers: { width: 1 } }]);
  const right: number = law([{ factor: 0.5, powers: { width: 1 } }]);
  const front: number = law([{ factor: 0.5, powers: { depth: 1 } }]);
  const back: number = law([{ factor: -0.5, powers: { depth: 1 } }]);
  const cavityLeft: number = law([
    { factor: -0.5, powers: { cavityWidth: 1 } },
  ]);
  const cavityRight: number = law([
    { factor: 0.5, powers: { cavityWidth: 1 } },
  ]);
  const cavityBack: number = law([
    { factor: -0.5, powers: { cavityDepth: 1 } },
  ]);
  const cavityFront: number = law([
    { factor: 0.5, powers: { cavityDepth: 1 } },
  ]);
  return {
    id,
    name: "microwave",
    dimensions,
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
