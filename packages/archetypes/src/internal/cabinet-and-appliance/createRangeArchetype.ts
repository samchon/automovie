import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../architecture/interior/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetypeRange } from "../../architecture/interior/AutoMovieArchetypeRange";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";
import { drawAppliance } from "./drawAppliance";

/** The drawn plinth and control fascia, estimates, metres. */
const PLINTH: number = 0.1;
const FASCIA: number = 0.1;

/** A zone disc's thickness, its top flush with the hob, metres. */
const DISC: number = 0.004;

/**
 * The hob's four zones, front left, front right, back left and back right, and
 * the knob under each along the fascia as a share of its width. Diameters in
 * metres, as the Bosch PKF675FP2E hob gives them
 * (https://bosch-home.com/za/en/mkt-product/PKF675FP2E).
 */
const ZONES = [
  { k: 1, diameter: 0.145, x: -1 / 4, z: 1 / 4, knob: -0.3 },
  { k: 2, diameter: 0.145, x: 1 / 4, z: 1 / 4, knob: -0.1 },
  { k: 3, diameter: 0.18, x: -1 / 4, z: -1 / 4, knob: 0.1 },
  { k: 4, diameter: 0.21, x: 1 / 4, z: -1 / 4, knob: 0.3 },
] as const;

/** A freestanding range with a cooktop and four pan landing surfaces. */
export function createRangeArchetype(
  params: AutoMovieArchetypeRange.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRange.Affordance,
  AutoMovieArchetypeRange.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawAppliance("cooker", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareRange(dimensions.value, params.id));
}

/**
 * A body behind an oven door on its plinth and a fascia above it. The oven door,
 * its handle and the knobs are drawn but are no contacts, since no source read
 * places them or gives their travel.
 */
function declareRange(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeAppliance.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRange.Affordance,
  AutoMovieArchetypeAppliance.Dimension
> {
  const { height, width, depth, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeAppliance.Dimension, number>
  >;
  const { white, dark, metal, door } = APPLIANCE_LOOK;
  const body: number = depth - door;
  return {
    id,
    name: "cooker",
    dimensions,
    parts: [
      {
        id: "body",
        shape: { type: "box", width, height, depth: body },
        color: white,
      },
      {
        id: "fascia",
        shape: { type: "box", width, height: FASCIA, depth: door },
        color: white,
      },
      {
        id: "plinth",
        shape: { type: "box", width, height: PLINTH, depth: door },
        color: dark,
      },
      {
        id: "oven-door",
        shape: {
          type: "box",
          width,
          height: height - FASCIA - PLINTH,
          depth: door,
        },
        color: dark,
      },
      {
        id: "oven-handle",
        shape: {
          type: "strut",
          radius: 0.01,
          from: {
            part: "oven-door",
            align: { y: "max", z: "max" },
            offset: { x: -0.22, y: -0.05, z: 0.03 },
          },
          to: {
            part: "oven-door",
            align: { y: "max", z: "max" },
            offset: { x: 0.22, y: -0.05, z: 0.03 },
          },
        },
        color: metal,
      },
      ...ZONES.map(
        ({ k, diameter }): IAutoMovieModelElement => ({
          id: `zone-${k}`,
          shape: { type: "cylinder", radius: diameter / 2, height: DISC },
          color: dark,
        }),
      ),
      ...ZONES.map(
        ({ k, knob }): IAutoMovieModelElement => ({
          id: `knob-${k}`,
          shape: {
            type: "strut",
            radius: 0.018,
            from: {
              part: "fascia",
              align: { z: "max" },
              offset: { x: width * knob },
            },
            to: {
              part: "fascia",
              align: { z: "max" },
              offset: { x: width * knob, z: 0.025 },
            },
          },
          color: "#55595f",
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "body", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "body", align: { y: "max", z: "max" } },
        child: { part: "fascia", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: "body", align: { y: "min", z: "max" } },
        child: { part: "plinth", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "plinth", align: { y: "max" } },
        child: { part: "oven-door", align: { y: "min" } },
      },
      ...ZONES.map(
        ({ k, x, z }): IAutoMovieModelConnection => ({
          parent: {
            part: "body",
            align: { y: "max" },
            offset: { x: width * x, z: body * z },
          },
          child: { part: `zone-${k}`, align: { y: "max" } },
        }),
      ),
    ],
    sites: [
      {
        id: "top",
        kind: "stack-top",
        at: { part: "body", align: { y: "max" } },
      },
      ...ZONES.map(
        ({
          k,
          diameter,
        }): IAutoMovieModelSite<AutoMovieArchetypeRange.Affordance> => ({
          id: `zone${k}`,
          kind: "stack-top",
          at: { part: `zone-${k}`, align: { y: "max" } },
          extent: [
            { x: -diameter / 2, y: 0, z: -diameter / 2 },
            { x: diameter / 2, y: 0, z: -diameter / 2 },
            { x: diameter / 2, y: 0, z: diameter / 2 },
            { x: -diameter / 2, y: 0, z: diameter / 2 },
          ],
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
