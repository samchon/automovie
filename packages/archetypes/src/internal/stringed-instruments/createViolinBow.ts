import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelSite } from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";

/**
 * A full-size violin bow along +X, hair on the bottom, with a grip by the frog.
 * The overall length (745 mm), hair length (649 mm), mass (61 g) and head
 * height (23 mm) follow Birmingham City University's James Tubbs bow catalogue
 * 10.31
 * (https://www.bcu.ac.uk/conservatoire/research/hic/the-collection/string-bow/10-31).
 * Stick diameter, frog width, grip placement and ribbon section are coarse
 * estimates. The stick is rigid. The hair contacts mark the underside of the
 * ribbon at the frog and tip, with outward normals facing the string.
 */
export function createViolinBow(
  params: AutoMovieArchetypeInstrument.ICreateViolinBowParams = {},
): AutoMovieArchetype.IConstruction<"grip" | "hairFrog" | "hairTip", never> {
  const dimensions = AutoMovieCoreModelCompiler.draw<never>({
    family: "violin bow",
    units: {},
  });
  if (!dimensions.success) return dimensions;
  const overall: number = 0.745;
  const hair: number = 0.649;
  const head: number = 0.023;
  const frog: number = overall - hair;
  const radius: number = 0.004;
  const grip: number = 0.042;
  const wood: string = "#744426";
  const touch = (
    id: "hairFrog" | "hairTip",
    x: "min" | "max",
  ): IAutoMovieModelSite<"grip" | "hairFrog" | "hairTip"> => ({
    id,
    kind: "surface",
    symmetry: "round",
    at: {
      part: "ribbon",
      align: { x, y: "min" },
      facing: { out: { x: 0, y: -1, z: 0 }, along: "x" },
    },
  });
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "violin bow",
    dimensions: dimensions.value,
    parts: [
      {
        id: "stick",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: head - radius } },
          to: { part: null, offset: { x: overall, y: head - radius } },
        },
        color: wood,
      },
      {
        id: "frog",
        shape: { type: "box", width: 0.038, height: head, depth: 0.013 },
        color: "#29221e",
      },
      {
        id: "head",
        shape: { type: "box", width: 0.01, height: head, depth: 0.01 },
        color: wood,
      },
      {
        id: "ribbon",
        shape: { type: "box", width: hair, height: 0.001, depth: 0.008 },
        color: "#efe2c6",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { x: frog } },
        child: { part: "ribbon", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "ribbon", align: { x: "min", y: "min" } },
        child: { part: "frog", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "ribbon", align: { x: "max", y: "min" } },
        child: { part: "head", align: { x: "max", y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "bar",
        symmetry: "half",
        at: {
          part: "stick",
          align: { y: "min" },
          offset: { x: frog + grip / 2 },
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
          axes: "model",
        },
        grip: "precision",
        aperture: 2 * radius,
        length: grip,
      },
      touch("hairFrog", "min"),
      touch("hairTip", "max"),
    ],
    physics: { mass: 0.061, material: "composite", acoustic: "wood" },
  });
}
