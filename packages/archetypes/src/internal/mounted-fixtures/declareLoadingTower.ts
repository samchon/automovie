import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeLoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

type Dimension = AutoMovieArchetypeLoadingTower.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const dim = quantity<Dimension>;

/**
 * A timber box on four wheels with an open rear at boarding height, an upper
 * floor and a front doorway onto a level gangway.
 */
export function declareLoadingTower(
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
  colors: Readonly<Record<"timber" | "floor" | "trim" | "hub", string>>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLoadingTower.Affordance,
  Dimension
> {
  const width: Quantity = dim("width");
  const depth: Quantity = dim("depth");
  const platformHeight: Quantity = dim("platformHeight");
  const gangwayDepth: Quantity = dim("gangwayDepth");
  const { timber, floor, trim } = colors;
  const thickness: Quantity = dim("thickness");
  const boarding: Quantity = dim("boardingHeight");
  const opening = {
    width: dim("doorWidth"),
    height: dim("doorHeight"),
  } as const;
  const jamb: Quantity = scaled(0.5, difference(width, opening.width));
  const lower: Quantity = difference(platformHeight, boarding);
  const inside: Quantity = difference(width, scaled(2, thickness));
  const rear: Quantity = scaled(-0.5, depth);
  const front: Quantity = scaled(0.5, depth);
  const wheel: Quantity = dim("wheelRadius");
  const tread: Quantity = dim("wheelWidth");

  const slabs = [
    {
      id: "boarding",
      width: opening.width,
      depth: dim("boardingDepth") as Quantity,
      top: boarding,
      at: rear,
      from: "max",
    },
    {
      id: "platform",
      width: inside,
      depth,
      top: platformHeight,
      at: rear,
      from: "min",
    },
    {
      id: "gangway",
      width: opening.width,
      depth: gangwayDepth,
      top: platformHeight,
      at: front,
      from: "min",
    },
  ] as const;
  const sides = [
    { side: "left", x: "min", at: scaled(-0.5, width), out: -1 },
    { side: "right", x: "max", at: scaled(0.5, width), out: 1 },
  ] as const;

  const parts: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  >[] = [
    ...slabs.map(
      (
        slab,
      ): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelElement,
        Dimension
      > => ({
        id: slab.id,
        color: floor,
        shape: {
          type: "box",
          width: slab.width,
          height: thickness,
          depth: slab.depth,
        },
      }),
    ),
    {
      id: "lower-floor",
      color: floor,
      shape: {
        type: "box",
        width: inside,
        height: thickness,
        depth,
      },
    },
    {
      id: "front-panel",
      color: timber,
      shape: { type: "box", width, height: lower, depth: thickness },
    },
    {
      id: "door-lintel",
      color: trim,
      shape: {
        type: "box",
        width: opening.width,
        height: thickness,
        depth: thickness,
      },
    },
  ];
  const connections: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >[] = [
    ...slabs.map(
      (
        slab,
      ): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelConnection,
        Dimension
      > => ({
        parent: { part: null, offset: { y: slab.top, z: slab.at } },
        child: { part: slab.id, align: { y: "max", z: slab.from } },
      }),
    ),
    {
      parent: { part: null, offset: { y: boarding } },
      child: { part: "lower-floor", align: { y: "max" } },
    },
    {
      parent: { part: null, offset: { y: boarding, z: front } },
      child: { part: "front-panel", align: { y: "min", z: "max" } },
    },
    {
      parent: {
        part: null,
        offset: {
          y: sum(platformHeight, opening.height),
          z: front,
        },
      },
      child: { part: "door-lintel", align: { y: "min", z: "max" } },
    },
  ];
  const joints: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelJoint<AutoMovieArchetypeLoadingTower.Affordance>,
    Dimension
  >[] = [];
  for (const { side, x, at, out } of sides) {
    parts.push(
      {
        id: `lower-side-${side}`,
        color: timber,
        shape: { type: "box", width: thickness, height: lower, depth },
      },
      {
        id: `rear-jamb-${side}`,
        color: trim,
        shape: { type: "box", width: jamb, height: lower, depth: thickness },
      },
      {
        id: `front-jamb-${side}`,
        color: timber,
        shape: {
          type: "box",
          width: jamb,
          height: sum(opening.height, thickness),
          depth: thickness,
        },
      },
      {
        id: `upper-side-${side}`,
        color: timber,
        shape: {
          type: "box",
          width: thickness,
          height: dim("parapetHeight"),
          depth,
        },
      },
    );
    connections.push(
      {
        parent: { part: null, offset: { x: at, y: boarding } },
        child: { part: `lower-side-${side}`, align: { x, y: "min" } },
      },
      {
        parent: { part: null, offset: { x: at, y: boarding, z: rear } },
        child: { part: `rear-jamb-${side}`, align: { x, y: "min", z: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { x: at, y: platformHeight, z: front },
        },
        child: { part: `front-jamb-${side}`, align: { x, y: "min", z: "max" } },
      },
      {
        parent: { part: null, offset: { x: at, y: platformHeight } },
        child: { part: `upper-side-${side}`, align: { x, y: "min" } },
      },
    );
    for (const { end, z } of [
      { end: "rear", z: scaled(-0.5, dim("wheelbase")) },
      { end: "front", z: scaled(0.5, dim("wheelbase")) },
    ] as const) {
      // The wheels stand on the ground outside the side walls.
      const axle = (
        reach: Quantity,
      ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension> => ({
        part: null,
        offset: {
          x: sum(scaled(scaled<never>(out, 0.5), width), scaled(out, reach)),
          y: wheel,
          z,
        },
      });
      parts.push(
        {
          id: `wheel-${side}-${end}`,
          color: trim,
          shape: {
            type: "strut",
            radius: wheel,
            from: axle(0),
            to: axle(tread),
          },
        },
        {
          id: `wheel-${side}-${end}-hub`,
          color: colors.hub,
          shape: {
            type: "strut",
            radius: dim("hubRadius"),
            from: axle(tread),
            to: axle(sum(tread, dim("hubReach"))),
          },
        },
      );
      joints.push({
        id: `${side}-${end}-wheel`,
        kind: "hinge",
        endless: true,
        at: {
          ...axle(0),
          // Every wheel turns the same way about `+X` as the tower rolls ahead.
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        rollingRadius: wheel,
        carries: [`wheel-${side}-${end}`, `wheel-${side}-${end}-hub`],
        rides: null,
      });
    }
  }

  return {
    type: "model",
    rig: { symmetries: sidesAlike([["left-front-wheel", "right-front-wheel"], ["left-rear-wheel", "right-rear-wheel"]]) },
    location,
    id: id ?? "loadingTower",
    name: "loading tower",
    draw,
    parts,
    connections,
    // Corner walls, jambs, front panel and platform meet over one board thickness.
    fits: [
      {
        parts: [
          "platform",
          "front-panel",
          "lower-side-left",
          "lower-side-right",
          "rear-jamb-left",
          "rear-jamb-right",
          "upper-side-left",
          "upper-side-right",
          "front-jamb-left",
          "front-jamb-right",
        ],
        depth: scaled(0.5, thickness),
      },
    ],
    joints,
    sites: touching([
      ...slabs.map(
        (
          slab,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeLoadingTower.Affordance>,
          Dimension
        > => ({
          id: slab.id,
          at: { part: slab.id, align: { y: "max" } },
          width: slab.width,
          depth: slab.depth,
        }),
      ),
      {
        id: "door",
        at: { part: null, offset: { y: platformHeight, z: front } },
        ...opening,
      },
    ]),
    physics: { mass: dim("mass"), material: "composite", acoustic: "wood" },
  };
}
