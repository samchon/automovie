import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { optionalLimit } from "../authored-measures/optionalLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { FIXTURE_SIZES } from "./FIXTURE_SIZES";
import { MIRROR_BANDS } from "./MIRROR_BANDS";
import { MIRROR_UNITS } from "./MIRROR_UNITS";

/** The sizes of a standing mirror: its maker's, or its author's own. */
export function drawStandingMirror(
  params: AutoMovieArchetypeMirror.IKindParams<"cheval">,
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
      panel: authoredLimit("m", "The panel and its feet have a thickness."),
      foot: authoredLimit("m", "The feet have a height."),
      post: optionalLimit("m", "The posts have a width."),
      pivot: optionalLimit("m", "The panel hangs on pins above the floor."),
      tilt: optionalLimit("degrees", "The panel tilts so far to either side."),
    },
    constraints: [
      {
        // A post without a width of its own is as wide as the panel is thick.
        terms:
          params.post === undefined
            ? { width: 1, panel: -2 }
            : { width: 1, post: -2 },
        minimum: 0,
        open: "minimum",
        reason: "The two posts leave room for a glass between them.",
      },
      ...ROWS,
      ...(params.pivot === undefined ? [] : PIVOT_ROWS),
    ],
    choices: {
      source: specimenChoice<Dimension>(
        params.source,
        MIRROR_BANDS.cheval,
        MIRROR_UNITS,
      ),
      parts: foreignSizes(MIRROR_UNITS, [
        "width", "height", "depth", "panel", "foot", "post", "pivot", "tilt",
        "glass", "mass",
      ]),
    },
  };
}

type Dimension = AutoMovieArchetypeMirror.Dimension;

/** What keeps the glass and the feet at a positive size. */
const ROWS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { depth: 1, panel: -1 },
    minimum: 0,
    reason: "The feet reach before and behind the panel.",
  },
  {
    terms: { height: 1, foot: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The panel stands over its feet.",
  },
  {
    terms: { panel: 1, glass: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The glass has a board behind it.",
  },
];

/** What holds for pins at a height of the author's. */
const PIVOT_ROWS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { pivot: 1, foot: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The panel hangs on pins over its lower edge.",
  },
  {
    terms: { height: 1, pivot: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The panel hangs on pins under its upper edge.",
  },
];
