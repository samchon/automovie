import { LONG_IMPLEMENT_DRAW_ROD_GRIP as grip } from "../hand-tool-geometry/LONG_IMPLEMENT_DRAW_ROD_GRIP";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeSpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";
import { SPINNING_ROD_UNITS } from "./SPINNING_ROD_UNITS";

/**
 * A spinning rod standing on its butt along `+Y`, with its reel toward `-Z`
 * just above the grip. The exposed blank starts at the grip end. The reel's arm and knob, on the left (`-X`), turn about the
 * reel's axis across the rod.
 */
export function createSpinningRodArchetype(
  params: AutoMovieArchetypeSpinningRod.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpinningRod.Affordance,
  AutoMovieArchetypeSpinningRod.Dimension
> {
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const crank = { dimension: "crank" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const measure = {
    required: true, unit: "m", minimum: 0, maximum: null, open: "minimum",
    source: "Positive measured specimen dimension.",
  } as const;
  const weight = {
    ...measure, unit: "kg", source: "Weigh the complete specimen.",
  } as const;
  const side = -0.03;
  const hung = { operator: "*", left: -1, right: crank } as const;
  const reel = grip + 0.05;
  return {
    type: "model", id: params.id ?? "spinningRod", location: params.location,
    name: "spinning rod",
    draw: {
      family: "spinningRod", units: SPINNING_ROD_UNITS, seed, fixed: params,
      limits: {
        length: { ...measure, minimum: reel + 0.025, maximum: "maximumLength",
          source: "The rod must reach above the reel and fit the specified installation." },
        maximumLength: measure, mass: weight, retrieve: measure,
        crank: { ...measure, maximum: reel - 0.008, open: "both",
          source: "The knob must clear the butt plane." },
        gripDiameter: { ...measure, minimum: 0.012, source: "The grip surrounds the 12 mm blank." },
      },
    },
    parts: [
      {
        id: "rod",
        shape: {
          type: "strut",
          radius: 0.006,
          from: { part: null, offset: { y: grip } },
          to: { part: null, offset: { y: length } },
        },
        color: "#2c2f33",
      },
      {
        id: "butt-grip",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: gripDiameter },
          from: { part: null },
          to: { part: null, offset: { y: grip } },
        },
        color: "#b08a5a",
      },
      {
        id: "reel",
        shape: { type: "box", width: 0.045, height: 0.05, depth: 0.06 },
        color: "#7d8288",
      },
      {
        id: "stem",
        shape: {
          type: "strut", radius: 0.004,
          from: { part: "reel", align: { z: "max" } },
          to: { part: null, offset: { y: reel, z: -0.006 } },
        },
        color: "#7d8288",
      },
      {
        id: "axle",
        shape: {
          type: "strut", radius: 0.004,
          from: { part: "reel", align: { x: "min" } },
          to: { part: "reel", offset: { x: side } },
        },
        color: "#4a4e53",
      },
      {
        id: "arm",
        shape: {
          type: "strut",
          radius: 0.004,
          from: { part: "reel", offset: { x: side } },
          to: { part: "reel", offset: { x: side, y: hung } },
        },
        color: "#4a4e53",
      },
      {
        id: "knob",
        shape: {
          type: "strut",
          radius: 0.008,
          from: { part: "reel", offset: { x: side, y: hung } },
          to: { part: "reel", offset: { x: -0.055, y: hung } },
        },
        color: "#1d1f22",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: reel, z: -0.07 } },
        child: { part: "reel" },
      },
    ],
    joints: [
      {
        id: "crank",
        kind: "crank",
        at: {
          part: "reel",
          offset: { x: side },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        radius: crank,
        carries: ["arm", "knob"],
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "butt-grip",
          align: { y: "min" },
          offset: { y: grip / 2 },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "power",
        aperture: gripDiameter,
        length: grip,
      },
      {
        id: "tip",
        kind: "surface",
        direction: "along",
        at: { part: "rod", align: { y: "max" } },
      },
      {
        id: "handle",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "knob",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        grip: "precision",
        aperture: 0.016,
        length: 0.025,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
