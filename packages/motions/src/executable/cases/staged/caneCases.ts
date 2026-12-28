import { AutoMovieArchetypeKerb, AutoMovieArchetypeRamp } from "@automovie/archetypes";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { bounded } from "../../../internal/statement/bounded";
import { at } from "../../../internal/statement/at";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { GROUND_TOP } from "./GROUND_TOP";
import { inclined } from "./inclined";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { goesAlong } from "./goesAlong";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { longCane } from "./longCane";
import { partModel } from "./partModel";
import { propAct } from "./propAct";
import { standsUntil } from "./standsUntil";

/**
 * Four steps with a long cane, whose tip is on the side of the foot that is behind whenever the
 * other one lands: drawn over the ground, or set down at each side. The way is straight, a bend that
 * is walked faster and faster, or a ramp.
 *
 * All places, degrees and seconds are chosen.
 */
export function caneCases(): readonly IStagedCase[] {
  return [
    walked("cane-constant-contact", { does: swept }),
    walked("cane-two-point-touch", {
      after: 1.6, things: () => [placeModel({ declaration: partModel("kerb", AutoMovieArchetypeKerb.part({ kind: "kerb", ...KERB })), at: { x: 0, y: 0, z: RISER + KERB.depth }, facing: 180, fixed: true })],
      // Twice against the face of the kerb after the walk.
      does: (walk) => touched(walk, [[riser(), 0.7, 0.08], [riser(), 0.5, 0.08]]),
    }),
    walked("cane-bend", { walk: { ...WALK, course: bend, paces: [0.75, 0.65, 0.55, 0.45] }, does: swept }),
    walked("cane-ramp", {
      walk: { ...WALK, course: (metres) => ({ x: 0, y: SLOPE * Math.max(0, metres - FOOT), z: metres, slope: metres > FOOT ? (AutoMovieGeometryMath.atan2(SLOPE, 1) * 180) / Math.PI : 0 }) }, does: (walk) => touched(walk),
      things: () => [placeModel({ declaration: partModel("ramp", AutoMovieArchetypeRamp.part({ slope: SLOPE, rise: 0.3, width: 1.2, mass: 300, rail: "none" })), at: { x: 0, y: 0, z: FOOT }, fixed: true })],
    }),
  ];
}

type IWalk = Omit<goesAlong.IWalk, "id" | "from">;

interface IWalked {
  /** How the person goes. */
  readonly walk?: IWalk;
  /** Seconds that follow the walk. */
  readonly after?: number;
  /** What stands on the way. */
  readonly things?: () => readonly IPlacedModel[];
  /** What the tip does. */
  readonly does: (walk: IWalk) => IAutoMovieStagingGroup;
}

function walked(name: string, { walk = WALK, after = 0.4, things = () => [], does }: IWalked): IStagedCase {
  return companyCase(name, {
    seconds: 0.3 + WALKS + goesAlong.lasts(walk) + after, persons: [{ id: "a", moves: true, values: [{ of: "rightLowerArm", axis: "flexion", value: 60 }] }],
    things: () => [...things(), longCane()],
    does: () => [
      standsUntil("a", at("walks/begin")), inHand.round("right", "cane", "grip", longCane.GRIP, { turn: 180 }), propAct.shapes("right closes", STAGE_START, "right", barGrip.closed(longCane.GRIP), 0.3, null),
      // The hand is before the waist and gives way a little as the tip goes from side to side.
      propAct.keeps("hand stays ahead", BEGIN, propAct.comes(onPart("a", "rightPalm"), shifted(onPart("a"), { x: -0.08, y: 0.05, z: 0.3 }), 0.5, NEARBY)),
      goesAlong({ id: "walks", from: at(STAGE_START.id, 0.3 + WALKS), ...walk }), does(walk),
      ...STEPS.map((step) => seen.past(TIP, "sternum", outward(walk, step), `walks/land${step}`, { least: limbs.metre(0.15) })),
    ],
  });
}

