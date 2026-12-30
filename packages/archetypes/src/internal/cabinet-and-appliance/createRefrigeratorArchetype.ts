import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRefrigerator } from "../../models/architecture/interior/AutoMovieArchetypeRefrigerator";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import type { ApplianceDimension } from "./ApplianceDimension";
import { REFRIGERATOR_BUILD } from "./REFRIGERATOR_BUILD";
import { REFRIGERATOR_COLORS } from "./REFRIGERATOR_COLORS";
import { drawAppliance } from "./drawAppliance";
import { ofDensity } from "./ofDensity";

/** A bar's two ends and the way from each toward the bar's middle. */
const ENDS = [
  { end: "min", inward: 1 },
  { end: "max", inward: -1 },
] as const;

/**
 * A wall-backed fridge-freezer with right-hinged doors, attached handles and
 * shelf landing surfaces.
 */
export function createRefrigeratorArchetype(
  params: AutoMovieArchetypeRefrigerator.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRefrigerator.Affordance,
  ApplianceDimension
> {
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const pullHeight = { dimension: "pullHeight" } as const;
  const mass = { dimension: "mass" } as const;
  const {
    freezer: share,
    shelves,
    swing,
    wall,
    door,
    glass,
    density,
    glassDensity,
    handleDensity,
    handle,
  } = {
    ...REFRIGERATOR_BUILD,
    ...params.build,
  };
  const colors = { ...REFRIGERATOR_COLORS, ...params.colors };
  const { radius: bar, length: grip, reach, mount } = handle;
  const carcass = { operator: "-", left: depth, right: sum<ApplianceDimension>(door, reach) } as const;
  const shelf = { operator: "-", left: carcass, right: wall } as const;
  const inside = { operator: "-", left: height, right: scaled<ApplianceDimension>(3, wall) } as const;
  const cold = { operator: "*", left: share, right: inside } as const;
  // The freezer's door covers its floor, its room and the divider above it.
  const freezer = { operator: "+", left: cold, right: scaled<ApplianceDimension>(2, wall) } as const;
  const fridge = { operator: "-", left: height, right: freezer } as const;
  const inner = { operator: "-", left: width, right: scaled<ApplianceDimension>(2, wall) } as const;
  const clear = { operator: "-", left: inside, right: cold } as const;
  const x = {
    operator: "-",
    left: bar,
    right: { operator: "/", left: width, right: 2 },
  } as const;
  const z = { operator: "-", left: depth, right: bar } as const;
  const doors = [
    {
      id: "fridgeDoor",
      handle: "fridgeGrip",
      height: fridge,
      behind: { part: "roof", align: { y: "max", z: "max" } },
      low: { operator: "-", left: pullHeight, right: scaled<ApplianceDimension>(0.5, grip) },
      high: { operator: "+", left: pullHeight, right: scaled<ApplianceDimension>(0.5, grip) },
    },
    {
      id: "freezerDoor",
      handle: "freezerGrip",
      height: freezer,
      behind: { part: "divider", align: { y: "max", z: "max" } },
      low: { operator: "-", left: freezer, right: grip },
      high: freezer,
    },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "appliance",
    name: "fridge-freezer",
    draw: drawAppliance("refrigerator", params, seed),
    parts: ofDensity<ApplianceDimension>(density, [
      {
        id: "side-left",
        shape: { type: "box", width: wall, height, depth: carcass },
        color: colors.body,
      },
      {
        id: "side-right",
        shape: { type: "box", width: wall, height, depth: carcass },
        color: colors.body,
      },
      {
        id: "bottom",
        shape: { type: "box", width: inner, height: wall, depth: carcass },
        color: colors.body,
      },
      {
        id: "divider",
        shape: { type: "box", width: inner, height: wall, depth: shelf },
        color: colors.body,
      },
      {
        id: "roof",
        shape: { type: "box", width: inner, height: wall, depth: carcass },
        color: colors.body,
      },
      {
        id: "back",
        shape: {
          type: "box",
          width: inner,
          height: { operator: "-", left: height, right: scaled<ApplianceDimension>(2, wall) },
          depth: wall,
        },
        color: colors.body,
      },
      ...doors.map(
        (
          leaf,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, ApplianceDimension> => ({
          id: `${leaf.id}-leaf`,
          shape: { type: "box", width, height: leaf.height, depth: door },
          color: colors.body,
        }),
      ),
      ...doors.map(
        (
          leaf,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, ApplianceDimension> => ({
          id: `${leaf.handle}-bar`,
          shape: {
            type: "strut",
            radius: bar,
            from: { part: null, offset: { x, y: leaf.low, z } },
            to: { part: null, offset: { x, y: leaf.high, z } },
          },
          color: colors.metal,
          density: handleDensity,
        }),
      ),
      ...doors.flatMap((leaf) =>
        ENDS.map(
          ({
            end,
            inward,
          }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, ApplianceDimension> => {
            const root = {
              part: `${leaf.handle}-bar`,
              align: { y: end },
              axes: "model",
              offset: { y: scaled<ApplianceDimension>(inward, bar) },
            } as const;
            return {
              id: `${leaf.handle}-mount-${end}`,
              shape: {
                type: "strut",
                radius: mount,
                from: root,
                to: {
                  part: `${leaf.id}-leaf`,
                  cast: { from: root, toward: { x: 0, y: 0, z: -1 } },
                },
              },
              color: colors.metal,
              density: handleDensity,
            };
          },
        ),
      ),
    ]),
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
      ...doors.map(
        (
          leaf,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, ApplianceDimension> => ({
          parent: leaf.behind,
          child: { part: `${leaf.id}-leaf`, align: { y: "max", z: "min" } },
        }),
      ),
    ],
    // Each handle mount starts on its handle bar's axis.
    fits: doors.map((leaf) => ({
      parts: [
        `${leaf.handle}-bar`,
        ...ENDS.map(({ end }) => `${leaf.handle}-mount-${end}`),
      ],
      depth: larger(bar, mount),
    })),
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
        travel: swing,
      }),
    ),
    groups: [{
      count: { name: "shelves", value: shelves, least: 0, reason: "A fridge can stand on its divider alone." },
      index: "level",
      atFirst: {
        parts: [{
          id: "shelf",
          shape: { type: "box", width: inner, height: glass, depth: shelf },
          color: colors.shelf,
          density: glassDensity,
        }],
        connections: [{
          parent: { part: null },
          child: { part: "shelf", align: { y: "max", z: "min" } },
        }],
        repeats: [{
          parts: ["shelf"],
          at: { part: "divider", align: { y: "max", z: "min" } },
          course: { type: "line", along: "y", align: "min", length: clear, space: "evenly" },
          count: shelves,
          first: 1,
          sites: touching([{
            id: "shelf",
            outline: "face",
            at: { part: "shelf", align: { y: "max" } },
          }]),
        }],
      },
    }],
    sites: touching([
      ...doors.map(
        (
          leaf,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeRefrigerator.Affordance>, ApplianceDimension> => ({
          id: leaf.handle,
          symmetry: "round",
          at: {
            part: `${leaf.handle}-bar`,
            axes: "model",
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
        }),
      ),
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
