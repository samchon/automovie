import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieInstantReference } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";

/**
 * Even steps of a person who has stood still until then, for an act that takes the steps of
 * whoever carries something.
 *
 * The left foot goes first. Foot number `n`, counted from 1, lands `n` steps ahead, and both stay
 * where they came to until the staging ends, one step apart.
 */
export function gaitOf({ person = "a", step, seconds, steps, way = 1 }: gaitOf.IGait): Omit<AutoMovieMotionPassage.ISteps, keyof IAutoMovieMotionStart> {
  const root = held(onPart(person), STAGE_START);
  const count: number = steps / 2;
  /** One part of a sole on the ground, some steps ahead of where it stood. */
  const on = (side: AutoMovieHumanSide, part: string, gone: number) => {
    const sole = onPart(person, `${side}${part}`);
    return { a: facing(shifted(held(sole, STAGE_START), { x: 0, y: 0, z: way * gone * step })), b: sole, hold: LEVEL };
  };
  const beside = (side: AutoMovieHumanSide, gone: number, from: IAutoMovieInstantReference, to: IAutoMovieInstantReference | null): readonly AutoMovieMotionPassage.IContact[] =>
    PARTS.map((part) => ({ ...on(side, part, gone), from, to }));
  const foot = (side: AutoMovieHumanSide, phase: number, gone: number): AutoMovieMotionPassage.ISteps.IEnd => {
    // Both parts of the sole come down and leave together.
    const stand = (part: string): AutoMovieMotionPassage.ISteps.IStand => ({ ...on(side, part, gone), from: 1 - STANDS, to: 1, begin: { over: 0, clear: 0.05 }, end: { over: 0, clear: 0.05 } });
    return { id: side, phase, contacts: [stand("Heel"), stand("ToePads")], hangs: false, limb: null };
  };
  return {
    // The first swing of each foot sets out from its stand beside the passes.
    ends: [foot("left", 0, 1), foot("right", 0.5, 2)], period: { least: 2 * seconds, most: 2 * seconds }, count,
    shift: { in: root, by: { position: { x: 0, y: 0, z: way * 2 * step }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    beside: [
      ...beside("left", 0, at("begin"), at("begin", LEAVES)), ...beside("right", 0, at("begin"), at("begin", seconds + LEAVES)),
      ...beside("left", steps - 1, at("end", -seconds), null), ...beside("right", steps, at("end"), null),
    ],
    carrier: {
      course: {
        type: "points", frame: onPart(person), in: root, attitude: { type: "keyed", keys: [{ at: at("begin"), rotation: { x: 0, y: 0, z: 0, w: 1 } }] },
        points: [{ place: { x: 0, y: LOWERS, z: 0 } }, { place: { x: 0, y: LOWERS, z: way * (steps - 0.5) * step } }],
      },
      pace: { type: "eased" }, tolerance: { distance: 0.03, angle: 5 },
    },
    balanced: [],
  };
}
export namespace gaitOf {
  /** How somebody goes. */
  export interface IGait {
    /** The person `a` when absent. */
    readonly person?: string;

    /** Metres from the place of one foot to that of the other. */
    readonly step: number;

    /** Seconds from one landing to the next. */
    readonly seconds: number;

    /**
     * Number of steps.
     *
     * @minimum 2
     * @multipleOf 2
     */
    readonly steps: number;

    /** -1 for a way back. Ahead when absent. */
    readonly way?: 1 | -1;
  }

  /** Seconds that the steps take. */
  export function lasts({ steps, seconds }: Pick<IGait, "steps" | "seconds">): number {
    return (steps + 1) * seconds;
  }
}

const PARTS: readonly string[] = ["Heel", "ToePads"];

/** Share of a pass for which a foot stands, seconds after which the first foot leaves, and metres by which the hips are lower on the way. */
const STANDS: number = 0.6;
const LEAVES: number = 0.05;
const LOWERS: number = -0.03;

const ZERO = { type: "held", value: 0 } as const;
const bounded = (degrees: number) => ({ type: "bounded", least: -degrees, most: degrees }) as const;
const LEVEL: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(15), turnY: bounded(15), turnZ: bounded(10) };
