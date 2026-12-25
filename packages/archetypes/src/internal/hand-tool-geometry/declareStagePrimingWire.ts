import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStagePrimingWire } from "../../models/props/equipment/AutoMovieArchetypeStagePrimingWire";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import { STAGE_PRIMING_WIRE_COLORS } from "./STAGE_PRIMING_WIRE_COLORS";

/** An open ring with the pointed stem seated at its crown. */
export function declareStagePrimingWire(
  params: AutoMovieArchetypeStagePrimingWire.IParams,
  draw: IAutoMovieModelDraw<HandToolDrawDimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeStagePrimingWire.Affordance, HandToolDrawDimension> {
  const colors = { ...STAGE_PRIMING_WIRE_COLORS, ...params.colors };
  const wire = quantity<HandToolDrawDimension>("wire");
  const ring = quantity<HandToolDrawDimension>("ring");
  const length = quantity<HandToolDrawDimension>("length");
  const stem = difference<HandToolDrawDimension>(length, ring);
  const round = (
    y: 0 | IAutoMovieModelDeclaration.IArithmetic<HandToolDrawDimension>,
  ) =>
    Array.from({ length: SIDES }, (_, side) => {
      const turn: number = (2 * Math.PI * side) / SIDES;
      return {
        x: scaled(0.5 * Math.cos(turn), wire),
        y,
        z: scaled(0.5 * Math.sin(turn), wire),
      };
    });
  return {
    id: params.id ?? "tool",
    location: params.location,
    type: "model",
    name: "primingWire",
    draw,
    parts: [
      {
        id: "ring",
        color: colors.wire,
        surface: "steel",
        shape: {
          type: "torus",
          radius: scaled(0.5, difference(ring, wire)),
          tube: scaled(0.5, wire),
          sides: SIDES,
        },
      },
      {
        id: "stem",
        color: colors.wire,
        surface: "steel",
        shape: {
          type: "convex",
          points: [
            ...round(0),
            ...round(difference(stem, quantity("pointLength"))),
            { x: 0, y: stem, z: 0 },
          ],
        },
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: scaled(0.5, ring) },
          turn: { z: -90 },
        },
        child: { part: "ring" },
      },
      {
        parent: { part: null, offset: { y: length } },
        child: { part: "stem", align: { y: "max" } },
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "half",
        at: {
          part: "ring",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: wire,
        length: ring,
      },
      {
        id: "face",
        at: { part: "stem", align: { y: "max" } },
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
      rests: "steel",
    },
  };
}

/** Flat sides of the wire, round its ring as round its stem. */
const SIDES: number = 12;
