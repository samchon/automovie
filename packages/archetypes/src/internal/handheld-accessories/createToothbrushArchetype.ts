import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCareItem } from "../../models/props/equipment/AutoMovieArchetypeCareItem";
import type { AutoMovieArchetypeToothbrush } from "../../models/props/equipment/AutoMovieArchetypeToothbrush";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import { drawCareItem } from "./drawCareItem";

type Dimension = AutoMovieArchetypeCareItem.Dimension;

/** The rows of tufts and how far each stands to `+X`, in shares of the width. */
const ROWS = [
  ["tuftRight", -0.32],
  ["tuftMiddle", 0],
  ["tuftLeft", 0.32],
] as const;

/**
 * A toothbrush lying along `+Z`: a round handle from its butt and, as wide as
 * the handle, the head that ends it with three rows of tufts standing up.
 */
export function createToothbrushArchetype(
  params: AutoMovieArchetypeToothbrush.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeToothbrush.Affordance,
  Dimension
> {
  const width = quantity<Dimension>("width");
  const length = quantity<Dimension>("length");
  const headLength = quantity<Dimension>("headLength");
  const bristleHeight = quantity<Dimension>("bristleHeight");
  const neck = difference<Dimension>(length, headLength);
  const radius = scaled<Dimension>(0.5, width);
  const tuft = scaled<Dimension>(TUFT, width);
  const { squeeze } = params;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "careItem",
    name: GROOMING_PROP_DRAW_NAMES.toothbrush,
    draw: drawCareItem("toothbrush", params, seed),
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: radius } },
          to: { part: null, offset: { y: radius, z: neck } },
        },
        color: "#3f8fc4",
      },
      {
        id: "head",
        shape: {
          type: "box",
          width,
          height: difference(quantity("headHeight"), bristleHeight),
          depth: headLength,
        },
        color: "#3f8fc4",
      },
      ...ROWS.map(([id]) => ({
        id,
        shape: {
          type: "cylinder" as const,
          radius: scaled<Dimension>(0.5, tuft),
          height: bristleHeight,
        },
        color: "#eef2f5",
        ...(squeeze === undefined ? {} : { yields: squeeze }),
      })),
    ],
    repeats: ROWS.map(([id, across]) => ({
      parts: [id],
      at: {
        part: "head",
        align: { y: "max" as const },
        offset: { x: scaled<Dimension>(across, width) },
      },
      course: {
        type: "line" as const,
        along: "z" as const,
        align: "center" as const,
        // The tufts keep the border at the head's ends that they keep at its sides.
        length: difference<Dimension>(
          headLength,
          scaled(1 - 2 * ROWS[2][1], width),
        ),
      },
      spacing: { least: sum<Dimension>(tuft, quantity("tuftGap")) },
    })),
    connections: [
      {
        parent: { part: null, offset: { z: length } },
        child: { part: "head", align: { y: "min", z: "max" } },
      },
      ...ROWS.map(([id]) => ({
        parent: { part: null },
        child: { part: id, align: { y: "min" as const } },
      })),
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: width,
        length: neck,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          align: { y: "max" },
          offset: { y: bristleHeight },
        },
        width,
        depth: headLength,
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}

/** A tuft's thickness in shares of the width, which keeps the rows apart. */
const TUFT: number = 0.25;
