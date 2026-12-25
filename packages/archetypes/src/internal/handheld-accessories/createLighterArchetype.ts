import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSmoking } from "../../models/props/equipment/AutoMovieArchetypeSmoking";
import type { AutoMovieArchetypeLighter } from "../../models/props/household/AutoMovieArchetypeLighter";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { LIGHTER_BUILD } from "./LIGHTER_BUILD";
import { LIGHTER_COLORS } from "./LIGHTER_COLORS";
import { drawSmoking } from "./drawSmoking";

/**
 * A pocket lighter standing on its base, its spark wheel across the top and its
 * gas button behind the wheel, toward `-Z`.
 */
export function createLighterArchetype(
  params: AutoMovieArchetypeLighter.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLighter.Affordance, Dimension> {
  const build = { ...LIGHTER_BUILD, ...params.build };
  const colors = { ...LIGHTER_COLORS, ...params.colors };
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("diameter");
  const diameter = quantity<Dimension>("wheelDiameter");
  const wheel = scaled<Dimension>(0.5, diameter);
  // The body is what the wheel leaves of the height.
  const body = difference<Dimension>(quantity("length"), diameter);
  const side = scaled<Dimension>(0.5, quantity("wheelWidth"));
  const axle = scaled<Dimension>(build.wheel, depth);
  const flame = {
    y: sum<Dimension>(diameter, quantity("flameHeight")),
    z: scaled<Dimension>(build.flame, depth),
  } as const;
  const top = { part: "body", align: { y: "max" } } as const;
  const pressed = { part: "valve", align: { y: "max" } } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "lighter",
    name: "lighter",
    draw: drawSmoking(
      "lighter",
      { buttonTravel: BUTTON_TRAVEL, flameHeight: FLAME_HEIGHT, ...params },
      seed,
    ),
    parts: [
      {
        id: "body",
        shape: { type: "box", width, height: body, depth },
        color: colors.body,
      },
      {
        id: "wheel",
        shape: {
          type: "strut",
          radius: wheel,
          from: {
            ...top,
            offset: { x: scaled<Dimension>(-1, side), y: wheel, z: axle },
          },
          to: { ...top, offset: { x: side, y: wheel, z: axle } },
        },
        color: colors.wheel,
      },
      boxPart<Dimension>(
        "valve",
        scaled(build.button, width),
        quantity("buttonHeight"),
        quantity("buttonDepth"),
        colors.button,
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
      {
        parent: { part: "body", align: { y: "max", z: "min" } },
        child: { part: "valve", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      {
        id: "wheel",
        kind: "hinge",
        at: {
          ...top,
          offset: { y: wheel, z: axle },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: build.strike,
        carries: ["wheel"],
      },
      {
        id: "valve",
        kind: "slider",
        axis: PRESSED,
        at: pressed,
        travel: quantity("buttonTravel"),
        carries: ["valve"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "body",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: depth,
        length: body,
      },
      { id: "valvePad", at: pressed },
      {
        id: "flame",
        at: { ...top, offset: flame },
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "soft",
    },
  };
}

type Dimension = AutoMovieArchetypeSmoking.Dimension;
/** An estimated press of the gas button and the flame's place above it, metres. */
const BUTTON_TRAVEL: number = 0.003;

const FLAME_HEIGHT: number = 0.015;
