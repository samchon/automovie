import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import type { IClamshell } from "./IClamshell";

type Dimension = "diameter" | "thickness";
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Name<Id> = IAutoMovieModelDeclaration.IBind<Id, Dimension>;

/**
 * Declare a round clamshell standing on its base, hinged at its `-Z` edge, its
 * lid opening upward and back, its mirror facing down when shut.
 *
 * The caller's dimensions `diameter` and `thickness` are the closed case.
 *
 * @param names The ids of the hinge, the base grip, the mirror face, the
 *   opening tab and, when the pan is a place, the pan.
 * @returns The declared parts, connections, joint and sites.
 */
export function declareClamshell<Id extends string>(names: {
  hinge: Name<Id>;
  grip: Name<Id>;
  face: Name<Id>;
  tab: Name<Id>;
  pan?: Name<Id>;
}): IClamshell<Id> {
  const diameter = quantity<Dimension>("diameter");
  const thickness = quantity<Dimension>("thickness");
  const radius = scaled(0.5, diameter);
  const half = scaled(0.5, thickness);
  const quarter = scaled(0.25, thickness);
  const chamfer = scaled(0.1, thickness);
  const inner = difference<Dimension>(radius, scaled(2, chamfer));
  const insideRadius = difference<Dimension>(radius, scaled(3, chamfer));
  const insideWidth = scaled(2, insideRadius);
  const lid = ["lidRim", "lidCover", "mirror", "tab"];
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "baseFloor",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          { y: 0, outer: difference(radius, chamfer) },
          { y: chamfer, outer: radius },
          { y: quarter, outer: radius },
        ],
      },
      color: "#2d2f36",
      surface: "plastic",
    },
    {
      id: "baseRim",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          { y: 0, outer: radius, inner },
          { y: quarter, outer: radius, inner },
        ],
      },
      color: "#2d2f36",
      surface: "plastic",
    },
    {
      id: "pan",
      shape: {
        type: "cylinder",
        radius: insideRadius,
        height: scaled(0.2, thickness),
      },
      color: "#d9a58c",
      surface: "plastic",
    },
    {
      id: "barrel",
      shape: {
        type: "strut",
        radius: chamfer,
        from: {
          part: null,
          offset: { x: scaled(-0.3, radius), y: half, z: scaled(-1, radius) },
        },
        to: {
          part: null,
          offset: { x: scaled(0.3, radius), y: half, z: scaled(-1, radius) },
        },
      },
      color: "#8a8d91",
      surface: "steel",
    },
    {
      id: "lidRim",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          { y: 0, outer: radius, inner },
          { y: quarter, outer: radius, inner },
        ],
      },
      color: "#2d2f36",
      surface: "plastic",
    },
    {
      id: "lidCover",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          { y: 0, outer: radius },
          { y: difference(quarter, chamfer), outer: radius },
          { y: quarter, outer: difference(radius, chamfer) },
        ],
      },
      color: "#2d2f36",
      surface: "plastic",
    },
    {
      id: "mirror",
      shape: {
        type: "cylinder",
        radius: insideRadius,
        height: scaled(0.05, thickness),
      },
      color: "#cfe4ee",
      roughness: 0,
      surface: "glass",
      drawn: true,
    },
    {
      id: "tab",
      shape: {
        type: "box",
        width: scaled(0.2, diameter),
        height: quarter,
        depth: scaled(2, chamfer),
      },
      color: "#8a8d91",
      surface: "steel",
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "baseFloor", align: { y: "min" } } },
    {
      parent: { part: "baseFloor", align: { y: "max" } },
      child: { part: "baseRim", align: { y: "min" } },
    },
    {
      parent: { part: "baseFloor", align: { y: "max" } },
      child: { part: "pan", align: { y: "min" } },
    },
    {
      parent: { part: "baseRim", align: { y: "max" } },
      child: { part: "lidRim", align: { y: "min" } },
    },
    {
      parent: { part: "lidRim", align: { y: "max" } },
      child: { part: "lidCover", align: { y: "min" } },
    },
    {
      parent: { part: "lidCover", align: { y: "min" } },
      child: { part: "mirror", align: { y: "max" } },
    },
    {
      parent: { part: "lidRim", align: { y: "max", z: "max" } },
      child: { part: "tab", align: { y: "max", z: "min" } },
    },
  ];
  const joints: Node<IAutoMovieModelJoint<Id>>[] = [
    {
      id: names.hinge,
      kind: "hinge",
      at: {
        part: null,
        offset: { y: half, z: scaled(-1, radius) },
        facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      travel: 150,
      carries: lid,
      rides: null,
    },
  ];
  const sites: Node<IAutoMovieModelSite<Id>>[] = [
    {
      id: names.grip,
      kind: "handle",
      symmetry: "half",
      at: {
        part: "baseFloor",
        align: { y: "max" },
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "precision",
      aperture: half,
      length: diameter,
    },
    {
      id: names.face,
      kind: "surface",
      direction: "normal",
      at: {
        part: "mirror",
        align: { y: "min" },
        axes: "model",
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      width: insideWidth,
      depth: insideWidth,
    },
    {
      id: names.tab,
      kind: "handle",
      symmetry: "none",
      at: {
        part: "tab",
        axes: "model",
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "precision",
      aperture: quarter,
      length: scaled(0.2, diameter),
    },
    ...(names.pan !== undefined
      ? [
          {
            id: names.pan,
            kind: "surface",
            direction: "normal",
            at: { part: "pan", align: { y: "max" } },
            width: insideWidth,
            depth: insideWidth,
          } satisfies Node<IAutoMovieModelSite<Id>>,
        ]
      : []),
  ];
  return { parts, connections, joints, sites };
}
