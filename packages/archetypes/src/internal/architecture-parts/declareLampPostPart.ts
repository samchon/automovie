import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeLampPost as LampPost } from "../../models/architecture/structure/AutoMovieArchetypeLampPost";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { STREET_COLORS } from "../street-fixtures/STREET_COLORS";
import { STREET_FIXTURE_BANDS } from "../street-fixtures/STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_UNITS } from "../street-fixtures/STREET_FIXTURE_UNITS";
import { gripSite } from "./gripSite";
import { pointSite } from "./pointSite";

type Dimension = LampPost.Dimension;
type Measure = IStandingBodies.Measure;

const UNITS = {
  base: STREET_FIXTURE_UNITS.base,
  baseHeight: STREET_FIXTURE_UNITS.baseHeight,
  diameter: STREET_FIXTURE_UNITS.diameter,
  head: STREET_FIXTURE_UNITS.head,
  headHeight: STREET_FIXTURE_UNITS.headHeight,
  height: STREET_FIXTURE_UNITS.height,
  mass: STREET_FIXTURE_UNITS.mass,
  top: STREET_FIXTURE_UNITS.top,
} as const;

/** Declare a lamp post with its ground base, tapered shaft and post-top luminaire as a reusable part. */
export function declareLampPostPart(
  params: LampPost.IPartParams = {},
): IAutoMoviePartAssembly {
  const { colors: chosen, ...stated } = params;
  const colors = { ...STREET_COLORS.lampPost, ...chosen };
  return declareDrawnPart<Dimension>(
    {
      family: "lampPost",
      units: UNITS,
      bands: STREET_FIXTURE_BANDS.lampPost,
      limits: {
        mass: authoredLimit("kg", "The lamp post has a mass."),
      },
      constraints: [
        {
          terms: { height: 1, baseHeight: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The shaft rises out of its base.",
        },
      ],
    },
    sized<Dimension>(LampPost.REFERENCE, stated),
    ({ base, baseHeight, diameter, head, headHeight, height, mass, top }) => {
      const shaftHeight: Measure = M.less(height, baseHeight);
      return declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids: {
              base: {
                shape: roundRod(baseHeight, M.times(0.5, base)),
                material: "composite",
                color: colors.post,
                weight: { type: "allocated" },
                drawing: dressOf(FIXTURE_DETAILS.lampPost, "base"),
              },
              shaft: {
                shape: roundRod(shaftHeight, M.times(0.5, diameter), M.times(0.5, top)),
                at: [0, baseHeight, 0],
                material: "composite",
                color: colors.post,
                weight: { type: "allocated" },
              },
              luminaire: {
                shape: roundRod(headHeight, M.times(0.5, head)),
                at: [0, height, 0],
                material: "composite",
                color: colors.luminaire,
                weight: { type: "allocated" },
                drawing: dressOf(FIXTURE_DETAILS.lampPost, "luminaire"),
              },
            },
            sites: {
              post: gripSite(
                shaftHeight,
                M.times(0.5, diameter),
                [0, M.plus(baseHeight, M.times(0.5, shaftHeight)), 0],
                facing("+z", "+y"),
              ),
              light: pointSite([0, M.plus(height, M.times(0.5, headHeight)), 0], facing("+y")),
            },
          },
        },
        totalKg: mass,
      });
    },
  );
}
