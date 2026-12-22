import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { WORN_PROP_DRAW_UNITS } from "../wearable-geometry/WORN_PROP_DRAW_UNITS";
import { wornAdd } from "../worn-shared/wornAdd";
import { wornLimit } from "../worn-shared/wornLimit";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
import { hatPinch } from "./hatPinch";

/** A baseball cap standing on its crown's rim, the visor toward `+Z`. */
export function createBaseballCap(
  params: AutoMovieArchetypeHat.ICap,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHat.Affordance,
  AutoMovieArchetypeHat.Dimension
> {
  const { location, id, style, ...fixed } = params;
  const depth = wornSize("depth");
  const height = wornSize("height");
  const thickness = wornSize("thickness");
  const visor = wornSize("visorLength");
  const rim = wornScale(0.5, depth);
  const half = wornScale(0.5, thickness);
  const inside = wornSub(rim, thickness);
  const tip = wornAdd(rim, visor);
  const color = "#27496d";
  return {
    type: "model",
    location,
    id: id ?? "wearable",
    name: "baseball cap",
    draw: {
      family: "hat",
      units: WORN_PROP_DRAW_UNITS,
      seed,
      fixed,
      limits: {
        depth: wornLimit("m", "A head has a width."),
        height: wornLimit("m", "A crown has a height."),
        thickness: wornLimit("m", "The cloth has a thickness."),
        visorLength: wornLimit("m", "A visor stands before the crown."),
        mass: wornLimit("kg", "A weighed cap."),
      },
      constraints: [
        {
          terms: { depth: 1, thickness: -4 },
          minimum: 0,
          reason: "The crown wall leaves room for a head.",
        },
        {
          terms: { height: 1, thickness: -2 },
          minimum: 0,
          reason: "The crown wall leaves room above the rim.",
        },
      ],
    },
    parts: [
      {
        id: "crown",
        shape: {
          type: "dome",
          radii: { x: rim, y: height, z: rim },
          wall: thickness,
          latitude: { from: 0, to: 90 },
          latitudes: 6,
          longitudes: 24,
        },
        color,
        surface: "fabric",
      },
      {
        id: "visor",
        shape: {
          type: "extrusion",
          outer: [
            {
              center: { x: 0, y: 0 },
              radii: { x: rim, y: tip },
              from: 0,
              to: 180,
              segments: 24,
            },
            {
              center: { x: 0, y: 0 },
              radii: { x: inside, y: inside },
              from: 180,
              to: 0,
              segments: 24,
            },
          ],
          depth: thickness,
        },
        color,
        surface: "fabric",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: half }, turn: { x: 90 } },
        child: { part: "visor" },
      },
    ],
    sites: [
      hatPinch(
        "hold",
        { x: wornScale(-1, rim), y: half },
        { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        thickness,
      ),
      hatPinch(
        "leftBrim",
        { x: rim, y: half },
        { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        thickness,
      ),
      hatPinch(
        "frontBrim",
        { y: half, z: tip },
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
          offset: { y: thickness },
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
