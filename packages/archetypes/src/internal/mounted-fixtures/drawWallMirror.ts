import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { FIXTURE_SIZES } from "./FIXTURE_SIZES";
import { MIRROR_BANDS } from "./MIRROR_BANDS";
import { MIRROR_SIZES } from "./MIRROR_SIZES";
import { MIRROR_UNITS } from "./MIRROR_UNITS";

/** The sizes of a wall mirror: one of its maker's, or its author's own. */
export function drawWallMirror(
  params: AutoMovieArchetypeMirror.IKindParams<"wall">,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  return {
    family: "mirror",
    units: MIRROR_UNITS,
    seed,
    fixed: { ...params, glass: params.glass ?? FIXTURE_SIZES.mirror.glass },
    limits: {
      mass: authoredLimit("kg", "The complete mirror has a weight."),
      glass: authoredLimit("m", "The glass has a thickness."),
      bottom: authoredLimit("m", "The glass hangs above the floor."),
    },
    constraints: ROWS,
    choices: {
      source: specimenChoice<Dimension>(
        params.source,
        MIRROR_BANDS.wall,
        MIRROR_UNITS,
        undefined,
        {
          fixes: ["width", "height"],
          choices: {
            size: {
              value: params.size,
              options: Object.fromEntries(
                Object.entries(MIRROR_SIZES.wall).map(([name, figures]) => [
                  name,
                  { figures },
                ]),
              ),
            },
          },
        },
      ),
      parts: foreignSizes(MIRROR_UNITS, [
        "width",
        "height",
        "bottom",
        "frame",
        "offset",
        "glass",
        "mass",
      ]),
    },
  };
}

type Dimension = AutoMovieArchetypeMirror.Dimension;

const ROWS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { width: 1, frame: -2 },
    minimum: 0,
    open: "minimum",
    reason: "The frame leaves a glass to look into.",
  },
  {
    terms: { height: 1, frame: -2 },
    minimum: 0,
    open: "minimum",
    reason: "The frame leaves a glass to look into.",
  },
  {
    terms: { bottom: 1, frame: -1 },
    minimum: 0,
    reason: "The frame hangs above the floor.",
  },
  {
    terms: { offset: 1, glass: -1 },
    minimum: 0,
    reason: "The glass lies within its frame's depth.",
  },
];
