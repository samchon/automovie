import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTap } from "../../models/architecture/interior/AutoMovieArchetypeTap";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { TAP_BANDS } from "./TAP_BANDS";
import { TAP_COLORS } from "./TAP_COLORS";
import { TAP_UNITS } from "./TAP_UNITS";

/** A single-lever mixer tap of a sink or a basin. */
export function createTapArchetype(
  params: AutoMovieArchetypeTap.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTap.Affordance, Dimension> {
  const { location, id, source, colors: stated, ...fixed } = params;
  const colors = { ...TAP_COLORS, ...stated };
  const height = quantity<Dimension>("height");
  const radius = scaled(0.5, quantity<Dimension>("spoutDiameter"));
  const back = scaled(-1, radius);
  const axis = sum(quantity<Dimension>("outlet"), radius);
  const edge = scaled(-0.5, quantity<Dimension>("diameter"));
  const leverWidth = quantity<Dimension>("leverWidth");
  const leverHeight = quantity<Dimension>("leverHeight");
  return {
    type: "model",
    location,
    id: id ?? "tap",
    name: "mixer tap",
    draw: {
      family: "tap",
      units: TAP_UNITS,
      seed,
      fixed,
      limits: {
        diameter: authoredLimit("m", "The body has a diameter."),
        spoutDiameter: {
          ...authoredLimit("m", "The spout is no thicker than the body."),
          maximum: "diameter",
        },
        leverWidth: authoredLimit("m", "The lever has a width."),
        leverHeight: authoredLimit("m", "The lever has a height."),
        leverDepth: authoredLimit("m", "The lever has a depth."),
        turn: authoredLimit("degrees", "The lever turns from cold to hot."),
        lift: authoredLimit("degrees", "The lever lifts to let the water run."),
        mass: authoredLimit("kg", "The mixer has a mass."),
      },
      choices: {
        source: specimenChoice<Dimension>(source, TAP_BANDS, TAP_UNITS),
      },
      constraints: [
        {
          // The mouth's centre must leave its rear lip clear of the body.
          terms: { reach: 1, diameter: -0.5, spoutDiameter: -0.5 },
          minimum: 0,
          open: "minimum",
          reason: "The outlet clears the body.",
        },
      ],
    },
    // The lever turns and lifts over the spout.
    relations: [{ type: "apart", things: ["spout"], from: ["lever"] }],
    parts: [
      {
        id: "body",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("diameter")),
          from: { part: null },
          to: { part: null, offset: { y: height } },
        },
        color: colors.body,
      },
      {
        id: "spout",
        shape: {
          type: "strut",
          radius,
          // Out of the round body's axis, so the two join all round the spout.
          from: { part: null, offset: { y: axis } },
          to: {
            part: null,
            offset: { y: axis, z: sum(quantity<Dimension>("reach"), radius) },
          },
        },
        color: colors.body,
      },
      {
        id: "lever",
        shape: {
          type: "box",
          width: leverWidth,
          height: leverHeight,
          depth: quantity<Dimension>("leverDepth"),
        },
        color: colors.lever,
      },
    ],
    connections: [
      {
        // Forward from the body's back edge, where it lifts.
        parent: { part: null, offset: { y: height, z: edge } },
        child: { part: "lever", align: { y: "min", z: "min" } },
      },
    ],
    // The spout starts on the round body's axis.
    fits: [
      {
        parts: ["body", "spout"],
        depth: scaled(0.5, quantity<Dimension>("diameter")),
      },
    ],
    joints: [
      {
        id: "lever",
        kind: "hinge",
        // On the body's axis, a lever's height above its top.
        at: {
          part: "body",
          align: { y: "max" },
          offset: { y: leverHeight },
        },
        carries: [],
        aperture: leverWidth,
        travel: quantity<Dimension>("turn"),
      },
      {
        id: "lift",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: height, z: edge },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["lever"],
        rides: "lever",
        travel: quantity<Dimension>("lift"),
      },
    ],
    sites: touching([
      {
        id: "mouth",
        // Under the spout's end, one radius back from its tip.
        at: {
          part: "spout",
          align: { y: "max" },
          axes: "model",
          offset: { y: back, z: back },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}

type Dimension = AutoMovieArchetypeTap.Dimension;
