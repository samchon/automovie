import type { IAutoMovieFrameOffset, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { turnedBy } from "../../../internal/test/staging/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionToolUse } from "../../../templates/interaction/handling/AutoMovieMotionToolUse";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { inHand } from "./inHand";
import { stick } from "./stick";
import { upright } from "./upright";

/**
 * A hammer that beats, a saw that goes to and fro, a spoon that stirs and a screwdriver that turns
 * to and fro, each in the right hand for four alike strokes.
 *
 * Each tool is an even stick with the mass of the tool, whose working end is the site `top`. All
 * places, degrees and seconds are chosen.
 *
 * @todo What a tool does to its work waits for stuff that is cut, driven and mixed.
 */
export function toolCases(): readonly IStagedCase[] {
  return [
    // The head comes down from a slant onto the work.
    worked("hammer", { length: 0.3, mass: 0.675, period: 0.5, raised: [{ x: -0.2, y: 1.1, z: 0.42 }, turnedBy("x", 25)], places: [[0.45, { x: -0.2, y: 0.95, z: 0.5 }, turnedBy("x", 85)], [1, { x: -0.2, y: 1.1, z: 0.42 }, turnedBy("x", 25)]] }),
    worked("saw", { length: 0.36, mass: 0.45, period: 0.6, raised: [{ x: -0.2, y: 0.95, z: 0.55 }, LEVEL], places: [[0.5, { x: -0.2, y: 0.95, z: 0.71 }, LEVEL], [1, { x: -0.2, y: 0.95, z: 0.55 }, LEVEL]] }),
    // The spoon stands head down, and its end goes round.
    worked("stir", {
      length: 0.28, mass: 0.06, period: 0.7, raised: [round(0), DOWN],
      places: [[0.25, round(90), DOWN], [0.5, round(180), DOWN], [0.75, round(270), DOWN], [1, round(0), DOWN]],
    }),
    worked("screwdriver", { length: 0.22, mass: 0.14, period: 0.5, raised: [DRIVEN, LEVEL], places: [[0.5, DRIVEN, turnedAbout(60)], [1, DRIVEN, LEVEL]] }),
  ];
}

type IPlace = readonly [place: IAutoMovieVector3, attitude: IAutoMovieQuaternion];

/** One tool from where it hangs in the hand to its work, through its strokes, and back beside the body. */
function worked(tool: string, { length, mass, period, raised, places }: {
  readonly length: number; readonly mass: number; readonly period: number; readonly raised: IPlace; readonly places: readonly (readonly [share: number, ...IPlace])[];
}): IStagedCase {
  const end = onPart("tool", "top");
  const [first, ...others] = places.map(([share, ...place]) => {
    const { arrives: _, stance: __, ...target } = comesTo(end, placed(place), 0);
    return { ...target, share, sets: null };
  });
  return companyCase(`tool-${tool}`, {
    seconds: 0.3 + 0.6 + 4 * period + 0.5 + 0.3, boxes: [stick.loose(stick({ id: "tool", radius: RADIUS, length, mass }))],
    does: () => [
      inHand.holds("tool", barGrip.join("right", { on: upright(shifted(onPart("tool", "middle"), { y: 0.05 - length / 2 })), radius: RADIUS, hold: "firm" })),
      AutoMovieMotionToolUse.useTool({
        id: "works", location: here(), from: at(STAGE_START.id, 0.3), bearings: [], balanced: [], ready: comesTo(end, placed(raised), 0.6),
        stroke: { places: [first!, ...others], touches: [], period: { least: period, most: period }, count: 4 },
        returns: comesTo(end, placed([{ x: -0.28, y: 0.95, z: 0.35 }, LEVEL]), 0.5),
      }),
    ],
  });
}

function placed([place, attitude]: IPlace): IAutoMovieFrameOffset {
  return shifted(worldAt(place), undefined, attitude);
}

/** The end of the spoon on its circle in the pot, some degrees round. */
function round(degrees: number): IAutoMovieVector3 {
  const turn: number = (degrees * Math.PI) / 180;
  return { x: -0.15 + 0.055 * Math.sin(turn), y: 0.88, z: 0.42 + 0.055 * Math.cos(turn) };
}

/** A tool that points ahead and is turned about its own length. */
function turnedAbout(degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  const { x, w } = LEVEL;
  // First about the length of the tool, then over ahead.
  return { x: x * Math.cos(half), y: w * Math.sin(half), z: x * Math.sin(half), w: w * Math.cos(half) };
}

/** Pointing ahead, and pointing down. */
const LEVEL: IAutoMovieQuaternion = turnedBy("x", 90);
const DOWN: IAutoMovieQuaternion = turnedBy("x", 165);

/** Where the tip of the screwdriver stays. */
const DRIVEN: IAutoMovieVector3 = { x: -0.2, y: 1.15, z: 0.6 };

/** Metres from the middle line of every handle to its surface. */
const RADIUS: number = 0.014;
