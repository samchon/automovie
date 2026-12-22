import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";
import { drawBlanket } from "./drawBlanket";

type Dimension = AutoMovieArchetypeBlanket.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/** A thick textile panel lying flat, its top edge toward `-Z`. */
export function createBlanketArchetype(
  params: AutoMovieArchetypeBlanket.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBlanket.Affordance,
  AutoMovieArchetypeBlanket.Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  const halfWidth = { operator: "/", left: width, right: 2 } as const;
  const halfLength = { operator: "/", left: length, right: 2 } as const;
  const edgeThickness = { operator: "/", left: thickness, right: 4 } as const;
  const edge = { operator: "/", left: thickness, right: 8 } as const;
  const negative = (value: Quantity) =>
    ({ operator: "*", left: -1, right: value }) as const;
  const shoulder = { operator: "-", left: halfLength, right: thickness } as const;
  const section = (
    x: Quantity,
    half: Quantity,
  ): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelPoint, Dimension>[] => [
    { x, y: negative(edge), z: negative(halfLength) },
    { x, y: negative(half), z: negative(shoulder) },
    { x, y: negative(half), z: shoulder },
    { x, y: negative(edge), z: halfLength },
    { x, y: edge, z: halfLength },
    { x, y: half, z: shoulder },
    { x, y: half, z: negative(shoulder) },
    { x, y: edge, z: negative(halfLength) },
  ];
  const innerX = { operator: "-", left: halfWidth, right: thickness } as const;
  const middle = { operator: "/", left: thickness, right: 2 } as const;
  const top = { z: negative(halfLength), y: edge } as const;
  const bottom = { z: halfLength, y: edge } as const;
  const pinch = (
    id: AutoMovieArchetypeBlanket.Affordance,
    x: Quantity,
    z: Quantity,
    out: { x: number; y: number; z: number },
    along: { x: number; y: number; z: number },
  ) =>
    ({
      id,
      kind: "handle",
      symmetry: "none",
      at: {
        part: "panel",
        axes: "model",
        offset: { x, y: edge, z },
        facing: { out, along },
      },
      grip: "precision",
      aperture: edgeThickness,
      length: thickness,
    }) as const;
  const up = { x: 0, y: 1, z: 0 };
  const left = { x: 1, y: 0, z: 0 };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "blanket",
    name: params.kind,
    draw: drawBlanket(params, seed),
    parts: [
      {
        id: "panel",
        shape: {
          type: "loft",
          outer: [
            section(negative(halfWidth), edgeThickness),
            section(negative(innerX), middle),
            section(innerX, middle),
            section(halfWidth, edgeThickness),
          ],
        },
        mass: {
          operator: "*",
          left: { operator: "*", left: { dimension: "arealMass" }, right: width },
          right: length,
        },
        color: params.kind === "throw" ? "#7c5a43" : params.kind === "duvet" ? "#f1f1ee" : "#6e8f8a",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "panel", align: { y: "min" } } },
    ],
    sites: [
      pinch("topEdgeLeft", halfWidth, top.z, up, left),
      pinch("topEdgeCenter", 0, top.z, up, left),
      pinch("topEdgeRight", negative(halfWidth), top.z, up, left),
      pinch("bottomEdge", 0, bottom.z, up, left),
      pinch("bottomLeftCorner", halfWidth, bottom.z, up, left),
      pinch("bottomRightCorner", negative(halfWidth), bottom.z, up, left),
      {
        id: "centerDrape",
        kind: "surface",
        at: {
          part: "panel",
          align: { x: "center", y: "max", z: "center" },
          axes: "model",
          facing: { out: up, along: left },
        },
        width: halfWidth,
        depth: halfLength,
      },
      {
        id: "foldCenter",
        kind: "surface",
        at: {
          part: "panel",
          axes: "model",
          offset: {
            y: middle,
            z: negative({ operator: "/", left: length, right: 4 }),
          },
          facing: { out: up, along: left },
        },
        width: halfWidth,
        depth: edgeThickness,
      },
    ],
    physics: { material: "fabric" },
  };
}
