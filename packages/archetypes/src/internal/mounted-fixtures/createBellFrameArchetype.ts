import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { authoredDraw } from "../device-parts/authoredDraw";
import { BELL_FRAME_UNITS } from "./BELL_FRAME_UNITS";
import { BELL_PROFILE } from "./BELL_PROFILE";
import { declareBellFrame } from "./declareBellFrame";

/** Declare a civic bell in an open timber frame. */
export function createBellFrameArchetype(
  params: AutoMovieArchetypeBellFrame.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBellFrame.Affordance, Dimension> {
  const { location, id, bell, ...fixed } = params;
  const diameter = quantity<Dimension>("bellDiameter");
  const height = quantity<Dimension>("bellHeight");
  const form = { ...BELL_PROFILE, ...bell };
  const { drop, yoke, crown, flareHeight, lip, lipHeight, ball } = form;
  return declareBellFrame(
    location,
    id,
    form,
    // @todo Waits for the engine's relation to hold in every position between
    // the ends of a joint. Today it reads a joint at rest and at either end,
    // and a swinging bell comes nearest the plinth in between. Then `apart`
    // replaces the rows on the swinging bell and its clapper, and the laws they
    // read.
    authoredDraw<Dimension>(
      "bell frame",
      BELL_FRAME_UNITS,
      fixed,
      seed,
      [
        {
          terms: { width: 1, postWidth: -2, bellDiameter: -lip },
          minimum: 0,
          reason: "The bell swings between the posts.",
        },
        {
          terms: { depth: 1, postWidth: -2 },
          minimum: 0.01,
          reason: "The side beams run from post to post.",
        },
        {
          terms: {
            height: 1,
            roofRise: -1,
            postWidth: -1,
            bellDiameter: -0.5 * drop,
            mouthReach: -1,
            plinthHeight: -1,
          },
          minimum: 0,
          reason: "The swinging bell clears the plinth.",
        },
        {
          terms: {
            height: 1,
            roofRise: -1,
            postWidth: -1,
            bellDiameter: -0.5 * (drop + yoke + ball),
            bellWall: -1,
            clapperLength: -1,
            plinthHeight: -1,
          },
          minimum: 0,
          reason: "The clapper hangs clear of the plinth.",
        },
        {
          terms: { bellDiameter: 0.5 * crown, bellWall: -1 },
          minimum: 0.001,
          reason: "The bell is hollow up to its crown.",
        },
        {
          terms: {
            bellHeight: 1 - flareHeight - lipHeight,
            bellWall: -1,
          },
          minimum: 0.001,
          reason: "The bell's shoulder rises over its flare.",
        },
        {
          // A flare this steep lets a ball at the lip meet the lip first.
          terms: { bellHeight: 1, bellDiameter: -0.5 },
          minimum: 0,
          reason: "The bell is at least half as high as it is wide.",
        },
        {
          terms: {
            bellDiameter: 0.5 * (1 - ball),
            bellWall: -1,
            clapperThrow: -1,
          },
          minimum: 0,
          reason: "The clapper swings no further than to strike the lip.",
        },
        {
          terms: { clapperDrop: 1, bellWall: 1, bellHeight: -1 },
          minimum: 0,
          reason: "The struck clapper hangs down to the lip.",
        },
      ],
      undefined,
      {
        // The mouth's rim is the point of the bell farthest from its axle.
        mouthDrop: sum(scaled(0.5 * yoke, diameter), height),
        mouthRadius: scaled(0.5 * lip, diameter),
        mouthReach: { type: "distance", offsets: ["mouthDrop", "mouthRadius"] },

        clapperLean: difference<Dimension>(
          90,
          quantity<Dimension>("clapperTravel"),
        ),
        clapperThrow: {
          type: "projection",
          length: "clapperLength",
          angle: "clapperLean",
        },
        clapperDrop: {
          type: "projection",
          length: "clapperLength",
          angle: "clapperTravel",
        },
      },
    ),
  );
}

type Dimension = AutoMovieArchetypeBellFrame.Dimension;
