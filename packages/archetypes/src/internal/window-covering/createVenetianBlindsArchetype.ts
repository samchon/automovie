import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { drawWindowCovering } from "./drawWindowCovering";

/** A venetian blind: head rail, tilting slats, bottom bar, tilt wand and lift cord. */
export function createVenetianBlindsArchetype(
  params: AutoMovieArchetypeWindowCovering.IBlindsParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindowCovering.Affordance,
  AutoMovieArchetypeWindowCovering.Dimension
> {
  const width = { dimension: "width" } as const;
  const headHeight = { dimension: "headHeight" } as const;
  const bottomHeight = { dimension: "bottomHeight" } as const;
  const slatDepth = { dimension: "slatDepth" } as const;
  const wandLength = { dimension: "wandLength" } as const;
  const wandDiameter = { dimension: "wandDiameter" } as const;
  const cordLength = { dimension: "cordLength" } as const;
  const cordDiameter = { dimension: "cordDiameter" } as const;
  const wandRadius = { operator: "/", left: wandDiameter, right: 2 } as const;
  const cordRadius = { operator: "/", left: cordDiameter, right: 2 } as const;
  const slatRun = {
    operator: "-",
    left: { operator: "-", left: { dimension: "drop" }, right: headHeight },
    right: bottomHeight,
  } as const;
  const wandTop = {
    part: "head-rail",
    align: { x: "max", y: "min", z: "max" },
    offset: { x: { operator: "*", left: -1, right: wandDiameter }, z: wandRadius },
  } as const;
  const cordTop = {
    part: "head-rail",
    align: { x: "min", y: "min", z: "max" },
    offset: { x: cordDiameter, z: cordRadius },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "windowCovering",
    name: "venetian blinds",
    draw: drawWindowCovering(params, seed),
    parts: [
      {
        id: "head-rail",
        shape: { type: "box", width, height: headHeight, depth: { dimension: "headDepth" } },
        color: "#e9edf2",
      },
      {
        id: "slat",
        shape: {
          type: "box",
          width,
          height: { dimension: "slatThickness" },
          depth: slatDepth,
        },
        color: "#d8dde3",
      },
      {
        id: "bottom-bar",
        shape: { type: "box", width, height: bottomHeight, depth: slatDepth },
        color: "#e9edf2",
      },
      {
        id: "wand",
        shape: {
          type: "strut",
          radius: wandRadius,
          from: wandTop,
          to: { ...wandTop, offset: { ...wandTop.offset, y: { operator: "*", left: -1, right: wandLength } } },
        },
        surface: "plastic",
        color: "#f4f6f8",
      },
      {
        id: "cord",
        shape: {
          type: "strut",
          radius: cordRadius,
          from: cordTop,
          to: { ...cordTop, offset: { ...cordTop.offset, y: { operator: "*", left: -1, right: cordLength } } },
        },
        surface: "fabric",
        color: "#c9cdd3",
      },
    ],
    repeats: [
      {
        parts: ["slat"],
        at: { part: "head-rail", align: { y: "min" } },
        course: { type: "line", along: "y", align: "max", length: slatRun },
        spacing: { most: { dimension: "slatPitch" } },
        joints: [
          {
            id: "slat",
            kind: "hinge",
            at: {
              part: "slat",
              facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
            },
            carries: ["slat"],
            rides: null,
            follows: { type: "ratio", id: "slatTilt", ratio: 1 },
          },
        ],
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: { dimension: "mountHeight" } } },
        child: { part: "head-rail", align: { y: "max" } },
      },
      {
        parent: {
          part: "head-rail",
          align: { y: "min" },
          offset: { y: { operator: "*", left: -1, right: slatRun } },
        },
        child: { part: "bottom-bar", align: { y: "max" } },
      },
    ],
    joints: [
      {
        id: "slatTilt",
        kind: "knob",
        at: {
          part: "wand",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: { dimension: "tiltTravel" },
        carries: ["wand"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "tiltWand",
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
      {
        id: "liftCord",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "cord",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: cordDiameter,
        length: cordLength,
      },
      {
        id: "bottomBar",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "bottom-bar",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: bottomHeight,
        length: width,
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "aluminium" },
  };
}
