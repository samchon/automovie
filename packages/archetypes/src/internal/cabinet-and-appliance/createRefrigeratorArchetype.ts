import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetypeRefrigerator } from "../../models/architecture/interior/AutoMovieArchetypeRefrigerator";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";
import { drawAppliance } from "./drawAppliance";

/**
 * The freezer's share of the height.
 *
 * @reference Bosch, KGN36NL30M,
 *   https://bosch-home.com/ae/en/mkt-product/fridges-freezers/fridge-freezers/freestanding-fridge-freezers-with-freezer-at-bottom/KGN36NL30M:
 *   the freezer's 87 l of the 302 l net capacity, taken as a share of the height
 *   since both compartments have one width and depth here.
 */
const FREEZER: number = 87 / 302;

/**
 * A door's opening, degrees.
 *
 * @reference Bosch, KGN 36A63 manual, p. 6,
 *   https://www.manualsdir.com/manuals/17511/bosch-kgn-36a63.html?page=6: the
 *   90 degrees its door opens 55 mm from a wall.
 */
const SWING: number = 90;

/**
 * The fridge's shelves.
 *
 * @reference Bosch, KGN36NL30M,
 *   https://bosch-home.com/ae/en/mkt-product/fridges-freezers/fridge-freezers/freestanding-fridge-freezers-with-freezer-at-bottom/KGN36NL30M:
 *   the four shelves of its fridge compartment.
 */
const SHELVES: number = 4;

/**
 * Authored thickness of the wall and of a glass shelf, and how far a handle bar
 * stands out from its door, metres.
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
  params: AutoMovieArchetypeRefrigerator.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRefrigerator.Affordance,
  AutoMovieArchetypeAppliance.Dimension
> {
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const pullHeight = { dimension: "pullHeight" } as const;
  const mass = { dimension: "mass" } as const;
  const { white, metal, door } = APPLIANCE_LOOK;
  const carcass = { operator: "-", left: depth, right: door + HANDLE } as const;
  const shelf = { operator: "-", left: carcass, right: WALL } as const;
  const freezer = { operator: "*", left: FREEZER, right: height } as const;
  const fridge = { operator: "-", left: height, right: freezer } as const;
  const inner = { operator: "-", left: width, right: 2 * WALL } as const;
  const clear = { operator: "-", left: fridge, right: WALL } as const;
  const x = { operator: "-", left: BAR, right: { operator: "/", left: width, right: 2 } } as const;
  const z = { operator: "-", left: depth, right: BAR } as const;
  const doors = [
    {
      id: "fridgeDoor",
      handle: "fridgeHandle",
      height: fridge,
      behind: { part: "roof", align: { y: "max", z: "max" } },
      low: { operator: "-", left: pullHeight, right: GRIP / 2 },
      high: { operator: "+", left: pullHeight, right: GRIP / 2 },
      pull: "center",
    },
    {
      id: "freezerDoor",
      handle: "freezerHandle",
      height: freezer,
      behind: { part: "freezer", align: { y: "max", z: "max" } },
      low: { operator: "-", left: freezer, right: GRIP },
      high: freezer,
      pull: "max",
    },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "appliance",
    name: "fridge-freezer",
    draw: drawAppliance("refrigerator", params, seed),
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
      {
        id: "shelf",
        shape: {
          type: "box",
          width: inner,
          height: GLASS,
          depth: shelf,
        },
        color: "#cfe3e8",
        // Authored, against the other parts: glass beside insulated walls.
        density: 2.5,
      },
      ...doors.map(
        (leaf): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeAppliance.Dimension> => ({
          id: `${leaf.id}-leaf`,
          shape: { type: "box", width, height: leaf.height, depth: door },
          color: white,
        }),
      ),
      ...doors.map(
        (leaf): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeAppliance.Dimension> => ({
          id: `${leaf.handle}-bar`,
          shape: {
            type: "strut",
            radius: BAR,
            from: { part: null, offset: { x, y: leaf.low, z } },
            to: { part: null, offset: { x, y: leaf.high, z } },
          },
          color: metal,
        }),
      ),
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
      {
        parent: { part: null },
        child: { part: "shelf", align: { y: "max", z: "min" } },
      },
      ...doors.map(
        (leaf): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeAppliance.Dimension> => ({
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
    repeats: [
      {
        parts: ["shelf"],
        at: { part: "back", align: { y: "min", z: "max" } },
        course: {
          type: "line",
          along: "y",
          align: "min",
          length: clear,
          space: "evenly",
        },
        count: SHELVES,
        first: 1,
        sites: [
          {
            id: "shelf",
            kind: "stack-top",
            at: { part: "shelf", align: { y: "max" } },
          },
        ],
      },
    ],
    sites: [
      ...doors.map(
        (
          leaf,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeRefrigerator.Affordance>, AutoMovieArchetypeAppliance.Dimension> => ({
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
