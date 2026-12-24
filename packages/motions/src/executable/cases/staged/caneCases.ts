import { AutoMovieArchetypeKerb, AutoMovieArchetypeLongCane } from "@automovie/archetypes";
import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { bounded } from "../../../internal/statement/bounded";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { goesAlong } from "./goesAlong";
import { inHand } from "./inHand";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { standsUntil } from "./standsUntil";

/**
 * Four steps with a long cane, whose tip is on the side of the foot that is behind whenever the
 * other one lands: drawn over the ground, or set down at each side.
 *
 * All places, degrees and seconds are chosen.
 */
export function caneCases(): readonly IStagedCase[] {
  return [
    walked("cane-constant-contact", {
      does: () => {
        const point = (step: number, when: number): propAct.IPoint => [side(step), reached(step), when];
        return [propAct.slides({
          id: "sweeps", from: START, on: onPart("ground", "top"), end: TIP, arrives: WALKS, tilt: 75,
          points: [[-side(1), AHEAD, 0], point(1, goesAlong.lasts({ ...WALK, steps: 1 })), point(2, WALK.seconds), point(3, WALK.seconds), point(4, WALK.seconds)],
        })];
      },
    }),
    walked("cane-two-point-touch", {
      riser: true, after: 1.6,
      does: () => {
        const touch = (step: number, when: number): propAct.IPressed => [worldAt({ x: side(step), y: 0, z: reached(step) }), when, TOUCHES];
        const riser: IAutoMovieFrameReference = shifted(worldAt({ x: 0, y: KERB.height / 2, z: RISER }), undefined, turnedBy("x", -90));
        return [
          propAct.presses("taps", at("walks/begin"), TIP, [
            touch(1, goesAlong.lasts({ ...WALK, steps: 1 })), touch(2, WALK.seconds - TOUCHES), touch(3, WALK.seconds - TOUCHES), touch(4, WALK.seconds - TOUCHES),
            // Twice against the face of the kerb after the walk.
            [riser, 0.7, 0.08], [riser, 0.5, 0.08],
          ], { clear: 0.03, hold: propAct.nearly(75) }),
        ];
      },
    }),
  ];
}

interface IWalked {
  /** Whether a kerb is ahead at the end. */
  readonly riser?: boolean;
  /** Seconds that follow the walk. */
  readonly after?: number;
  /** What the tip does. */
  readonly does: () => readonly IAutoMovieStagingGroup[];
}

function walked(name: string, { riser = false, after = 0.4, does }: IWalked): IStagedCase {
  return companyCase(name, {
    seconds: 0.3 + WALKS + goesAlong.lasts(WALK) + after, persons: [{ id: "a", moves: true, values: [{ of: "rightLowerArm", axis: "flexion", value: 60 }] }],
    things: () => [
      ...(riser ? [placeModel({ declaration: AutoMovieArchetypeKerb.create({ location: here(), id: "kerb", kind: "kerb", ...KERB }, 1), at: { x: 0, y: 0, z: RISER + KERB.depth }, facing: 180, fixed: true })] : []),
      inHand.placed(placeModel({ declaration: AutoMovieArchetypeLongCane.create({ location: here(), id: "cane", length: 1.32, diameter: 0.012, mass: 0.25, gripLength: 0.2, gripDiameter: 2 * GRIP }, 1), at: { x: 0, y: 0, z: 0 } })),
    ],
    does: () => [
      standsUntil("a", at("walks/begin")), inHand.round("right", "cane", "grip", GRIP, { turn: 180 }), propAct.shapes("right closes", STAGE_START, "right", FINGERS.gripped, 0.3, null),
      // The hand is before the waist and gives way a little as the tip goes from side to side.
      propAct.keeps("hand stays ahead", START, propAct.comes(onPart("a", "rightPalm"), shifted(onPart("a"), { x: -0.08, y: 0.05, z: 0.3 }), 0.5, NEARBY)),
      goesAlong({ id: "walks", from: at(STAGE_START.id, 0.3 + WALKS), ...WALK }), ...does(),
      ...[1, 3].map((step) => promised(`the tip is on the right at ${step}`, here(), at(`walks/land${step}`), { type: "distance", from: onPart("a", "sternum"), to: TIP, along: AXES.right }, { least: 0.15 })),
      ...[2, 4].map((step) => promised(`the tip is on the left at ${step}`, here(), at(`walks/land${step}`), { type: "distance", from: onPart("a", "sternum"), to: TIP, along: AXES.left }, { least: 0.15 })),
    ],
  });
}

/** Metres to the left at which the tip is when a step lands. The left foot goes first. */
function side(step: number): number {
  return step % 2 === 1 ? -0.3 : 0.3;
}

/** Metres ahead of the begin at which the tip is then: so far before the middle of both feet. */
function reached(step: number): number {
  const gone = (index: number): number => Math.min(index, WALK.steps - 1) * WALK.step;
  return AHEAD + (gone(step - 1) + gone(step)) / 2;
}

const START: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const TIP: IAutoMovieFrameReference = onPart("cane", "tip");
const WALK = { step: 0.55, steps: 4, seconds: 0.6, first: "left" } as const;
/** Seconds from the begin of the acts to that of the walk. */
const WALKS: number = 0.8;
const AHEAD: number = 0.9;
/** Seconds for which a tap lasts, and where the kerb begins. */
const TOUCHES: number = 0.06;
const RISER: number = 2.65;
const KERB = { height: 0.15, depth: 0.125 } as const;
const GRIP: number = 0.013;
const SLACK = bounded(0.12);
const NEARBY: IAutoMovieDirections = { x: SLACK, y: SLACK, z: SLACK, turnX: OPEN, turnY: OPEN, turnZ: OPEN };
