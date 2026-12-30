import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeViolinBow } from "../../models/music/AutoMovieArchetypeViolinBow";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { saggingBar } from "../rig-ties/saggingBar";
import { VIOLIN_BOW_10_31 } from "./VIOLIN_BOW_10_31";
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
 * A stick with a stated give bends toward the hair as far as its channel says. The
 * hair stays straight.
 */
export function createViolinBow(
  params: AutoMovieArchetypeViolinBow.IParams,
): IAutoMovieModelDeclaration<Affordance, never> {
  const overall: number = params.length ?? VIOLIN_BOW_10_31.length;
  const hair: number = params.hair ?? VIOLIN_BOW_10_31.hair;
  const head: number = params.head ?? VIOLIN_BOW_10_31.head;
  const frog = difference<never>(overall, hair);
  const { radius, grip } = params;
  const paint = { ...VIOLIN_BOW_COLORS, ...params.colors };
  const touch = (
    id: "hairFrog" | "hairTip",
    x: "min" | "max",
  ): IAutoMovieModelSite<Affordance> => ({
    id,
    holds: { turnY: { type: "open" } },
    symmetry: "round",
    at: {
      part: "ribbon",
      align: { x, y: "min" },
      facing: { out: { x: 0, y: -1, z: 0 }, along: "x" },
    },
  });
  const give = params.give === undefined
    ? null
    : saggingBar<never>({ part: "stick", span: overall, sag: params.give });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "violin bow",
    name: "violin bow",
    draw: { family: "violin bow", units: {} },
    ...(give && { bends: [give.bend], rig: { channels: give.channels } }),
    parts: [
      {
        id: "stick",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: difference<never>(head, radius) } },
          to: { part: null, offset: { x: overall, y: difference<never>(head, radius) } },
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
    // The stick runs through the frog to the head, in which the hair ends.
    fits: [
      { parts: ["stick", "frog", "head"], depth: radius },
      { parts: ["ribbon", "head"], depth: params.ribbonThickness },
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
        symmetry: "half",
        at: {
          part: "stick",
          align: { y: "min" },
          offset: { x: sum<never>(frog, scaled<never>(0.5, grip)) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
          axes: "model",
        },
        aperture: scaled<never>(2, radius),
        length: grip,
      },
      touch("hairFrog", "min"),
      touch("hairTip", "max"),
    ]),
    physics: { mass: params.mass ?? VIOLIN_BOW_10_31.mass, material: "composite", acoustic: "wood" },
  };
}

type Affordance = AutoMovieArchetypeViolinBow.Affordance;
