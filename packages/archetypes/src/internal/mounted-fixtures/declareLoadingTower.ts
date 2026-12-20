import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";

type Dimension = AutoMovieArchetypeLoadingTower.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const dim = (
  dimension: Dimension,
): IAutoMovieModelDeclaration.IQuantity<Dimension> => ({ dimension });

const scaled = (
  value: Quantity,
  factor: number,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
  operator: "*",
  left: value,
  right: factor,
});

const added = (
  left: Quantity,
  right: Quantity,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
  operator: "+",
  left,
  right,
});

const subtracted = (
  left: Quantity,
  right: Quantity,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
  operator: "-",
  left,
  right,
});

/**
 * A timber box on fixed wheels with an open rear at boarding height, an upper
 * floor and a front doorway onto a level gangway.
 */
export function declareLoadingTower(
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLoadingTower.Affordance,
  Dimension
> {
  const width: Quantity = dim("width");
  const depth: Quantity = dim("depth");
  const platformHeight: Quantity = dim("platformHeight");
  const gangwayDepth: Quantity = dim("gangwayDepth");
  const timber: string = "#71503a";
  const floor: string = "#906b4a";
  const trim: string = "#4b3930";
  const thickness: number = 0.12;
  const boarding: number = 0.35;
  const opening = { width: scaled(width, 0.56), height: 2.05 } as const;
  const jamb: Quantity = scaled(width, 0.22);
  const lower: Quantity = subtracted(platformHeight, boarding);
  const inside: Quantity = subtracted(width, 2 * thickness);
  const rear: Quantity = scaled(depth, -0.5);
  const front: Quantity = scaled(depth, 0.5);
  const wheel: number = 0.44;

  const slabs = [
    {
      id: "boarding",
      width: opening.width,
      depth: 0.85 as Quantity,
      top: boarding as Quantity,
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
    { side: "left", x: "min", at: scaled(width, -0.5), out: -1 },
    { side: "right", x: "max", at: scaled(width, 0.5), out: 1 },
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
          y: added(platformHeight, opening.height),
          z: front,
        },
      },
      child: { part: "door-lintel", align: { y: "min", z: "max" } },
    },
  ];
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
          height: opening.height + thickness,
          depth: thickness,
        },
      },
      {
        id: `upper-side-${side}`,
        color: timber,
        shape: {
          type: "box",
          width: thickness,
          height: 0.46 * opening.height,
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
      { end: "rear", z: scaled(depth, -0.25) },
      { end: "front", z: scaled(depth, 0.25) },
    ] as const) {
      // Shallow scenic wheel faces stand on the ground outside the side walls.
      const axle = (
        reach: number,
      ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension> => ({
        part: null,
        offset: {
          x: added(scaled(width, out * 0.5), out * reach),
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
            to: axle(0.16),
          },
        },
        {
          id: `wheel-${side}-${end}-hub`,
          color: "#353130",
          shape: {
            type: "strut",
            radius: 0.24 * wheel,
            from: axle(0.16),
            to: axle(0.21),
          },
        },
      );
    }
  }

  return {
    type: "model",
    location,
    id: id ?? "loadingTower",
    name: "loading tower",
    draw,
    parts,
    connections,
    sites: [
      ...slabs.map(
        (
          slab,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeLoadingTower.Affordance>,
          Dimension
        > => ({
          id: slab.id,
          kind: "surface",
          at: { part: slab.id, align: { y: "max" } },
          width: slab.width,
          depth: slab.depth,
        }),
      ),
      {
        id: "door",
        kind: "aperture",
        at: { part: null, offset: { y: platformHeight, z: front } },
        ...opening,
      },
    ],
    physics: { mass: dim("mass"), material: "composite", acoustic: "metal" },
  };
}
