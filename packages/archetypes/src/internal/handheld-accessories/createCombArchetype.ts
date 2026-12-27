import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeComb } from "../../models/props/household/AutoMovieArchetypeComb";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { COMB_COLORS } from "./COMB_COLORS";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";
import { drawCareItem } from "./drawCareItem";

/** A pocket comb with its length along `+Z`, a spine over a row of teeth. */
export function createCombArchetype(
  params: AutoMovieArchetypeComb.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeComb.Affordance, Dimension> {
  const colors = { ...COMB_COLORS, ...params.colors };
  const length = quantity<Dimension>("length");
  const thickness = quantity<Dimension>("thickness");
  const toothHeight = quantity<Dimension>("toothHeight");
  const toothWidth = quantity<Dimension>("toothWidth");
  return {
    type: "model", location: params.location, id: params.id ?? "careItem",
    name: GROOMING_PROP_DRAW_NAMES.comb,
    draw: drawCareItem("comb", params, seed),
    parts: [
      {
        id: "spine",
        shape: {
          type: "box",
          width: thickness,
          height: difference(quantity("width"), toothHeight),
          depth: length,
        },
        color: colors.spine,
        roughness: SURFACE_ROUGHNESS.mouldedPlastic,
      },
      {
        id: "tooth",
        shape: {
          type: "box",
          width: quantity("toothThickness"),
          height: toothHeight,
          depth: toothWidth,
        },
        color: colors.teeth,
        roughness: SURFACE_ROUGHNESS.mouldedPlastic,
      },
    ],
    repeats: [
      {
        // A tooth at each end, and between them as many as leave the gap open.
        parts: ["tooth"],
        at: { part: null, offset: { z: scaled(0.5, toothWidth) } },
        course: {
          type: "line",
          along: "z",
          align: "min",
          length: difference(length, toothWidth),
        },
        spacing: { least: sum(toothWidth, quantity("toothGap")) },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: toothHeight } },
        child: { part: "spine", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: null },
        child: { part: "tooth", align: { y: "min" } },
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "half",
        at: {
          part: "spine",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: thickness,
        length,
      },
      {
        id: "face",
        at: {
          part: null,
          offset: { z: scaled(0.5, length) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        length,
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}

type Dimension = GroomingPropDrawDimension;
