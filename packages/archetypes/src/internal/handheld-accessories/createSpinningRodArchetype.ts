import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";
import { combine } from "../model-laws/combine";
import { SPINNING_ROD_BANDS } from "./SPINNING_ROD_BANDS";
import { SPINNING_ROD_GRIP } from "./SPINNING_ROD_GRIP";
import { SPINNING_ROD_HANDLE } from "./SPINNING_ROD_HANDLE";
import { SPINNING_ROD_UNITS } from "./SPINNING_ROD_UNITS";

/**
 * A spinning rod standing on its butt along `+Y`, with its reel toward `-Z`
 * just above the grip. The butt grip sheathes the blank from the butt up the
 * grip's length. The reel's arm and knob, on the left (`-X`), turn about the
 * reel's axis across the rod.
 */
export function createSpinningRodArchetype(
  params: AutoMovieArchetypeSpinningRod.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSpinningRod.Affordance,
  AutoMovieArchetypeSpinningRod.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeSpinningRod.Dimension>({
      family: "spinningRod",
      units: SPINNING_ROD_UNITS,
      seed,
      fixed: params,
      bands: SPINNING_ROD_BANDS,
    });
  if (!dimensions.success) return dimensions;
  const { length, crank, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeSpinningRod.Dimension, number>
  >;
  const side: number = -0.03;
  // The knob hangs the crank's length below the reel's axis.
  const hung: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -1, powers: { crank: 1 } }] },
    { crank },
  );
  const reel: number = combine([1, SPINNING_ROD_GRIP], [1, 0.05]);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "spinning rod",
    dimensions: dimensions.value,
    parts: [
      {
        id: "rod",
        shape: {
          type: "strut",
          radius: 0.006,
          from: { part: null },
          to: { part: null, offset: { y: length } },
        },
        color: "#2c2f33",
      },
      {
        id: "butt-grip",
        shape: {
          type: "strut",
          radius: combine([0.5, SPINNING_ROD_HANDLE]),
          from: { part: null },
          to: { part: null, offset: { y: SPINNING_ROD_GRIP } },
        },
        color: "#b08a5a",
      },
      {
        id: "reel",
        shape: { type: "box", width: 0.045, height: 0.05, depth: 0.06 },
        color: "#7d8288",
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
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        carries: ["arm", "knob"],
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "rod",
          align: { y: "min" },
          offset: { y: combine([0.5, SPINNING_ROD_GRIP]) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "power",
        aperture: SPINNING_ROD_HANDLE,
        length: SPINNING_ROD_GRIP,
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
        at: {
          part: "knob",
          align: { y: "min" },
          axes: "model",
          offset: { x: -0.015 },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        grip: "precision",
        aperture: 0.016,
        length: 0.025,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
