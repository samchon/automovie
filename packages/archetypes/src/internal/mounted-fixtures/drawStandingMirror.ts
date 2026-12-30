import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import { pickSizes } from "../authored-measures/pickSizes";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { optionalLimit } from "../authored-measures/optionalLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { FIXTURE_SIZES } from "./FIXTURE_SIZES";
import { MIRROR_BANDS } from "./MIRROR_BANDS";
import { MIRROR_BUILD } from "./MIRROR_BUILD";
import { standingMirrorFit } from "./standingMirrorFit";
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
    fixed: {
      ...pickSizes<Dimension, number>(params, Object.keys(MIRROR_UNITS) as Dimension[]),
      glass: params.glass ?? FIXTURE_SIZES.mirror.glass,
    },
    limits: {
      mass: authoredLimit("kg", "The complete mirror has a weight."),
      glass: authoredLimit("m", "The glass has a thickness."),
      panel: authoredLimit("m", "The panel and its feet have a thickness."),
      foot: authoredLimit("m", "The feet have a height."),
      post: optionalLimit("m", "The posts have a width."),
      pivot: optionalLimit("m", "The panel hangs on pins above the floor."),
      tilt: optionalLimit("degrees", "The panel tilts so far to either side."),
    },
    constraints: standingMirrorFit(
      params.post !== undefined,
      params.pivot !== undefined,
      params.build?.play ?? MIRROR_BUILD.play,
    ),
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
