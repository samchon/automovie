import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { WORN_PROP_DRAW_UNITS } from "../wearable-geometry/WORN_PROP_DRAW_UNITS";
import { wornLimit } from "../worn-shared/wornLimit";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
import { hatPinch } from "./hatPinch";

/** A knitted beanie standing on its folded cuff, the dome above it. */
export function createBeanie(
  params: AutoMovieArchetypeHat.IBeanie,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHat.Affordance,
  AutoMovieArchetypeHat.Dimension
> {
  const { location, id, style, ...fixed } = params;
  const depth = wornSize("depth");
  const height = wornSize("height");
  const thickness = wornSize("thickness");
  const cuff = wornSize("cuffHeight");
  const rim = wornScale(0.5, depth);
  const inside = wornSub(rim, thickness);
  const side = wornScale(0.5, cuff);
  const color = "#7a3b3b";
  const segments = 32;
  return {
    type: "model",
    location,
    id: id ?? "wearable",
    name: "beanie",
    draw: {
      family: "hat",
      units: WORN_PROP_DRAW_UNITS,
      seed,
      fixed,
      limits: {
        depth: wornLimit("m", "A head has a width."),
        height: wornLimit("m", "A beanie has a height."),
        thickness: wornLimit("m", "The knit has a thickness."),
        cuffHeight: wornLimit("m", "A folded cuff has a height."),
        mass: wornLimit("kg", "A weighed beanie."),
      },
      constraints: [
        {
          terms: { depth: 1, thickness: -4 },
          minimum: 0,
          reason: "The knit leaves room for a head.",
        },
        {
          terms: { height: 1, cuffHeight: -1, thickness: -2 },
          minimum: 0,
          reason: "The dome stands above the cuff.",
        },
      ],
    },
    parts: [
      {
        id: "cuff",
        shape: {
          type: "loft",
          closed: true,
          outer: [
            { y: 0, radius: rim, segments },
            { y: cuff, radius: rim, segments },
          ],
          inner: [
            { y: 0, radius: inside, segments },
            { y: cuff, radius: inside, segments },
          ],
        },
        color,
        surface: "fabric",
      },
      {
        id: "crown",
        shape: {
          type: "dome",
          radii: { x: rim, y: wornSub(height, cuff), z: rim },
          wall: thickness,
          latitude: { from: 0, to: 90 },
          latitudes: 6,
          longitudes: 24,
        },
        color,
        surface: "fabric",
      },
    ],
    connections: [
      { parent: { part: null, offset: { y: cuff } }, child: { part: "crown" } },
    ],
    sites: [
      hatPinch(
        "hold",
        { x: wornScale(-1, rim), y: side },
        { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        thickness,
      ),
      hatPinch(
        "leftBrim",
        { x: rim, y: side },
        { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        thickness,
      ),
      hatPinch(
        "frontBrim",
        { y: side, z: rim },
        { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        thickness,
      ),
      {
        id: "wear",
        kind: "socket",
        at: {
          part: null,
          offset: { y: wornSub(height, thickness) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "crownTop",
        kind: "socket",
        at: {
          part: null,
          offset: { y: height },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "band",
        kind: "socket",
        at: {
          part: null,
          offset: { y: cuff },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: {
      mass: wornSize("mass"),
      material: "fabric",
      acoustic: "soft",
    },
  };
}
