import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { IAutoMovieMotionBend } from "../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionRun } from "../../templates/locomotion/walking/AutoMovieMotionRun";
import type { AutoMovieMotionWalk } from "../../templates/locomotion/walking/AutoMovieMotionWalk";
import { ORIGIN } from "../statement/ORIGIN";
import { bodyOf } from "../statement/bodyOf";
import { held } from "../statement/held";
import { leaning } from "../statement/leaning";
import { onPart } from "../statement/onPart";
import { sharedNumber } from "../statement/sharedNumber";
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
import { otherOf } from "../whole-body/otherOf";
import { outOf } from "../whole-body/outOf";
import { sized } from "../whole-body/sized";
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

    /** The foot behind closes up to the last one: the beats `slows`, `closes` and `stands`, for a run whose last steps are slow. */
    readonly halted: (halt: AutoMovieMotionRun.IHalt) => Pick<AutoMovieMotionPassage.ICourse, "beats" | "contacts" | "balanced">;
  }

  /** The beats and the contacts of a run. */
  export function parts(
    { body: person, stood, steps, by, first, leans, hips, lifts: clearance, passes: reach, heelLift: heel, arms: { ahead, back }, swings, trunk: turned = null, heels }: AutoMovieMotionRun.IRun & AutoMovieMotionWalk.IStood,
  ): IParts {
    const limbs = limbsOf(person);
    const lifts = sharedNumber("@Passage/runLift", clearance);
    const passed = sharedNumber("@Passage/runPass", reach);
    const heelLift = sharedNumber("@Passage/runHeel", heel);
    const height = sharedNumber("@Passage/runHeight", hips.stands);
    const trunk = turned === null ? null : turnedBy("@Passage/runTrunk", turned);
    const spreads = spreadsOf(person);
    /** A place of the way from where a frame was at the begin. */
    const wayFrom = (
      frame: IAutoMovieFrameReference,
      place: sized.IPlace<sized.INumber>,
    ): IAutoMovieFrameReference => shifted(frame, limbs.ways(by, place));
    /** Where a part of the body was at the begin, in the axes that the body then had. */
    const level = (part: IAutoMovieFrameReference): IAutoMovieFrameReference => levelAt(
      held(part, stood),
      { body: person, stood },
    );
    // A landing, the next takeoff and the final stop use the same footfall.
    const start = { side: otherOf(first), x: 0, z: 0, turn: 0 };
    let next = first;
    const strides = steps.map(({ x = 0, z, turn = 0, stands, flies, trunk: own, swings: arms = swings }, i) => {
      const side = next;
      next = otherOf(side);
      const id = `@Passage/runStep${i}`;
      return {
        side, flies, arms,
        x: sharedNumber(`${id}.x`, x), z: sharedNumber(`${id}.z`, z), turn: sharedNumber(`${id}.turn`, turn),
        trunk: own === undefined ? trunk : own === null ? null : turnedBy(`${id}.trunk`, own),
        stand: i === 0 ? stands : sum({ value: stands, factor: 0.5 }),
      };
    });
    const placeOf = (index: number) => index === 0 ? start : strides[index - 1]!;
    const last = strides.at(-1)!;
    const startRoot: IAutoMovieFrameReference = held(onPart(person), stood);
    // Foot contacts turn around the midpoint of the original stance. The
    // passing foot travels in that frame too, including the stride into a stop.
    const pivot: IAutoMovieFrameReference = {
      type: "aligned",
      place: {
        type: "between",
        members: SIDES.map((side) => ({
          frame: held(onPart(person, `${side}Sole`), stood),
          weight: 1,
        })),
      },
      attitude: startRoot,
    };
    const soleAt = (
      origin: IAutoMovieFrameReference,
      index: number,
    ): IAutoMovieFrameReference => {
      const { x, z, turn } = placeOf(index);
      if (turn === 0) return wayFrom(origin, { x, z });
      return {
        type: "carried",
        frame: origin,
        from: pivot,
        to: shifted(pivot, limbs.ways(by, { x, z }), leaning({ yaw: turn })),
      };
    };
    const hipsOver = (index: number, y: IAutoMovieStagingNumber): IAutoMovieMotionPlacing => {
      const { x, z, turn } = placeOf(index);
      return {
        frame: onPart(person),
        in: wayFrom(startRoot, { x, z }),
        place: { x: 0, y: sized.of(limbs.legSpan, y), z: 0 },
        facing: turn,
        spread: spreads.going,
      };
    };
    /** Keep the starting upright through a flight while the hips turn and travel freely. */
    const hipsTurn = (
      index: number,
      sign: number,
      pelvis: IAutoMovieStagingNumber,
    ): IAutoMovieMotionPlacing => ({
      frame: onPart(person),
      in: startRoot,
      facing: sum(placeOf(index).turn, { value: sign, factor: pelvis }),
      leans: 0,
      tips: 0,
      spread: spreads.going,
    });
    const firstStep = placeOf(1);
    const firstLean: IAutoMovieMotionPlacing = {
      frame: onPart(person),
      in: shifted(startRoot, {
        y: sized.of(limbs.legSpan, hips.leans.up),
        along: {
          direction: { x: firstStep.x, y: 0, z: firstStep.z },
          distance: sized.of(limbs.legSpan, hips.leans.ahead),
        },
      }),
      place: ORIGIN,
      facing: 0,
      spread: spreads.going,
    };
    /** The chest over a foot, turned to the left. */
    const chest = (
      index: number,
      sign: number,
      left: IAutoMovieStagingNumber,
    ): IAutoMovieMotionPlacing => ({
      frame: onPart(person, "chest"),
      in: held(onPart(person, "chest"), stood),
      facing: sum(placeOf(index).turn, { value: sign, factor: left }),
      spread: spreads.chest,
    });
    /** The arm of the foot that pushes swings ahead, and the other one back, as joint values. */
    const armsAt = (step: number, arms: readonly AutoMovieBodySide[]): readonly IAutoMovieMotionBend[] => {
      return SIDES.filter((side) => arms.includes(side)).flatMap((side) =>
        armBends(
          { body: person, side },
          side === placeOf(step - 1).side ? ahead : back,
        ),
      );
    };
    const passes = (index: number): IAutoMovieMotionPlacing => {
      const sole = onPart(person, `${otherOf(placeOf(index).side)}Sole`);
      return {
        frame: sole,
        in: soleAt(level(sole), index),
        place: sized.place(limbs.legSpan, { x: 0, y: lifts, z: passed }),
        spread: spreads.swinging,
      };
    };
    /** The advancing foot is already clear as the other foot pushes off. */
    const lifted = (index: number): IAutoMovieMotionPlacing => {
      const sole = onPart(person, `${placeOf(index).side}Sole`);
      const was = level(sole);
      return {
        frame: {
          type: "carried",
          frame: was,
          from: held(sole, stood),
          to: sole,
        },
        in: was,
        place: { y: sized.of(limbs.legSpan, lifts) },
        leans: 0,
        spread: spreads.swinging,
      };
    };
    /** Height alone leaves the foot free to travel and turn over the pads. */
    const raised = (
      part: string,
      clearance: IAutoMovieStagingNumber,
    ): IAutoMovieMotionPlacing => {
      const frame = onPart(person, part);
      return {
        frame,
        in: level(frame),
        place: { y: sized.of(limbs.legSpan, clearance) },
        spread: spreads.sole,
      };
    };
    /** On the forefoot the heel stays up while the pads bear. */
    const bearing = (index: number): readonly IAutoMovieMotionPlacing[] =>
      heels ? [] : [raised(`${placeOf(index).side}Heel`, heelLift)];
    /** On landing, the trailing foot is still aloft between the two footfalls. */
    const trails = (index: number): IAutoMovieMotionPlacing => {
      const sole = onPart(person, `${placeOf(index - 1).side}Sole`);
      const origin = level(sole);
      return {
        frame: sole,
        in: {
          type: "between",
          members: [index - 1, index].map((step) => ({
            frame: soleAt(origin, step), weight: 1,
          })),
        },
        place: sized.place(limbs.legSpan, { x: 0, y: lifts, z: 0 }),
        spread: spreads.swinging,
      };
    };
    const on = (
      index: number,
      side: AutoMovieBodySide,
      from: string,
      to: string | null,
      middle: string | null,
      heelFrom: string | null = heels || index === 0 ? from : null,
    ): readonly AutoMovieMotionPassage.ICourse.IContact[] => {
      const { x, z, turn } = placeOf(index);
      const goes = { ...limbs.ways(by, { x, z }), turn };
      return FOOT_PARTS.flatMap((part) => {
        const begins = part === "Heel" ? heelFrom : from;
        return begins === null ? [] : [foothold({
          body: person,
          stood,
          part: `${side}${part}`,
          goes,
          about: "body",
          span: { from: begins, to: part === "Heel" ? middle : to, sets: null },
        })];
      });
    };
    // A sprint ends on the pads. They keep their footholds as the heels come down to stand.
    const stopped = (side: AutoMovieBodySide, from: string) =>
      on(steps.length, side, from, null, null, heels ? from : "stands");
    return {
      beats: [
        beat("leans", leans, { root: firstLean, sets: "begin" }),
        ...strides.flatMap(({ side, stand, flies, trunk: turns, arms }, i) => {
          const index = i + 1;
          const { pelvis, chest: shoulders } = turns ?? { pelvis: 0, chest: 0 };
          const sign: number = outOf(side);
          const armBendsAt = armsAt(index, arms);
          // In a sprint each foot pivots about the pads. Lead both pads clear
          // between the two pivots without fixing the pitch of either foot.
          const air = heels || flies === 0 ? null : sum({ value: flies, factor: 0.5 });
          return [
            beat(`leaves${index}`, stand, {
              // The first swinging foot remains planted through the lean.
              // Subsequent swings already have a passing goal at midstance.
              sets: i === 0 ? "leans" : null,
              root: hipsTurn(index - 1, sign, pelvis),
              named: [...(shoulders === 0 ? [] : [chest(index - 1, sign, shoulders)]), lifted(index)],
              ...(armBendsAt.length === 0 ? {} : { bends: armBendsAt }),
            }),
            ...(air !== null ? [beat(`air${index}`, air, {
              sets: `leaves${index}`,
              named: [side, placeOf(i).side].map((foot) => raised(`${foot}ToePads`, lifts)),
            })] : []),
            beat(`land${index}`, air ?? flies, {
              // Without an air beat this is the first trailing-foot target after release.
              sets: air === null ? `leaves${index}` : null,
              root: hipsTurn(index, sign, pelvis),
              named: [trails(index), ...bearing(index)],
            }),
            ...(index === strides.length ? [] : [beat(`mid${index}`, strides[index]!.stand, { root: hipsOver(index, height), named: [passes(index), ...bearing(index)] })]),
          ];
        }),
      ],
      contacts: [
        ...on(0, first, "begin", "leans", "leans"), ...on(0, start.side, "begin", "leaves1", "leans"),
        ...strides.flatMap((_, i) => i === 0 ? [] : on(i, placeOf(i).side, `land${i}`, `leaves${i + 1}`, `mid${i}`)),
      ],
      last: last.side, on: (to) => on(steps.length, last.side, `land${steps.length}`, to, to),
      halted: ({ slows, closes, stands, up }) => ({
        beats: [
          beat("slows", slows, { root: hipsOver(steps.length, height), named: [passes(steps.length)] }), beat("closes", closes, { root: hipsOver(steps.length, up) }),
          beat("stands", stands, {
            root: hipsOver(steps.length, 0),
            named: [chest(steps.length, 1, 0)],
            bends: SIDES.filter((side) => last.arms.includes(side))
              .flatMap((side) => armBends({ body: person, side }, HANGING)),
          }),
        ],
        contacts: [
          ...stopped(last.side, `land${steps.length}`),
          ...stopped(otherOf(last.side), "closes"),
        ],
        balanced: [{ bodies: [bodyOf.id(person)], from: "stands", to: null }],
      }),
    };
  }
}

/** Name both turns of a trunk, so that a takeoff and its landing refer to the same ones. */
function turnedBy(
  id: string,
  { pelvis, chest }: AutoMovieMotionWalk.ITrunk<IAutoMovieStagingNumber>,
): AutoMovieMotionWalk.ITrunk<IAutoMovieStagingNumber> {
  return {
    pelvis: sharedNumber(`${id}.pelvis`, pelvis),
    chest: sharedNumber(`${id}.chest`, chest),
  };
}
