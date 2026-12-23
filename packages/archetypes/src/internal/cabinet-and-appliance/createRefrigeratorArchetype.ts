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
 * The freezer's share of the height inside, beside the fridge's.
 *
 * @reference Bosch, KGN36NL30M,
 *   https://bosch-home.com/ae/en/mkt-product/fridges-freezers/fridge-freezers/freestanding-fridge-freezers-with-freezer-at-bottom/KGN36NL30M:
 *   the freezer's 87 l of the 302 l net capacity, taken as a share of the height
 *   since both compartments have one width and depth here. The machine space
 *   behind a real freezer is not drawn.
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

/** Radius of the two mounts that hold a handle bar to its door, metres. */
const MOUNT: number = 0.008;

/** A bar's two ends and the way from each toward the bar's middle. */
const ENDS = [
  { end: "min", inward: BAR },
  { end: "max", inward: -BAR },
] as const;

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
  const inside = { operator: "-", left: height, right: 3 * WALL } as const;
  const cold = { operator: "*", left: FREEZER, right: inside } as const;
  // The freezer's door covers its floor, its room and the divider above it.
  const freezer = { operator: "+", left: cold, right: 2 * WALL } as const;
  const fridge = { operator: "-", left: height, right: freezer } as const;
  const inner = { operator: "-", left: width, right: 2 * WALL } as const;
  const clear = { operator: "-", left: inside, right: cold } as const;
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
    },
    {
      id: "freezerDoor",
      handle: "freezerHandle",
      height: freezer,
      behind: { part: "divider", align: { y: "max", z: "max" } },
      low: { operator: "-", left: freezer, right: GRIP },
      high: freezer,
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
        id: "side-left",
        shape: { type: "box", width: WALL, height, depth: carcass },
        color: white,
      },
      {
        id: "side-right",
        shape: { type: "box", width: WALL, height, depth: carcass },
        color: white,
      },
      {
        id: "bottom",
        shape: { type: "box", width: inner, height: WALL, depth: carcass },
        color: white,
      },
      {
        id: "divider",
        shape: { type: "box", width: inner, height: WALL, depth: shelf },
        color: white,
      },
      {
        id: "roof",
        shape: { type: "box", width: inner, height: WALL, depth: carcass },
        color: white,
      },
      {
        id: "back",
        shape: {
          type: "box",
          width: inner,
          height: { operator: "-", left: height, right: 2 * WALL },
          depth: WALL,
        },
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
      ...doors.flatMap((leaf) =>
        ENDS.map(
          ({
            end,
            inward,
          }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeAppliance.Dimension> => {
            const root = {
              part: `${leaf.handle}-bar`,
              align: { y: end },
              axes: "model",
              offset: { y: inward },
            } as const;
            return {
              id: `${leaf.handle}-mount-${end}`,
              shape: {
                type: "strut",
                radius: MOUNT,
                from: root,
                to: {
                  part: `${leaf.id}-leaf`,
                  cast: { from: root, toward: { x: 0, y: 0, z: -1 } },
                },
              },
              color: metal,
            };
          },
        ),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "bottom", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "bottom", align: { x: "max", y: "min" } },
        child: { part: "side-left", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "bottom", align: { x: "min", y: "min" } },
        child: { part: "side-right", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "side-right", align: { x: "max", y: "max" } },
        child: { part: "roof", align: { x: "min", y: "max" } },
      },
      {
        parent: { part: "bottom", align: { y: "max", z: "min" } },
        child: { part: "back", align: { y: "min", z: "min" } },
      },
      {
        parent: {
          part: "back",
          align: { y: "min", z: "max" },
          offset: { y: cold },
        },
        child: { part: "divider", align: { y: "min", z: "min" } },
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
        carries: [
          `${leaf.id}-leaf`,
          `${leaf.handle}-bar`,
          ...ENDS.map(({ end }) => `${leaf.handle}-mount-${end}`),
        ],
        rides: null,
        travel: SWING,
      }),
    ),
    repeats: [
      {
        parts: ["shelf"],
        at: { part: "divider", align: { y: "max", z: "min" } },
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
