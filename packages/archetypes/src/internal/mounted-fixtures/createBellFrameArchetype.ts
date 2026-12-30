import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";
import { projected } from "../authored-measures/projected";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { authoredDraw } from "../device-parts/authoredDraw";
import { BELL_FRAME_UNITS } from "./BELL_FRAME_UNITS";
import { BELL_PROFILE } from "./BELL_PROFILE";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import { declareBellFrame } from "./declareBellFrame";

/** Declare a civic bell in an open timber frame. */
export function createBellFrameArchetype(
  params: AutoMovieArchetypeBellFrame.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBellFrame.Affordance, Dimension> {
  const { location, id, bell, colors, ...fixed } = params;
  const form = { ...BELL_PROFILE, ...bell };
  const { crown, flareHeight, lipHeight } = form;
  return declareBellFrame(
    location,
    id,
    form,
    authoredDraw<Dimension>(
      "bell frame",
      BELL_FRAME_UNITS,
      fixed,
      seed,
      [
        {
          terms: { depth: 1, postWidth: -2 },
          minimum: 0,
          open: "minimum",
          reason: "The side beams run from post to post.",
        },
        {
          terms: { bellDiameter: { operator: "*", left: 0.5, right: crown }, bellWall: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The bell is hollow up to its crown.",
        },
        {
          terms: {
            bellHeight: { operator: "-", left: { operator: "-", left: 1, right: flareHeight }, right: lipHeight },
            bellWall: -1,
          },
          minimum: 0,
          open: "minimum",
          reason: "The bell's shoulder rises over its flare.",
        },
        {
          terms: { clapperDrop: 1, bellWall: 1, bellHeight: -1 },
          minimum: 0,
          reason: "The struck clapper hangs down to the lip.",
        },
      ],
      undefined,
      {
        eaves: scaled(1, quantity("postWidth")),
        clapperDrop: projected("clapperLength", "clapperTravel"),
      },
    ),
    { ...FIXTURE_COLORS.bellFrame, ...colors },
  );
}

type Dimension = AutoMovieArchetypeBellFrame.Dimension;
