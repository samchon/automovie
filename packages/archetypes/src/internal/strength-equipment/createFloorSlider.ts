import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFloorSlider } from "../../models/gym/AutoMovieArchetypeFloorSlider";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { FLOOR_SLIDER_UNITS } from "./FLOOR_SLIDER_UNITS";
import { STRENGTH_COLORS } from "./STRENGTH_COLORS";

/** A round plate that slides on the floor under a pad that holds a foot or a hand. */
export function createFloorSlider(
  params: AutoMovieArchetypeFloorSlider.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...STRENGTH_COLORS.floorSlider, ...params.colors };
  const diameter = quantity<Dimension>("diameter");
  const thickness = quantity<Dimension>("thickness");
  const base = quantity<Dimension>("base");
  const radius = scaled(0.5, diameter);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "floorSlider",
    name: "floor slider",
    draw: {
      family: "floorSlider",
      units: FLOOR_SLIDER_UNITS,
      seed,
      fixed: {
        diameter: params.diameter, thickness: params.thickness, base: params.base, mass: params.mass,
      },
      limits: {
        ...authoredLimits<Dimension>(FLOOR_SLIDER_UNITS, {
          diameter: "A slider is a round plate.",
          thickness: "A slider has two faces.",
          mass: "The slider is weighed.",
        }),
        base: {
          ...authoredLimit<Dimension>("m", "The plate slides under its pad."),
          maximum: "thickness", open: "both",
        },
      },
    },
    parts: [
      {
        id: "base",
        color: colors.plate,
        surface: params.underside,
        ...(params.friction === undefined ? {} : { friction: params.friction }),
        shape: { type: "strut", radius, from: { part: null }, to: { part: null, offset: { y: base } } },
      },
      {
        id: "pad",
        color: colors.pad,
        surface: params.topside,
        shape: {
          type: "strut", radius,
          from: { part: null, offset: { y: base } }, to: { part: null, offset: { y: thickness } },
        },
      },
    ],
    sites: touching([
      { id: "tread", at: { part: null, offset: { y: thickness } }, width: diameter, depth: diameter },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: params.underside },
  };
}
type Affordance = AutoMovieArchetypeFloorSlider.Affordance;

type Dimension = AutoMovieArchetypeFloorSlider.Dimension;
