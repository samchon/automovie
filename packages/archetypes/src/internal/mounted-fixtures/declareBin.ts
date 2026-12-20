import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { BIN_ESTIMATES } from "./BIN_ESTIMATES";

type Dimension = AutoMovieArchetypeBin.Dimension;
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
 * A container under a lid hinged along its back top edge.
 *
 * A wheeled bin has a wheel at each side of its back foot and a handle bar
 * behind it. A dumpster's body is narrower at the base, and its upper half
 * reaches forward to the depth of the lid, which lies level at the mean of the
 * front and back heights.
 */
export function declareBin(
  kind: AutoMovieArchetypeBin.Kind,
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBin.Affordance, Dimension> {
  const wheeled: boolean = kind === "wheelieBin";
  const { bar, lid } = BIN_ESTIMATES;
  const green: string = "#2f6b3a";
  const width: Quantity = dim("width");
  const depth: Quantity = dim("depth");
  const height: Quantity = dim("height");
  const top: Quantity = dim("top");
  const reach: Quantity = dim("reach");
  const body: Quantity = wheeled
    ? height
    : subtracted(added(scaled(height, 0.5), scaled(top, 0.5)), lid);
  const base: Quantity = wheeled ? depth : reach;
  const front: Quantity = scaled(depth, 0.5);

  const parts: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  >[] = [
    {
      id: "body",
      color: wheeled ? green : "#2c4f7c",
      ...(wheeled ? {} : { surface: "steel" as const }),
      shape: { type: "box", width, height: body, depth: base },
    },
    {
      id: "lid",
      color: wheeled ? green : "#1d1d1d",
      shape: {
        type: "box",
        width,
        height: wheeled ? subtracted(top, height) : lid,
        depth,
      },
    },
  ];
  const connections: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >[] = [
    {
      parent: { part: null, offset: { z: scaled(depth, -0.5) } },
      child: { part: "body", align: { y: "min", z: "min" } },
    },
    {
      parent: { part: "body", align: { y: "max", z: "min" } },
      child: { part: "lid", align: { y: "min", z: "min" } },
    },
  ];
  const sites: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<AutoMovieArchetypeBin.Affordance>,
    Dimension
  >[] = [
    {
      id: "front",
      kind: "surface",
      at: {
        part: null,
        offset: { y: scaled(height, 0.5), z: front },
        facing: { out: { x: 0, y: 0, z: 1 } },
      },
      width,
      depth: height,
    },
  ];
  if (wheeled) {
    const hub: Quantity = scaled(dim("wheel"), 0.5);
    for (const { side, end, inward } of [
      { side: "left", end: "max", inward: -bar },
      { side: "right", end: "min", inward: bar },
    ] as const) {
      const foot = { x: end, y: "min", z: "min" } as const;
      parts.push({
        id: `wheel-${side}`,
        color: "#1d1d1d",
        shape: {
          type: "strut",
          radius: hub,
          from: { part: "body", align: foot, offset: { y: hub } },
          to: { part: "body", align: foot, offset: { x: inward, y: hub } },
        },
      });
    }
    const behind = { part: "body", align: { y: "max", z: "max" } } as const;
    const back: Quantity = scaled(reach, -1);
    const handle: Quantity = dim("handle");
    parts.push({
      id: "handle",
      color: green,
      shape: {
        type: "strut",
        radius: bar / 2,
        from: { ...behind, offset: { x: scaled(handle, -0.5), z: back } },
        to: { ...behind, offset: { x: scaled(handle, 0.5), z: back } },
      },
    });
    sites.push({
      id: "handle",
      kind: "bar",
      symmetry: "round",
      grip: "power",
      at: {
        part: "handle",
        axes: "model",
        facing: { out: { x: 0, y: 0, z: -1 } },
      },
      length: handle,
    });
  } else {
    parts.push({
      id: "hopper",
      color: "#2c4f7c",
      surface: "steel",
      shape: {
        type: "box",
        width,
        height: scaled(body, 0.5),
        depth: subtracted(depth, reach),
      },
    });
    connections.push({
      parent: { part: "body", align: { y: "max", z: "max" } },
      child: { part: "hopper", align: { y: "max", z: "min" } },
    });
  }

  return {
    type: "model",
    location,
    id: id ?? (wheeled ? "wheelie" : "dumpster"),
    name: wheeled ? "wheelie bin" : "dumpster",
    draw,
    parts,
    connections,
    sites,
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: "lid",
          align: { y: "max", z: "min" },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: -1, y: 0, z: 0 },
          },
        },
        carries: ["lid"],
        rides: null,
      },
    ],
    physics: {
      mass: dim("mass"),
      material: wheeled ? "plastic" : "steel",
      ...(wheeled ? {} : { rests: "steel" as const }),
    },
  };
}
