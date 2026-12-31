import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelEllipticArc,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeSignPost } from "../../models/architecture/structure/AutoMovieArchetypeSignPost";
import { MEASURE } from "../authored-measures/MEASURE";
import { declaredSpan } from "../authored-measures/declaredSpan";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { dressOf } from "../sport-parts/dressOf";
import { STREET_COLORS } from "../street-fixtures/STREET_COLORS";
import { STREET_FIXTURE_BANDS } from "../street-fixtures/STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_MODELS } from "../street-fixtures/STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "../street-fixtures/STREET_FIXTURE_UNITS";
import { contactSite } from "./contactSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeSignPost.Dimension;
type Measure = IStandingBodies.Measure;

const UNITS = {
  blankThickness: STREET_FIXTURE_UNITS.blankThickness,
  diameter: STREET_FIXTURE_UNITS.diameter,
  head: STREET_FIXTURE_UNITS.head,
  height: STREET_FIXTURE_UNITS.height,
  mass: STREET_FIXTURE_UNITS.mass,
} as const;

/** Declare an upright square post carrying a sign blank as a reusable part. */
export function declareSignPostPart(
  params: AutoMovieArchetypeSignPost.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    model,
    source = "published",
    outline,
    colors: chosen,
    ...stated
  } = params;
  const colors = { ...STREET_COLORS.signPost, ...chosen };
  const published =
    source === "specimen"
      ? AutoMovieArchetypeSignPost.REFERENCE
      : {
          ...AutoMovieArchetypeSignPost.REFERENCE,
          ...STREET_FIXTURE_MODELS.signPost[model ?? "STOP 30 in"].figures,
        };
  const ups: readonly number[] = outline?.map(({ y }) => y) ?? [-0.5, 0.5];
  const xs: readonly number[] = outline?.map(({ x }) => x) ?? [-0.5, 0.5];
  const { minimum: minY, middle: midY, length: spanY } = declaredSpan(ups);
  const { middle: midX, length: spanX } = declaredSpan(xs);
  return declareDrawnPart<Dimension>(
    {
      family: "signPost",
      units: UNITS,
      bands: STREET_FIXTURE_BANDS.signPost,
      limits: {
        diameter: authoredLimit("m", "The sign post has a side width."),
        height: authoredLimit("m", "The sign post stands above the ground."),
        head: authoredLimit("m", "The sign blank has a size."),
        blankThickness: authoredLimit("m", "The sign blank has a thickness."),
        mass: authoredLimit("kg", "The sign post has a mass."),
      },
    },
    sized<Dimension>(published, stated),
    ({ blankThickness, diameter, head, height, mass }) => {
      const halfHead: Measure = MEASURE.times(0.5, head);
      const octagon: IAutoMovieModelDeclaration.IBind<IAutoMovieModelEllipticArc, string> = {
        center: { x: 0, y: 0 },
        radii: { x: halfHead, y: halfHead },
        from: 22.5,
        to: 382.5,
        segments: 8,
        touch: "face",
      };
      const blankHeight: Measure = MEASURE.times(spanY, head);
      const blankWidth: Measure = MEASURE.times(spanX, head);
      const postHeight: Measure = MEASURE.plus(height, blankHeight);
      const signOriginY: Measure = MEASURE.less(height, MEASURE.times(minY, head));
      const signCenterZ: Measure = MEASURE.plus(MEASURE.times(0.5, diameter), MEASURE.times(0.5, blankThickness));
      const faceZ: Measure = MEASURE.plus(MEASURE.times(0.5, diameter), blankThickness);
      return declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids: {
              post: {
                shape: { type: "box", width: diameter, height: postHeight, depth: diameter },
                at: [0, MEASURE.times(0.5, postHeight), 0],
                material: "composite",
                color: colors.post,
                weight: { type: "allocated" },
                drawing: dressOf(FIXTURE_DETAILS.signPost, "post"),
              },
              sign: {
                shape: {
                  type: "extrusion",
                  outer:
                    outline?.map(({ x, y }) => ({
                      x: MEASURE.times(x, head),
                      y: MEASURE.times(y, head),
                    })) ?? [octagon],
                  depth: blankThickness,
                },
                at: [0, signOriginY, signCenterZ],
                material: "composite",
                color: colors.sign,
                weight: { type: "allocated" },
              },
            },
            sites: {
              face: padSite(
                [blankWidth, blankHeight],
                [MEASURE.times(midX, head), MEASURE.plus(signOriginY, MEASURE.times(midY, head)), faceZ],
                facing("+z", "+x"),
              ),
              post: contactSite(
                { type: "ledge", length: height, thickness: diameter },
                [0, MEASURE.times(0.5, height), 0],
                facing("+z", "+y"),
              ),
            },
          },
        },
        totalKg: mass,
      });
    },
  );
}
