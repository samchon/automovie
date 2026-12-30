import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCymbal } from "../../models/music/AutoMovieArchetypeCymbal";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { CYMBAL_COLORS } from "./CYMBAL_COLORS";
import { CYMBAL_DEFAULTS } from "./CYMBAL_DEFAULTS";

/**
 * A suspended cymbal on a straight tripod stand, rocking on the felt that lies
 * on the mast's top.
 *
 * The caller authors the plate's height and thickness, the bell, the stand and
 * the mass, and may state the diameter, the felt, the rock and the colours.
 *
 * @reference [Zildjian, Drum Method, lesson 11](https://ae.zildjian.com/wp-content/uploads/Zildjian_Drum_Method_Lesson_11.pdf):
 *   the crash's 16 in and the raised bell at its middle.
 */
export function createCymbal(
  params: AutoMovieArchetypeCymbal.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCymbal.Affordance, never> {
  const { height, thickness, joint, leg, felt = CYMBAL_DEFAULTS.felt, tilt = CYMBAL_DEFAULTS.tilt } =
    params;
  const underside = difference<never>(height, thickness);
  const paint = { ...CYMBAL_COLORS, ...params.colors };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cymbal",
    name: "mounted cymbal",
    draw: { family: "cymbal", units: {} },
    parts: [
      {
        id: "plate",
        shape: {
          type: "strut",
          radius: scaled<never>(0.5, params.diameter ?? CYMBAL_DEFAULTS.diameter),
          from: { part: null, offset: { y: underside } },
          to: { part: null, offset: { y: height } },
        },
        color: paint.plate,
      },
      {
        id: "bell",
        shape: {
          type: "strut",
          radius: params.bellRadius,
          from: { part: "plate", align: { y: "max" } },
          to: { part: "plate", align: { y: "max" }, offset: { y: params.bellRise } },
        },
        color: paint.plate,
      },
      {
        id: "felt",
        shape: {
          type: "strut",
          radius: params.feltRadius ?? scaled<never>(2, params.mastRadius),
          from: { part: "plate", align: { y: "min" }, offset: { y: scaled<never>(-1, felt) } },
          to: { part: "plate", align: { y: "min" } },
        },
        color: paint.felt,
      },
      {
        id: "mast",
        shape: {
          type: "strut",
          radius: params.mastRadius,
          from: { part: null, offset: { y: joint } },
          to: { part: null, offset: { y: difference<never>(underside, felt) } },
        },
        color: paint.stand,
      },
      {
        id: "leg",
        shape: {
          type: "strut",
          radius: leg,
          from: { part: null, offset: { y: joint } },
          to: { part: null, offset: { y: leg }, reach: { z: params.reach } },
          round: true,
        },
        color: paint.stand,
      },
    ],
    repeats: [
      { parts: ["leg"], course: { type: "circle" }, count: 3, first: 1 },
    ],
    // The rocking plate presses its felt and never meets the mast.
    relations: [{ type: "apart", things: ["plate"], from: ["mast"] }],
    fits: [
      { parts: ["leg", "mast"], depth: larger(leg, params.mastRadius) },
    ],
    joints: [
      {
        // A blow on the edge at `-Z` drives that edge down.
        id: "tilt",
        kind: "hinge",
        at: {
          part: "felt",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: tilt,
        reverse: tilt,
        carries: ["plate", "bell"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "edge",
        at: { part: "plate", align: { y: "max", z: "min" } },
      },
      {
        id: "bell",
        at: { part: "bell", align: { y: "max" } },
      },
    ]),
    physics: { mass: params.mass, material: "composite", acoustic: "metal" },
  };
}
