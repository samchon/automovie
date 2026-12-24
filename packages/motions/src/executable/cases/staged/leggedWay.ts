import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AXES } from "./AXES";
import { levelOf } from "./levelOf";
import { promised } from "./promised";

/**
 * An animal with any number of feet goes at one speed: the path `<animal> goes` of its trunk and
 * the act `<animal> steps` of its feet.
 *
 * Every foot stands for the share `duty` of a pass, and half way through its stand the trunk is
 * over it as it was at rest. So order, share and way say the whole gait, and the legs follow.
 *
 * Until its first swing a foot stays where it stood at the begin.
 */
export function leggedWay({ animal, feet, stride, period, passes, duty, lift, sinks = 0 }: leggedWay.IGait): readonly IAutoMovieStagingStatement[] {
  const { id } = animal.body;
  const { x = 0, z = 0 } = stride;
  const far: number = leggedWay.passed({ feet, passes });
  const velocity = { x: x / period, y: 0, z: z / period };
  const trunk: IAutoMovieFrameReference = levelOf(animal);
  const stands = Object.entries(feet).map(([foot, phase]) => ({ foot, phase, leaves: Math.min(phase, duty / 2) }));
  return [
    {
      type: "path", id: `${id} goes`, location: here(), during: during(STAGE_START, at(STAGE_START.id, far * period)), pace: { type: "keyed" }, tolerance: { distance: 0.02, angle: 4 },
      course: {
        type: "points", frame: trunk, in: held(trunk, STAGE_START),
        points: [
          { place: { x: 0, y: 0, z: 0 }, at: STAGE_START, velocity },
          { place: { x: x / 4, y: -sinks, z: z / 4 }, at: at(STAGE_START.id, period / 4), velocity },
          { place: { x: x * far, y: -sinks, z: z * far }, at: at(STAGE_START.id, far * period), velocity },
        ],
        attitude: { type: "keyed", keys: [{ at: STAGE_START, rotation: LEVEL }] },
      },
    },
    AutoMovieMotionPassage.steps({
      id: `${id} steps`, location: here(), from: STAGE_START, period: { least: period, most: period }, count: passes, carrier: null, balanced: [],
      ends: ends(stands.map(({ foot, phase, leaves }) => ({
        id: foot, phase, hangs: leaves === 0, limb: null,
        contacts: [{
          a: leggedWay.footing(id, foot, { x: x * (phase + 1 - duty / 2), z: z * (phase + 1 - duty / 2) }), b: onPart(id, foot), hold: leggedWay.SOLE,
          from: 1 - duty, to: 1, begin: { over: 0, clear: lift }, end: { over: 0, clear: lift },
        }],
      }))),
      shift: { in: { type: "world" }, by: { position: { x, y: 0, z }, rotation: LEVEL } },
      beside: stands.filter(({ leaves }) => leaves > 0).map(({ foot, leaves }) => ({
        a: leggedWay.footing(id, foot), b: onPart(id, foot), hold: leggedWay.SOLE, from: at("begin"), to: at("begin", leaves * period),
      })),
    }),
    promised(`${id} comes along`, here(), at(STAGE_START.id, far * period), {
      type: "distance", from: held(trunk, STAGE_START), to: trunk, along: Math.abs(x) > Math.abs(z) ? AXES.left : AXES.ahead,
    }, { least: (Math.abs(x) > Math.abs(z) ? x : z) * far - 0.02, most: (Math.abs(x) > Math.abs(z) ? x : z) * far + 0.02 }),
  ];
}
export namespace leggedWay {
  /** How an animal goes. */
  export interface IGait {
    /** The animal, which was placed facing ahead. */
    readonly animal: IPlacedModel;

    /** Its feet, each with the share of a pass by which it is later than the pass. */
    readonly feet: Readonly<Record<string, number>>;

    /** Metres to the left and ahead that it comes on in a pass. */
    readonly stride: { readonly x?: number; readonly z?: number };

    /** Seconds of a pass. */
    readonly period: number;

    /** Number of passes. */
    readonly passes: number;

    /** Share of a pass for which a foot stands. */
    readonly duty: number;

    /** Metres by which a foot is lifted straight up before it swings, and comes straight down. */
    readonly lift: number;

    /** Metres by which the trunk is lower on the way, so that a leg reaches ahead and back. */
    readonly sinks?: number;
  }

  /** Passes until the last foot has done its last one. */
  export function passed({ feet, passes }: Pick<IGait, "feet" | "passes">): number {
    return passes + Math.max(...Object.values(feet));
  }

  /** Seconds of the whole way. */
  export function lasts({ feet, passes, period }: Pick<IGait, "feet" | "passes" | "period">): number {
    return passed({ feet, passes }) * period;
  }

  /** The place of a foot at the begin, or one so many metres to the left, up and ahead of it, with the axes that the animal then had. */
  export function footing(animal: string, foot: string, { x = 0, y = 0, z = 0 }: { readonly x?: number; readonly y?: number; readonly z?: number } = {}): IAutoMovieFrameReference {
    return shifted(facing(held(onPart(animal, foot), STAGE_START)), { x, y, z });
  }

  /** A foot stays on its place and rolls over its toe as the leg goes back. */
  export const SOLE: IAutoMovieDirections = {
    x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 },
    turnX: { type: "bounded", least: -45, most: 45 }, turnY: { type: "bounded", least: -20, most: 20 }, turnZ: { type: "bounded", least: -20, most: 20 },
  };
}

function ends(list: readonly AutoMovieMotionPassage.ISteps.IEnd[]): AutoMovieMotionPassage.ISteps["ends"] {
  const [first, ...others] = list;
  return [first!, ...others];
}

const LEVEL = { x: 0, y: 0, z: 0, w: 1 } as const;
