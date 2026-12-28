import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelEllipticArc,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeSignPost as SignPost } from "../../models/architecture/structure/AutoMovieArchetypeSignPost";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { catalogued } from "../part-templates/mechanism/catalogued";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { dressOf } from "../sport-parts/dressOf";
import { STREET_COLORS } from "../street-fixtures/STREET_COLORS";
import { STREET_FIXTURE_BANDS } from "../street-fixtures/STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_MODELS } from "../street-fixtures/STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "../street-fixtures/STREET_FIXTURE_UNITS";
import { padSite } from "./padSite";

type Dimension = SignPost.Dimension;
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
  params: SignPost.IPartParams = {},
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
      ? SignPost.REFERENCE
      : {
          ...SignPost.REFERENCE,
          ...catalogued(STREET_FIXTURE_MODELS.signPost, model).figures,
        };
  const ups: readonly number[] = outline?.map(({ y }) => y) ?? [-0.5, 0.5];
  const xs: readonly number[] = outline?.map(({ x }) => x) ?? [-0.5, 0.5];
  const minY: number = Math.min(...ups);
  const maxY: number = Math.max(...ups);
  const minX: number = Math.min(...xs);
  const maxX: number = Math.max(...xs);
  const spanY: number = maxY - minY;
  const spanX: number = maxX - minX;
  const midX: number = 0.5 * (minX + maxX);
  const midY: number = 0.5 * (minY + maxY);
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
      const halfHead: Measure = M.times(0.5, head);
      const octagon: IAutoMovieModelDeclaration.IBind<IAutoMovieModelEllipticArc, string> = {
        center: { x: 0, y: 0 },
        radii: { x: halfHead, y: halfHead },
        from: 22.5,
        to: 382.5,
        segments: 8,
        touch: "face",
      };
      const blankHeight: Measure = M.times(spanY, head);
      const blankWidth: Measure = M.times(spanX, head);
      const postHeight: Measure = M.plus(height, blankHeight);
      const signOriginY: Measure = M.less(height, M.times(minY, head));
      const signCenterZ: Measure = M.plus(M.times(0.5, diameter), M.times(0.5, blankThickness));
      const faceZ: Measure = M.plus(M.times(0.5, diameter), blankThickness);
      return declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids: {
              post: {
                shape: { type: "box", width: diameter, height: postHeight, depth: diameter },
                at: [0, M.times(0.5, postHeight), 0],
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
                      x: M.times(x, head),
                      y: M.times(y, head),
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
                [M.times(midX, head), M.plus(signOriginY, M.times(midY, head)), faceZ],
                facing("+z", "+x"),
              ),
              post: {
                at: [0, M.times(0.5, height), 0],
                turn: facing("+z", "+y"),
                surface: { type: "span", length: height, radius: M.times(0.5, diameter) },
                width: height,
              },
            },
          },
        },
        totalKg: mass,
      });
    },
  );
}
