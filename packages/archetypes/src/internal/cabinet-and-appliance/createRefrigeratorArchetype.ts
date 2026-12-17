import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../architecture/interior/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetypeRefrigerator } from "../../architecture/interior/AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";
import { drawAppliance } from "./drawAppliance";

/**
 * The freezer's share of the height: its 87 l of the 302 l net capacity of the
 * Bosch KGN36NL30M, the compartments sharing one width and depth.
 */
const FREEZER: number = 87 / 302;

/**
 * A door's opening, degrees: the 90 degrees a Bosch KGN 36A63's door opens to 55
 * mm from the wall
 * (https://www.manualsdir.com/manuals/17511/bosch-kgn-36a63.html?page=6).
 */
const SWING: number = 90;

/**
 * The fridge's shelves from the bottom up, as the maker gives them (Bosch
 * KGN36NL30M, four fridge shelves).
 */
const SHELVES = [1, 2, 3, 4] as const;

/**
 * The wall, a glass shelf's thickness and how far a handle bar stands out from
 * its door, estimates, metres.
 */
const WALL: number = 0.04;
const GLASS: number = 0.006;
const HANDLE: number = 0.04;

/** A handle bar's radius and length, metres. */
const BAR: number = 0.0125;
const GRIP: number = 0.3;

/**
 * A wall-backed fridge-freezer with right-hinged doors, attached handles and
 * four shelf landing surfaces.
 */
export function createRefrigeratorArchetype(
  params: AutoMovieArchetypeRefrigerator.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRefrigerator.Affordance,
  AutoMovieArchetypeRefrigerator.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawAppliance("refrigerator", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareRefrigerator(dimensions.value, params.id),
  );
}

/**
 * A solid freezer block under a hollow fridge with four glass shelves, and on
 * each a door hinged on its `+X` edge with a handle bar near the free edge.
 *
 * The fridge's bar is centred on the pull height; the freezer's runs down from
 * the top of its door, where it is pulled.
 */
function declareRefrigerator(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeAppliance.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRefrigerator.Affordance,
  AutoMovieArchetypeAppliance.Dimension
> {
  const { height, width, depth, pullHeight, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeAppliance.Dimension, number>
    >;
  const { white, metal, door } = APPLIANCE_LOOK;
  const carcass: number = depth - door - HANDLE;
  const freezer: number = height * FREEZER;
  const fridge: number = height - freezer;
  const inner: number = width - 2 * WALL;
  const clear: number = fridge - WALL;
  const doors = [
    {
      id: "fridgeDoor",
      handle: "fridgeHandle",
      height: fridge,
      behind: { part: "roof", align: { y: "max", z: "max" } },
      low: pullHeight - GRIP / 2,
      pull: "center",
    },
    {
      id: "freezerDoor",
      handle: "freezerHandle",
      height: freezer,
      behind: { part: "freezer", align: { y: "max", z: "max" } },
      low: freezer - GRIP,
      pull: "max",
    },
  ] as const satisfies readonly {
    id: string;
    handle: string;
    height: number;
    behind: IAutoMovieModelAnchor;
    low: number;
    pull: "center" | "max";
  }[];
  return {
    id,
    name: "fridge-freezer",
    dimensions,
    parts: [
      {
        id: "freezer",
        shape: { type: "box", width, height: freezer, depth: carcass },
        color: white,
      },
      {
        id: "side-left",
        shape: { type: "box", width: WALL, height: fridge, depth: carcass },
        color: white,
      },
      {
        id: "side-right",
        shape: { type: "box", width: WALL, height: fridge, depth: carcass },
        color: white,
      },
      {
        id: "roof",
        shape: { type: "box", width: inner, height: WALL, depth: carcass },
        color: white,
      },
      {
        id: "back",
        shape: { type: "box", width: inner, height: clear, depth: WALL },
        color: white,
      },
      ...SHELVES.map(
        (k): IAutoMovieModelElement => ({
          id: `shelf-${k}`,
          shape: {
            type: "box",
            width: inner,
            height: GLASS,
            depth: carcass - WALL,
          },
          color: "#cfe3e8",
          density: 2.5,
        }),
      ),
      ...doors.map(
        (leaf): IAutoMovieModelElement => ({
          id: `${leaf.id}-leaf`,
          shape: { type: "box", width, height: leaf.height, depth: door },
          color: white,
        }),
      ),
      ...doors.map((leaf): IAutoMovieModelElement => {
        const x: number = -width / 2 + BAR;
        const z: number = depth - BAR;
        return {
          id: `${leaf.handle}-bar`,
          shape: {
            type: "strut",
            radius: BAR,
            from: { part: null, offset: { x, y: leaf.low, z } },
            to: { part: null, offset: { x, y: leaf.low + GRIP, z } },
          },
          color: metal,
        };
      }),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "freezer", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "freezer", align: { x: "max", y: "max" } },
        child: { part: "side-left", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "freezer", align: { x: "min", y: "max" } },
        child: { part: "side-right", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "side-right", align: { x: "max", y: "max" } },
        child: { part: "roof", align: { x: "min", y: "max" } },
      },
      {
        parent: { part: "freezer", align: { y: "max", z: "min" } },
        child: { part: "back", align: { y: "min", z: "min" } },
      },
      ...SHELVES.map(
        (k): IAutoMovieModelConnection => ({
          parent: {
            part: "back",
            align: { y: "min", z: "max" },
            offset: { y: (clear * k) / (SHELVES.length + 1) },
          },
          child: { part: `shelf-${k}`, align: { y: "max", z: "min" } },
        }),
      ),
      ...doors.map(
        (leaf): IAutoMovieModelConnection => ({
          parent: leaf.behind,
          child: { part: `${leaf.id}-leaf`, align: { y: "max", z: "min" } },
        }),
      ),
    ],
    joints: doors.map(
      (
        leaf,
      ): IAutoMovieModelJoint<AutoMovieArchetypeRefrigerator.Affordance> => ({
        id: leaf.id,
        kind: "hinge",
        at: {
          part: `${leaf.id}-leaf`,
          align: { x: "max", z: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        carries: [`${leaf.id}-leaf`, `${leaf.handle}-bar`],
        rides: null,
        travel: SWING,
      }),
    ),
    sites: [
      ...SHELVES.map(
        (
          k,
        ): IAutoMovieModelSite<AutoMovieArchetypeRefrigerator.Affordance> => ({
          id: `shelf${k}`,
          kind: "stack-top",
          at: { part: `shelf-${k}`, align: { y: "max" } },
        }),
      ),
      ...doors.map(
        (
          leaf,
        ): IAutoMovieModelSite<AutoMovieArchetypeRefrigerator.Affordance> => ({
          id: leaf.handle,
          kind: "handle",
          symmetry: "round",
          at: {
            part: `${leaf.handle}-bar`,
            align: { y: leaf.pull },
            axes: "model",
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          grip: "power",
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
