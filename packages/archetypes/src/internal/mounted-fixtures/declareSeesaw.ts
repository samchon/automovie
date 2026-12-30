import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import { SEESAW_FIT } from "./SEESAW_FIT";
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
    rig: { symmetries: sidesAlike([["frontLeftGrip", "frontRightGrip"], ["rearLeftGrip", "rearRightGrip"]]) },
    location,
    id: id ?? "seesaw",
    name: "seesaw",
    draw: authoredDraw<Dimension>(
      "seesaw",
      SEESAW_UNITS,
      sizes,
      undefined,
      SEESAW_FIT,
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
