import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
} from "@automovie/interface";

import type { IAutoMovieMotionBend } from "../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionRun } from "../../templates/locomotion/walking/AutoMovieMotionRun";
import type { AutoMovieMotionWalk } from "../../templates/locomotion/walking/AutoMovieMotionWalk";
import { AHEAD } from "../statement/AHEAD";
import { ORIGIN } from "../statement/ORIGIN";
import { UP } from "../statement/UP";
import { bodyOf } from "../statement/bodyOf";
import { held } from "../statement/held";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import { sum } from "../statement/sum";
import { FOOT_PARTS } from "../whole-body/FOOT_PARTS";
import { HANGING } from "../whole-body/HANGING";
import { SIDES } from "../whole-body/SIDES";
import { armBends } from "../whole-body/armBends";
import { beat } from "../whole-body/beat";
import { foothold } from "../whole-body/foothold";
import { levelAt } from "../whole-body/levelAt";
import { limbsOf } from "../whole-body/limbsOf";
import { outOf } from "../whole-body/outOf";
import type { sized } from "../whole-body/sized";
import { spreadsOf } from "../whole-body/spreadsOf";

/** Internal builders for {@link AutoMovieMotionRun}. */
export namespace runHelpers {
  /** What a course takes of a run. */
  export interface IParts {
    /** The last one is the last landing. */
    readonly beats: readonly AutoMovieMotionPassage.ICourse.IBeat[];

    /** All feet but the last one. */
    readonly contacts: readonly AutoMovieMotionPassage.ICourse.IContact[];

    /** The foot that lands last, and its contact from then until a beat. */
    readonly last: AutoMovieBodySide;
    readonly on: (
      to: string | null,
    ) => readonly AutoMovieMotionPassage.ICourse.IContact[];

    /** The foot behind closes up to the last one: `slows`, `closes` and `stands`, for a run whose last steps are slow. */
    readonly halt: Pick<AutoMovieMotionPassage.ICourse, "beats" | "contacts" | "balanced">;
  }

  /**
   * Seconds until the first foot leaves where a run states none. The hips go a tenth of a leg ahead
   * and stop there, and in less time the two feet do not bear them from rest to rest.
   */
  export const LEANS: number = 0.6;

