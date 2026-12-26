import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import { SEESAW_UNITS } from "./SEESAW_UNITS";
import { declareSeesawBeam } from "./declareSeesawBeam";

/** A beam with two seats that rocks on a post. */
export function declareSeesaw(
  params: AutoMovieArchetypeSeesaw.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSeesaw.Affordance, Dimension> {
  const { location, id, colors: chosen, ...sizes } = params;
  const colors = { ...FIXTURE_COLORS.seesaw, ...chosen };
  const beam = declareSeesawBeam(colors);
  const post = quantity<Dimension>("postWidth");
  return {
    type: "model",
    location,
    id: id ?? "seesaw",
    name: "seesaw",
    draw: authoredDraw<Dimension>(
      "seesaw",
      SEESAW_UNITS,
      sizes,
      undefined,
      [
        {
          terms: { pivot: 1, beamDepth: -0.5 },
          minimum: 0,
          open: "minimum",
          reason: "The beam rocks above the ground.",
        },
        {
          terms: { length: 1, postWidth: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The beam reaches beyond its post.",
        },
        // An order along the beam: two handles past one another are apart too.
        {
          terms: {
            length: 1,
            seatDepth: -2,
            handleInset: -2,
            handleDiameter: -1,
          },
          minimum: 0,
          open: "minimum",
          reason: "The two handles stand on their own sides of the pivot.",
        },
        // The holds lie on the bar's axis, level with the post's top, so they
        // touch the post even where they cross it.
        {
          terms: { gripOffset: 1, gripLength: -0.5, handleDiameter: -0.5 },
          minimum: 0,
          reason: "Each hand holds the bar on its own side of the post.",
        },
        {
          terms: { mass: 1, beamMass: -1 },
          minimum: 0,
          reason: "The beam is a part of the seesaw's mass.",
        },
      ],
    ),
    relations: beam.relations,
    parts: [
      {
        id: "post",
        color: colors.post,
        shape: {
          type: "box",
          width: post,
          height: difference(
            quantity<Dimension>("pivot"),
            scaled(0.5, quantity<Dimension>("beamDepth")),
          ),
          depth: post,
        },
      },
      ...beam.parts,
    ],
    connections: [
      { parent: { part: null }, child: { part: "post", align: { y: "min" } } },
      ...beam.connections,
    ],
    fits: beam.fits,
    joints: beam.joints,
    sites: touching(beam.sites),
    physics: {
      mass: quantity<Dimension>("mass"),
      shares: [
        {
          parts: beam.parts.map((part) => part.id),
          mass: quantity<Dimension>("beamMass"),
        },
      ],
      material: "steel",
    },
  };
}

type Dimension = AutoMovieArchetypeSeesaw.Dimension;
