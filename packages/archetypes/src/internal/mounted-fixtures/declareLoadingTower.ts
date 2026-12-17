import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLoadingTower } from "../../architecture/structure/AutoMovieArchetypeLoadingTower";

/**
 * A timber box on fixed wheels with an open rear at boarding height, an upper
 * floor and a front doorway onto a level gangway.
 */
export function declareLoadingTower(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeLoadingTower.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLoadingTower.Affordance,
  AutoMovieArchetypeLoadingTower.Dimension
> {
  const { width, depth, platformHeight, gangwayDepth, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeLoadingTower.Dimension, number>
    >;
  const timber: string = "#71503a";
  const floor: string = "#906b4a";
  const trim: string = "#4b3930";
  const thickness: number = 0.12;
  const boarding: number = 0.35;
  const opening = { width: 0.56 * width, height: 2.05 } as const;
  const jamb: number = (width - opening.width) / 2;
  const lower: number = platformHeight - boarding;
  const wheel: number = 0.44;

  const slabs = [
    {
      id: "boarding",
      width: opening.width,
      depth: 0.85,
      top: boarding,
      at: -depth / 2,
      from: "max",
    },
    {
      id: "platform",
      width: width - 2 * thickness,
      depth,
      top: platformHeight,
      at: -depth / 2,
      from: "min",
    },
    {
      id: "gangway",
      width: opening.width,
      depth: gangwayDepth,
      top: platformHeight,
      at: depth / 2,
      from: "min",
    },
  ] as const;
  const sides = [
    { side: "left", x: "min", at: -width / 2, out: -1 },
    { side: "right", x: "max", at: width / 2, out: 1 },
  ] as const;

  const parts: IAutoMovieModelElement[] = [
    ...slabs.map(
      (slab): IAutoMovieModelElement => ({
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
        width: width - 2 * thickness,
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
  const connections: IAutoMovieModelConnection[] = [
    ...slabs.map(
      (slab): IAutoMovieModelConnection => ({
        parent: { part: null, offset: { y: slab.top, z: slab.at } },
        child: { part: slab.id, align: { y: "max", z: slab.from } },
      }),
    ),
    {
      parent: { part: null, offset: { y: boarding } },
      child: { part: "lower-floor", align: { y: "max" } },
    },
    {
      parent: { part: null, offset: { y: boarding, z: depth / 2 } },
      child: { part: "front-panel", align: { y: "min", z: "max" } },
    },
    {
      parent: {
        part: null,
        offset: { y: platformHeight + opening.height, z: depth / 2 },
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
        parent: { part: null, offset: { x: at, y: boarding, z: -depth / 2 } },
        child: { part: `rear-jamb-${side}`, align: { x, y: "min", z: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { x: at, y: platformHeight, z: depth / 2 },
        },
        child: { part: `front-jamb-${side}`, align: { x, y: "min", z: "max" } },
      },
      {
        parent: { part: null, offset: { x: at, y: platformHeight } },
        child: { part: `upper-side-${side}`, align: { x, y: "min" } },
      },
    );
    for (const { end, z } of [
      { end: "rear", z: -depth / 4 },
      { end: "front", z: depth / 4 },
    ] as const) {
      // Shallow scenic wheel faces stand on the ground outside the side walls.
      const axle = (reach: number): IAutoMovieModelAnchor => ({
        part: null,
        offset: { x: at + out * reach, y: wheel, z },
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
    id,
    name: "loading tower",
    dimensions,
    parts,
    connections,
    sites: [
      ...slabs.map(
        (
          slab,
        ): IAutoMovieModelSite<AutoMovieArchetypeLoadingTower.Affordance> => ({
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
        at: { part: null, offset: { y: platformHeight, z: depth / 2 } },
        ...opening,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