/** The tip never leaves the ground. */
function swept(walk: IWalk): IAutoMovieStagingGroup {
  const point = (step: number, when: number): propAct.IPoint => {
    const { x, z } = tipAt(walk, step);
    return [x, z, when];
  };
  const [first, ...others] = STEPS;
  return propAct.slides({
    id: "sweeps", from: BEGIN, on: GROUND_TOP, end: TIP, arrives: WALKS, tilt: 75,
    points: [[-side(1), AHEAD, 0], point(first, goesAlong.lasts({ ...walk, steps: 1 })), ...others.map((step) => point(step, paceOf(walk, step)))],
  });
}

/** The tip is set down at each side, and then at further places. */
function touched(walk: IWalk, more: readonly propAct.IPressed[] = []): IAutoMovieStagingGroup {
  const touch = (step: number, when: number): propAct.IPressed => [worldAt(tipAt(walk, step)), when, TOUCHES];
  const [first, ...others] = STEPS;
  return propAct.presses("taps", at("walks/begin"), TIP, [touch(first, goesAlong.lasts({ ...walk, steps: 1 })), ...others.map((step) => touch(step, paceOf(walk, step) - TOUCHES)), ...more], { clear: 0.03, hold: propAct.nearly(75) });
}

function paceOf({ seconds, paces }: IWalk, step: number): number {
  return paces?.[step - 1] ?? seconds;
}

/** Metres to the left of the way at which the tip is when a step lands. The left foot goes first. */
function side(step: number): number {
  return step % 2 === 1 ? -0.3 : 0.3;
}

/** Where the way has led to when a step lands: the middle of both feet. */
function middleOf({ course = (metres) => ({ x: 0, z: metres }), ...walk }: IWalk, step: number, ahead: number = 0): Required<Omit<goesAlong.IPlace, "slope">> {
  const gone = (index: number): number => Math.min(index, walk.steps - 1) * walk.step;
  return { y: 0, turn: 0, ...course((gone(step - 1) + gone(step)) / 2 + ahead) };
}

/** The place of the tip then: so far before the middle and to its side. */
function tipAt(walk: IWalk, step: number): IAutoMovieVector3 {
  const { x, z, turn } = middleOf(walk, step);
  const [sine, cosine] = [AutoMovieGeometryMath.sin((turn * Math.PI) / 180), AutoMovieGeometryMath.cos((turn * Math.PI) / 180)];
  return { x: x + side(step) * cosine + AHEAD * sine, y: middleOf(walk, step, AHEAD).y, z: z - side(step) * sine + AHEAD * cosine };
}

/** Straight away from the way to the side of the tip. */
function outward(walk: IWalk, step: number): IAutoMovieVector3 {
  const { turn } = middleOf(walk, step);
  return side(step) > 0 ? inclined(AXES.left, AXES.back, turn) : inclined(AXES.right, AXES.ahead, turn);
}

/** Round a circle of 3 m to the left. */
function bend(metres: number): goesAlong.IPlace {
  const angle: number = metres / 3;
  return { x: 3 * (1 - AutoMovieGeometryMath.cos(angle)), z: 3 * AutoMovieGeometryMath.sin(angle), turn: (angle * 180) / Math.PI };
}

function riser(): IAutoMovieFrameReference {
  return shifted(worldAt({ x: 0, y: KERB.height / 2, z: RISER }), undefined, turnedBy("x", -90));
}

const TIP: IAutoMovieFrameReference = onPart("cane", "tip");
const STEPS = [1, 2, 3, 4] as const;
const WALK = { step: 0.55, steps: STEPS.length, seconds: 0.6, first: "left" } as const;
/** Seconds from the begin of the acts to that of the walk. */
const WALKS: number = 0.8;
const AHEAD: number = 0.9;
/** Seconds for which a tap lasts, and where the kerb begins. */
const TOUCHES: number = 0.06;
const RISER: number = 2.65;
const KERB = { height: 0.15, depth: 0.125 } as const;
/** Rise of the ramp for each metre, the steepest one that wheelchairs are given, and how far ahead it begins. */
const SLOPE: number = 1 / 12;
const FOOT: number = 0.35;
const SLACK = bounded(0.12);
const NEARBY: IAutoMovieDirections = { x: SLACK, y: SLACK, z: SLACK, ...OPEN_TURNS };
