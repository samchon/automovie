import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeViolinBow } from "../../models/music/AutoMovieArchetypeViolinBow";
import { touching } from "../contact-surfaces/touching";
import { VIOLIN_BOW_COLORS } from "./VIOLIN_BOW_COLORS";

/**
 * A full-size violin bow along +X, hair on the bottom, with a grip by the frog.
 *
 * The caller authors the stick's radius and the grip, and may state the lengths,
 * the head's height, the mass and the colours of another bow than the
 * catalogue's. The hair
 * contacts mark the underside of the ribbon at the frog and tip, with outward
 * normals facing the string.
 *
 * @todo No engine function bends a rod under the pull of a cord. Once one can,
 *   the stick and the hair give where the bow presses a string; both are rigid
 *   until then.
 *
 * @reference Birmingham City University, James Tubbs bow, catalogue 10.31,
 *   https://www.bcu.ac.uk/conservatoire/research/hic/the-collection/string-bow/10-31:
 *   the overall and the hair's length, the head's height and the mass.
 */
export function createViolinBow(
  params: AutoMovieArchetypeViolinBow.IParams,
): IAutoMovieModelDeclaration<Affordance, never> {
  const overall: number = params.length ?? 0.745;
  const hair: number = params.hair ?? 0.649;
  const head: number = params.head ?? 0.023;
  const frog: number = overall - hair;
  const { radius, grip } = params;
  const paint = { ...VIOLIN_BOW_COLORS, ...params.colors };
  const touch = (
    id: "hairFrog" | "hairTip",
    x: "min" | "max",
  ): IAutoMovieModelSite<Affordance> => ({
    id,
    kind: "surface",
    symmetry: "round",
    at: {
      part: "ribbon",
      align: { x, y: "min" },
      facing: { out: { x: 0, y: -1, z: 0 }, along: "x" },
    },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "violin bow",
    name: "violin bow",
    draw: { family: "violin bow", units: {} },
    parts: [
      {
        id: "stick",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: head - radius } },
          to: { part: null, offset: { x: overall, y: head - radius } },
        },
        color: paint.stick,
      },
      {
        id: "frog",
        shape: { type: "box", width: params.frogWidth, height: head, depth: params.frogDepth },
        color: paint.frog,
      },
      {
        id: "head",
        shape: { type: "box", width: params.tipWidth, height: head, depth: params.tipWidth },
        color: paint.stick,
      },
      {
        id: "ribbon",
        shape: { type: "box", width: hair, height: params.ribbonThickness, depth: params.ribbonWidth },
        color: paint.hair,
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
    // The hair hangs free under the stick, and the frog lies on the bow.
    relations: [
      { type: "apart", things: ["ribbon"], from: ["stick"] },
      { type: "apart", things: ["frog"], from: ["head"] },
    ],
    sites: touching([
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
    ]),
    physics: { mass: params.mass ?? 0.061, material: "composite", acoustic: "wood" },
  };
}

type Affordance = AutoMovieArchetypeViolinBow.Affordance;