  /** The beats and the contacts of a run. */
  export function parts(
    { body: person, stood, steps, by, first = "right", leans = LEANS, lifts = 0.32, swings = SIDES, trunk = null, heels = true }: AutoMovieMotionRun.IRun & AutoMovieMotionWalk.IStood,
  ): IParts {
    const limbs = limbsOf(person);
    const spreads = spreadsOf(person);
    const anyChest: boolean = (trunk?.chest ??
      0) !== 0 ||
      steps.some((step) => (step.trunk?.chest ?? 0) !== 0);
    /** A place of the way from where a frame was at the begin. */
    const wayFrom = (
      frame: IAutoMovieFrameReference,
      place: sized.IPlace,
    ): IAutoMovieFrameReference => shifted(frame, limbs.ways(by, place));
    /** Where a part of the body was at the begin, in the axes that the body then had. */
    const level = (part: IAutoMovieFrameReference): IAutoMovieFrameReference => levelAt(
      held(part, stood),
      { body: person, stood },
    );
    const footed = (index: number): AutoMovieBodySide => ((index % 2 === 1) === (first === "left")
      ? "left"
      : "right");
    const placeOf = (
      index: number,
    ): Required<Pick<AutoMovieMotionRun.IStep, "x" | "z" | "turn">> => {
      const { x = 0, z, turn = 0 } = index <= 0 ? { z: 0 } : steps[index - 1]!;
      return { x, z, turn };
    };
    const hipsOver = (index: number, y: number): IAutoMovieMotionPlacing => {
      const { x, z, turn } = placeOf(index);
      return {
        frame: onPart(person),
        in: wayFrom(held(onPart(person), stood), { x, z }),
        place: { x: 0, y: limbs.leg(y), z: 0 },
        facing: turn,
        spread: spreads.going,
      };
    };
    /** Keep the starting upright through a flight while the hips turn and travel freely. */
    const hipsTurn = (
      index: number,
      sign: number,
      pelvis: number,
    ): IAutoMovieMotionPlacing => ({
      frame: onPart(person),
      in: held(onPart(person), stood),
      facing: sum(placeOf(index).turn, { value: sign, factor: pelvis }),
      leans: 0,
      tips: 0,
      spread: spreads.going,
    });
    const startRoot: IAutoMovieFrameReference = held(onPart(person), stood);
    const firstStep = placeOf(1);
    const firstMoves: boolean = firstStep.x !== 0 || firstStep.z !== 0;
    const firstCourse: IAutoMovieFrameReference = firstMoves
      ? {
          type: "aimed",
          from: startRoot,
          axis: AHEAD,
          toward: wayFrom(startRoot, { x: firstStep.x, z: firstStep.z }),
          upright: { axis: UP, toward: UP },
        }
      : startRoot;
    const firstLean: IAutoMovieMotionPlacing = {
      frame: onPart(person),
      in: firstMoves
        ? {
            type: "aligned",
            place: shifted(firstCourse, limbs.legs({ x: 0, y: -0.05, z: 0.1 })),
            attitude: startRoot,
          }
        : startRoot,
      place: firstMoves ? ORIGIN : { x: 0, y: limbs.leg(-0.05), z: 0 },
      facing: 0,
      spread: spreads.going,
    };
    /** The chest over a foot, turned to the left. */
    const chest = (
      index: number,
      sign: number,
      left: number,
      active: boolean,
    ): readonly IAutoMovieMotionPlacing[] =>
      (!active
        ? []
        : [
            {
              frame: onPart(person, "chest"),
              in: held(onPart(person, "chest"), stood),
              facing: sum(placeOf(index).turn, { value: sign, factor: left }),
              spread: spreads.chest,
            },
          ]);
    /** The arm of the foot that pushes swings ahead, and the other one back, as joint values. */
    const armsAt = (step: number): readonly IAutoMovieMotionBend[] => {
      const arms: readonly AutoMovieBodySide[] = steps[step -
        1]!.swings ??
        swings;
      return SIDES.filter((side) => arms.includes(side)).flatMap((side) =>
        armBends(
          { body: person, side },
          side === footed(step - 1) ? [40, 90, 5] : [-35, 85, 5],
        ),
      );
    };
    const passes = (index: number): IAutoMovieMotionPlacing => {
      const sole = onPart(person, `${footed(index + 1)}Sole`);
      const { x, z } = placeOf(index);
      return {
        frame: sole,
        in: wayFrom(level(sole), { x, z }),
        place: limbs.legs({ x: 0, y: lifts, z: -0.16 }),
        spread: spreads.swinging,
      };
    };
    /** The advancing foot is already clear as the other foot pushes off. */
    const lifted = (index: number): IAutoMovieMotionPlacing => {
      const sole = onPart(person, `${footed(index)}Sole`);
      const was = level(sole);
      return {
        frame: {
          type: "carried",
          frame: was,
          from: held(sole, stood),
          to: sole,
        },
        in: was,
        place: { y: limbs.leg(lifts) },
        leans: 0,
        spread: spreads.swinging,
      };
    };
    /** Height alone leaves the foot free to travel and turn over the pads. */
    const raised = (
      part: string,
      height: sized.IShare,
    ): IAutoMovieMotionPlacing => {
      const frame = onPart(person, part);
      return {
        frame,
        in: level(frame),
        place: { y: limbs.leg(height) },
        spread: spreads.sole,
      };
    };
    /** On the forefoot the heel stays halfway up while the pads bear. */
    const bearing = (index: number): readonly IAutoMovieMotionPlacing[] =>
      heels
        ? []
        : [raised(`${footed(index)}Heel`, sum({ value: lifts, factor: 0.5 }))];
    /** On landing, the trailing foot is still aloft between the two footfalls. */
    const trails = (index: number): IAutoMovieMotionPlacing => {
      const sole = onPart(person, `${footed(index - 1)}Sole`);
      const origin = level(sole);
      return {
        frame: sole,
        in: {
          type: "between",
          members: [index - 1, index].map((step) => {
            const { x, z } = placeOf(step);
            return { frame: wayFrom(origin, { x, z }), weight: 1 };
          }),
        },
        place: limbs.legs({ x: 0, y: lifts, z: 0 }),
        spread: spreads.swinging,
      };
    };
    const on = (
      index: number,
      side: AutoMovieBodySide,
      from: string,
      to: string | null,
      middle: string | null,
    ): readonly AutoMovieMotionPassage.ICourse.IContact[] => {
      const { x, z, turn } = placeOf(index);
      // Who stands bears on whole feet, also before a sprint, since the pads alone are ahead of the mass.
      return FOOT_PARTS.filter((part) => heels || index === 0 || part !== "Heel").map(
        (part) =>
          foothold({
            body: person,
            stood,
            part: `${side}${part}`,
            goes: { ...limbs.ways(by, { x, z }), turn },
            about: "body",
            span: { from, to: part === "Heel" ? middle : to, sets: null },
          }),
      );
    };
    const each: readonly number[] = steps.map((_, index) => index + 1);
    return {
      beats: [
        beat("leans", leans, { root: firstLean, sets: "begin" }),
        ...each.flatMap((index) => {
          const { stands, flies, trunk: own } = steps[index - 1]!;
          const { pelvis, chest: shoulders } = (own !== undefined ? own : trunk) ?? { pelvis: 0, chest: 0 };
          const sign: number = outOf(footed(index));
          const armBendsAt = armsAt(index);
          // In a sprint each foot pivots about the pads. Lead both pads clear
          // between the two pivots without fixing the pitch of either foot.
          const air = !heels && flies > 0 ? sum({ value: flies, factor: 0.5 }) : null;
          return [
            beat(`leaves${index}`, index === 1 ? stands : sum({ value: stands, factor: 0.5 }), {
              root: hipsTurn(index - 1, sign, pelvis),
              named: [...chest(index - 1, sign, shoulders, shoulders !== 0), lifted(index)],
              ...(armBendsAt.length === 0 ? {} : { bends: armBendsAt }),
            }),
            ...(air !== null ? [beat(`air${index}`, air, {
              named: [index, index - 1].map((step) => raised(`${footed(step)}ToePads`, lifts)),
            })] : []),
            beat(`land${index}`, air ?? flies, { root: hipsTurn(index, sign, pelvis), named: [trails(index), ...bearing(index)] }),
            ...(index === each.length ? [] : [beat(`mid${index}`, sum({ value: steps[index]!.stands, factor: 0.5 }), { root: hipsOver(index, -0.06), named: [passes(index), ...bearing(index)] })]),
          ];
        }),
      ],
      contacts: [
        ...on(0, footed(1), "begin", "leans", "leans"), ...on(0, footed(0), "begin", "leaves1", "leans"),
        ...each.slice(0, -1).flatMap((index) => on(index, footed(index), `land${index}`, `leaves${index + 1}`, `mid${index}`)),
      ],
      last: footed(steps.length), on: (to) => on(steps.length, footed(steps.length), `land${steps.length}`, to, to),
      halt: {
        beats: [
          beat("slows", HALTS.slows, { root: hipsOver(steps.length, -0.06), named: [passes(steps.length)] }), beat("closes", HALTS.closes, { root: hipsOver(steps.length, -0.02) }),
          beat("stands", HALTS.stands, { root: hipsOver(steps.length, 0), named: chest(steps.length, 1, 0, anyChest), bends: SIDES.flatMap((
            side,
          ) => armBends({ body: person, side }, HANGING)) }),
        ],
        contacts: [...on(steps.length, footed(steps.length), `land${steps.length}`, null, null), ...on(steps.length, footed(steps.length + 1), "closes", null, null)],
        balanced: [{ bodies: [bodyOf.id(person)], from: "stands", to: null }],
      },
    };
  }
}

const HALTS = { slows: 0.2, closes: 0.25, stands: 0.55 } as const;
