import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeFaceMask } from "../../models/props/equipment/AutoMovieArchetypeFaceMask";
import type { WornAmount } from "../worn-shared/WornAmount";
import { wornAdd } from "../worn-shared/wornAdd";
import { wornLimit } from "../worn-shared/wornLimit";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
import { FACE_MASK_UNITS } from "./FACE_MASK_UNITS";

type Dimension = AutoMovieArchetypeFaceMask.Dimension;
type Affordance = AutoMovieArchetypeFaceMask.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Amount = WornAmount<Dimension>;

const BLUE: string = "#8fc4d8";
const CLOTH: string = "#4b5563";
const CUP: string = "#eef0ee";
const LOOP: string = "#f4f4f2";

/** A mask whose inner face is the plane Z zero and whose chin edge is at Y zero. */
export function createFaceMaskArchetype(
  params: AutoMovieArchetypeFaceMask.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind, location, id, ...fixed } = params;
  const width = wornSize("width");
  const height = wornSize("height");
  const depth = wornSize("depth");
  const thickness = wornSize("thickness");
  const loopReach = wornSize("loopReach");
  const halfWidth = wornScale(0.5, width);
  const west = wornScale(-1, halfWidth);
  const halfHeight = wornScale(0.5, height);
  const lowerThird = wornScale(0.25, height);
  const upperThird = wornScale(0.75, height);
  const middle = wornScale(0.5, wornAdd(depth, thickness));
  const wire = wornScale(0.25, thickness);
  const loop = (side: Amount): Node<IAutoMovieModelElement>["shape"] => ({
    type: "path",
    radius: wire,
    points: [
      { x: side, y: upperThird, z: 0 },
      { x: side, y: upperThird, z: wornScale(-1, loopReach) },
      { x: side, y: lowerThird, z: wornScale(-1, loopReach) },
      { x: side, y: lowerThird, z: 0 },
    ],
  });
  const section = (y: Amount, front: Amount) =>
    kind === "cloth"
      ? [
          { x: west, y, z: 0 },
          { x: halfWidth, y, z: 0 },
          { x: halfWidth, y, z: thickness },
          { x: 0, y, z: front },
          { x: west, y, z: thickness },
        ]
      : [
          { x: west, y, z: 0 },
          { x: halfWidth, y, z: 0 },
          { x: halfWidth, y, z: front },
          { x: west, y, z: front },
        ];
  const pleat = (id: string, y: Amount, z: Amount): Node<IAutoMovieModelElement> => ({
    id,
    shape: {
      type: "strut",
      radius: wornScale(0.5, thickness),
      from: { part: null, offset: { x: west, y, z } },
      to: { part: null, offset: { x: halfWidth, y, z } },
    },
    color: "#6ea9c2",
  });
  const edge = kind === "cloth" ? middle : thickness;
  const shell: Node<IAutoMovieModelElement>[] =
    kind === "respirator"
      ? [
          {
            id: "shell",
            shape: {
              type: "dome",
              radii: { x: halfWidth, y: depth, z: halfHeight },
              wall: thickness,
              latitude: { from: 0, to: 90 },
              latitudes: 6,
              longitudes: 24,
            },
            color: CUP,
            surface: "fabric",
          },
        ]
      : [
          {
            id: "shell",
            shape: {
              type: "loft",
              outer: [
                section(0, edge),
                section(halfHeight, depth),
                section(height, edge),
              ],
            },
            color: kind === "cloth" ? CLOTH : BLUE,
            surface: "fabric",
          },
          ...(kind === "pleatedSurgical"
            ? [
                pleat("pleatLower", lowerThird, middle),
                pleat("pleatMiddle", halfHeight, depth),
                pleat("pleatUpper", upperThird, middle),
              ]
            : []),
        ];
  const parts: Node<IAutoMovieModelElement>[] = [
    ...shell,
    {
      id: "noseWire",
      shape: {
        type: "strut",
        radius: wornScale(0.5, thickness),
        from: {
          part: null,
          offset: { x: wornScale(-0.25, width), y: wornSub(height, thickness), z: thickness },
        },
        to: {
          part: null,
          offset: { x: wornScale(0.25, width), y: wornSub(height, thickness), z: thickness },
        },
      },
      color: "#cfd3d6",
    },
    { id: "loopLeft", shape: loop(halfWidth), color: LOOP, density: 0.3 },
    { id: "loopRight", shape: loop(west), color: LOOP, density: 0.3 },
  ];
  const connections: Node<IAutoMovieModelConnection>[] =
    kind === "respirator"
      ? [
          {
            parent: { part: null, offset: { y: halfHeight }, turn: { x: 90 } },
            child: { part: "shell" },
          },
        ]
      : [];
  const handle = (
    id: "earLoopLeft" | "earLoopRight",
    x: Amount,
    out: -1 | 1,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    kind: "handle",
    symmetry: "none",
    at: {
      part: null,
      offset: { x, y: halfHeight, z: wornScale(-1, loopReach) },
      facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
    },
    grip: "precision",
    aperture: wornScale(2, wire),
  });
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "wear",
      kind: "socket",
      at: {
        part: null,
        offset: { y: halfHeight },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
    {
      id: "chinRestWear",
      kind: "socket",
      at: {
        part: null,
        offset: { y: height },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
    handle("earLoopLeft", halfWidth, 1),
    handle("earLoopRight", west, -1),
    {
      id: "noseBridge",
      kind: "handle",
      symmetry: "half",
      at: {
        part: null,
        offset: { y: wornSub(height, thickness), z: wornScale(1.5, thickness) },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "precision",
      aperture: thickness,
    },
    {
      id: "chinEdge",
      kind: "handle",
      symmetry: "half",
      at: {
        part: null,
        offset: { z: wornScale(0.5, thickness) },
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "precision",
      aperture: thickness,
    },
  ];
  return {
    type: "model",
    location,
    id: id ?? "faceMask",
    name: "face mask",
    draw: {
      family: "faceMask",
      units: FACE_MASK_UNITS,
      seed,
      fixed,
      limits: {
        width: wornLimit("m", "A mask has a width."),
        height: wornLimit("m", "A mask has a height."),
        depth: wornLimit("m", "A mask stands off the face."),
        thickness: wornLimit("m", "The cloth has a thickness."),
        loopReach: wornLimit("m", "An ear loop reaches back from the mask."),
        mass: wornLimit("kg", "A weighed mask."),
      },
      constraints: [
        {
          terms: { depth: 1, thickness: -1 },
          minimum: 0,
          reason: "The front stands farther than the cloth is thick.",
        },
        {
          terms: { height: 1, thickness: -4 },
          minimum: 0,
          reason: "The nose wire lies inside the mask's height.",
        },
      ],
    },
    parts,
    connections,
    sites,
    physics: { mass: wornSize("mass"), material: "fabric", acoustic: "soft" },
  };
}
