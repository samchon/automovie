import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import { MIRROR_BANDS } from "./MIRROR_BANDS";
import { MIRROR_SIZES } from "./MIRROR_SIZES";
import { MIRROR_UNITS } from "./MIRROR_UNITS";

/** Declare a wall mirror or a standing one. */
export function createMirrorArchetype(
  params: AutoMovieArchetypeMirror.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMirror.Affordance,
  AutoMovieArchetypeMirror.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const bottom = { dimension: "bottom" } as const;
  const frame = { dimension: "frame" } as const;
  const offset = { dimension: "offset" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const panel = { dimension: "panel" } as const;
  const foot = { dimension: "foot" } as const;
  const measure = {
    unit: "m", minimum: 0, maximum: null, open: "minimum", required: true,
    source: "Measure the installed mirror in metres.",
  } as const;
  const identity = {
    type: "model", id: params.id ?? "mirror", location: params.location,
    draw: {
      family: "mirror", units: MIRROR_UNITS, seed, fixed: { ...params },
      limits: {
        mass: { ...measure, unit: "kg", source: "Weigh the complete assembly." },
      },
      choices: {
        kind: {
          value: params.kind,
          options: {
            wall: {
              bands: MIRROR_BANDS.wall,
              limits: { bottom: { ...measure, minimum: "frame", open: undefined } },
              choices: { size: {
                value: params.size,
                options: Object.fromEntries(Object.entries(MIRROR_SIZES.wall!).map(
                  ([name, figures]) => [name, { figures }],
                )),
              } },
            },
            cheval: {
              bands: MIRROR_BANDS.cheval,
              limits: {
                panel: { ...measure, maximum: "depth", open: "both" },
                foot: { ...measure, maximum: "height", open: "both" },
              },
            },
          },
        },
      },
      ...(params.kind === "cheval" ? { constraints: [{
        terms: { panel: 2, width: -1 }, maximum: 0,
        reason: "Both feet must fit within the panel width.",
      }] } : {}),
    },
  } as const;
  const physics = { mass, material: "composite", acoustic: "glass" } as const;
  const out = { x: 0, y: 0, z: 1 } as const;
  if (params.kind === "wall") {
    const border = { operator: "*", left: 2, right: frame } as const;
    return {
      ...identity,
      name: "wall mirror",
      parts: [{
        id: "frame", color: "#b9bec4",
        shape: { type: "box", width, height, depth: offset },
      }],
      connections: [{
        parent: { part: null, offset: { y: bottom } },
        child: { part: "frame", align: { y: "min", z: "min" }, offset: { y: frame } },
      }],
      sites: [{
        id: "face", kind: "surface",
        at: { part: "frame", align: { z: "max" }, facing: { out } },
        width: { operator: "-", left: width, right: border },
        depth: { operator: "-", left: height, right: border },
      }],
      physics,
    };
  }
  const wood: string = "#a9825a";
  const footing = {
    type: "box",
    width: panel,
    height: foot,
    depth,
  } as const;
  const glass = { operator: "-", left: height, right: foot } as const;
  return {
    ...identity,
    name: "standing mirror",
    parts: [
      {
        id: "panel",
        color: wood,
        shape: { type: "box", width, height: glass, depth: panel },
      },
      { id: "foot-left", color: wood, shape: footing },
      { id: "foot-right", color: wood, shape: footing },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: foot } },
        child: { part: "panel", align: { y: "min" } },
      },
      {
        parent: { part: "panel", align: { x: "max", y: "min" } },
        child: { part: "foot-left", align: { x: "max", y: "max" } },
      },
      {
        parent: { part: "panel", align: { x: "min", y: "min" } },
        child: { part: "foot-right", align: { x: "min", y: "max" } },
      },
    ],
    sites: [
      {
        id: "face",
        kind: "surface",
        at: { part: "panel", align: { z: "max" }, facing: { out } },
        width,
        depth: glass,
      },
    ],
    physics,
  };
}
