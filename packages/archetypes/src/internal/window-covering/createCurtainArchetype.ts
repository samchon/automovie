import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { drawWindowCovering } from "./drawWindowCovering";

/** Two fabric panels hanging from a rod, drawn aside on their carriers. */
export function createCurtainArchetype(
  params: AutoMovieArchetypeWindowCovering.ICurtainParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindowCovering.Affordance,
  AutoMovieArchetypeWindowCovering.Dimension
> {
  const width = { dimension: "width" } as const;
  const drop = { dimension: "drop" } as const;
  const panelWidth = { dimension: "panelWidth" } as const;
  const panelThickness = { dimension: "panelThickness" } as const;
  const wandLength = { dimension: "wandLength" } as const;
  const wandDiameter = { dimension: "wandDiameter" } as const;
  const drawTravel = { dimension: "drawTravel" } as const;
  const mountHeight = { dimension: "mountHeight" } as const;
  const halfWidth = { operator: "/", left: width, right: 2 } as const;
  const rodRadius = { operator: "/", left: { dimension: "rodDiameter" }, right: 2 } as const;
  const panelTop = { operator: "-", left: mountHeight, right: rodRadius } as const;
  const wandRadius = { operator: "/", left: wandDiameter, right: 2 } as const;
  const panel = {
    type: "box",
    width: panelWidth,
    height: drop,
    depth: panelThickness,
  } as const;
  const wandEnd = {
    part: "left-panel",
    align: { x: "min", y: "max", z: "max" },
    offset: { z: wandRadius },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "windowCovering",
    name: "curtain",
    draw: drawWindowCovering(params, seed),
    parts: [
      {
        id: "rod",
        shape: {
          type: "strut",
          radius: rodRadius,
          from: { part: null, offset: { x: { operator: "*", left: -1, right: halfWidth }, y: mountHeight } },
          to: { part: null, offset: { x: halfWidth, y: mountHeight } },
        },
        surface: "aluminium",
        color: "#8a8f96",
      },
      { id: "left-panel", shape: panel, color: "#a83a32" },
      { id: "right-panel", shape: panel, color: "#a83a32" },
      {
        id: "wand",
        shape: {
          type: "strut",
          radius: wandRadius,
          from: wandEnd,
          to: { ...wandEnd, offset: { y: { operator: "*", left: -1, right: wandLength }, z: wandRadius } },
        },
        surface: "plastic",
        color: "#e9edf2",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: panelTop } },
        child: { part: "left-panel", align: { x: "min", y: "max" } },
      },
      {
        parent: { part: null, offset: { y: panelTop } },
        child: { part: "right-panel", align: { x: "max", y: "max" } },
      },
    ],
    joints: [
      {
        id: "track",
        kind: "slider",
        at: {
          part: "left-panel",
          align: { x: "min", y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: drawTravel,
        carries: ["left-panel", "wand"],
        rides: null,
      },
      {
        id: "trackRight",
        kind: "slider",
        at: {
          part: "right-panel",
          align: { x: "max", y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        carries: ["right-panel"],
        rides: null,
        follows: { type: "ratio", id: "track", ratio: 1 },
      },
    ],
    sites: [
      {
        id: "leftDrawEdge",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "left-panel",
          align: { x: "min", y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: panelThickness,
        length: drop,
      },
      {
        id: "rightDrawEdge",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "right-panel",
          align: { x: "max", y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: panelThickness,
        length: drop,
      },
      {
        id: "wand",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "wand",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: wandDiameter,
        length: wandLength,
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "fabric" },
  };
}
