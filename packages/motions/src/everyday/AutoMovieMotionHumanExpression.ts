import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRepeatJoint,
  IAutoMovieMotionHumanSelfAction,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanGrip } from "../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanLimits } from "../authoring/AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRepeat } from "../authoring/AutoMovieMotionHumanRepeat";
import { AutoMovieMotionHumanSlot } from "../authoring/AutoMovieMotionHumanSlot";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/** Visible jaw, trunk and hand action templates for expressive beats. */
export namespace AutoMovieMotionHumanExpression {
  /** A sustained scream or a single shouted syllable. */
  export type VocalKind = "scream" | "shout";

  /** The vocal action's shape and optional dwell. */
  export interface IVocalize {
    /** The shape of the vocal effort. */
    kind: VocalKind;

    /** Seconds between `voice` and `recover`, using the kind's dwell when absent. */
    hold?: number;
  }

  /** The area a hand clutches. */
  export type PainSite = "head" | "chest" | "back" | "neck";

  /** The site, hand and dwell of a pain clutch. */
  export interface IPainClutch {
    /** The sore area. */
    site: PainSite;

    /** The hand to use. Right when absent. */
    hand?: AutoMovieHumanSide;

    /** Seconds between `grip` and `release`. Defaults to 0.75. */
    hold?: number;
  }

  /** The roll's joints, repetition count and timing manner. */
  export interface IRoll extends Pick<
    IAutoMovieMotionHumanSelfAction.IParams,
    "count" | "manner"
  > {
    /** Roll the neck alone or both shoulder girdles together. */
    kind: "neckRoll" | "shoulderRoll";
  }

  /**
   * Roll the neck or both shoulders over the entry posture.
   *
   * Each orbit uses a quarter of the default clinical flexion and
   * abduction ranges, the historical self-action's provisional excursion.
   * The default is two one-second orbits. The repeat command varies their
   * peaks inside the roll window and returns the joints to the underlying
   * posture at each join. A cut to stand or gesture opens at recovery.
   *
   * @param context The entry posture and selected roll.
   * @returns The roll window, its seeded peak cues and recovery cut.
   * @throws {AutoMovieMotionHumanRefusal} If the repetition count is not a
   *   positive integer.
   */
  export function selfAction(
    context: IAutoMovieMotionHumanActionContext<IRoll>,
  ): IAutoMovieMotionHumanPrepared {
    const { kind, manner }: IRoll = context.params;
    const count: number = AutoMovieMotionHumanRefusal.Bound.integer(
      "count",
      context.params.count ?? 2,
    );
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "prepare" | "strokeStart" | "strokeEnd" | "recover" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      ...(manner === undefined ? {} : { manner }),
      phases: [
        { name: "prepare", length: 0.4, event: false },
        { name: "strokeStart", length: count },
        { name: "strokeEnd", length: 0.15, still: true },
        { name: "recover", length: 0.4 },
      ],
    });
    const stroke: IAutoMovieMotionHumanRepeatJoint = {
      type: "joint",
      angles: {},
      orbit: {},
    };
    for (const bone of ROLL_BONES[kind]) {
      const flexion: number = AutoMovieMotionHumanLimits.limit({ bone, motion: "flexion" }) ?? 0;
      const abduction: number = AutoMovieMotionHumanLimits.limit({ bone, motion: "abduction" }) ?? 0;
      stroke.angles[bone] = [0.25 * flexion, 0, 0];
      stroke.orbit![bone] = [0, 0.25 * abduction, 0];
    }
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      family: "selfAction",
      decisive: "strokeStart",
      interrupts: RECOVERY_CUTS,
      overlay: true,
      parts: [
        AutoMovieMotionHumanRepeat.of(context, {
          phases,
          count,
          start: "strokeStart",
          end: "strokeEnd",
          events: "rollPeak",
          stroke,
        }),
      ],
    });
  }

  /**
   * Laugh in six successive pulses of the jaw, chest and shoulders.
   *
   * The head lifts before `voice`. The six `note` events mark the peaks of
   * the pulses, each timed by the repeat command within a 1.26 s window.
   * Provine and Yong (1991) measured 210–218 ms between laugh notes. The
   * angles, number of notes and entry and recovery times are provisional.
   * A cut to `stand` or `gesture` opens at `recover`.
   *
   * @param context The occurrence and its entry support.
   * @returns The visible laugh with seeded pulses and `voice` as its cue for sound.
   * @see https://doi.org/10.1111/j.1439-0310.1991.tb00298.x
   */
  export function laugh(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanPrepared {
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "prepare" | "voice" | "recover" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: LAUGH_PREPARE, fixed: true, event: false },
        { name: "voice", length: 1.26, fixed: true },
        { name: "recover", length: VOCAL_RECOVERY, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      family: "laugh",
      decisive: "voice",
      interrupts: RECOVERY_CUTS,
      parts: [
        AutoMovieMotionHumanPose.add(context, {
          phases,
          start: "start",
          end: "end",
          rise: LAUGH_PREPARE,
          fall: VOCAL_RECOVERY,
          angles: { head: [-6, 0, 0] },
        }),
        AutoMovieMotionHumanRepeat.of(context, {
          phases,
          start: "voice",
          end: "recover",
          count: 6,
          envelope: "sine2",
          events: "note",
          stroke: {
            type: "joint",
            angles: {
              jaw: [15, 0, 0],
              chest: [4, 0, 0],
              leftShoulder: [0, 3, 0],
              rightShoulder: [0, 3, 0],
            },
          },
        }),
      ],
    });
  }

  /**
   * Cover the face with the right palm while the shoulders heave with sobs.
   *
   * The palm reaches the cheek at `cover` and follows it until `release`.
   * The eight chest and shoulder pulses take place during that hold. Gross,
   * Fredrickson and Levenson (1994) measured respiratory changes during
   * crying. The 4 s hold, pulse count and angles are staging choices.
   * A cut to `stand` or `gesture` opens at `release`.
   *
   * @param context The occurrence and its entry support.
   * @returns The covered sob with `cover` as its decisive event.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `hand` when the
   *   right hand holds an object or bears on a support.
   * @see https://doi.org/10.1111/j.1469-8986.1994.tb01049.x
   */
  export function cry(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanPrepared {
    const side: AutoMovieHumanSide = AutoMovieMotionHumanEntry.free(context, {
      side: "right",
      axis: "hand",
    });
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "prepare" | "cover" | "release" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: CLUTCH_REACH, fixed: true, event: false },
        { name: "cover", length: 4, fixed: true, event: false },
        { name: "release", length: CLUTCH_RETURN, fixed: true },
      ],
    });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.entered(context, { phases });
    const sobs: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanRepeat.of(
      context,
      {
        phases,
        start: "cover",
        end: "release",
        count: 8,
        envelope: "sine2",
        events: "sob",
        stroke: {
          type: "joint",
          angles: {
            chest: [-4, 0, 0],
            leftShoulder: [0, 6, 0],
            rightShoulder: [0, 6, 0],
          },
        },
      },
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      family: "cry",
      decisive: "cover",
      interrupts: RELEASE_CUTS,
      parts: [
        sobs,
        AutoMovieMotionHumanReach.face(
          AutoMovieMotionHumanAuthoring.over(context, [base, sobs]),
          {
            phases,
            side,
            region: "cheekRight",
            contact: "cover",
            start: "cover",
            end: "release",
          },
        ),
      ],
    });
  }

  /**
   * Open the jaw and recruit the upper body for a scream or a shout.
   *
   * A scream opens wide over 0.125 s with the head lifted and shoulders
   * raised, then holds 0.875 s. A shout brings the head forward over 0.25 s
   * and holds 0.375 s. Schulman (1989) measured increased jaw movement in
   * loud speech. The timing and joint angles are provisional stage choices.
   * Sound can start at `voice`. A cut to `stand` or `gesture` opens at
   * `recover`, when the 0.375 s return begins.
   *
   * @param context The occurrence with its vocal kind and optional dwell.
   * @returns The visible vocal effort with `voice` as its decisive event.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `phases[1].length`
   *   for a negative `hold`. Give zero or more seconds.
   * @see https://pubmed.ncbi.nlm.nih.gov/2921412/
   */
  export function vocalize(
    context: IAutoMovieMotionHumanActionContext<IVocalize>,
  ): IAutoMovieMotionHumanPrepared {
    const { kind, hold }: IVocalize = context.params;
    const row: IVocal = VOCAL[kind];
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "prepare" | "voice" | "recover" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: row.rise, fixed: true, event: false },
        { name: "voice", length: hold ?? row.hold, fixed: true },
        { name: "recover", length: VOCAL_RECOVERY, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      family: kind,
      decisive: "voice",
      interrupts: RECOVERY_CUTS,
      parts: [
        AutoMovieMotionHumanPose.add(context, {
          phases,
          start: "start",
          end: "end",
          rise: row.rise,
          fall: VOCAL_RECOVERY,
          angles: row.angles,
        }),
      ],
    });
  }

  /**
   * Guard a sore area and clutch it with one free hand.
   *
   * The palm goes to the temple, sternum or side of the neck. A reach behind
   * the body lays the back of the hand on the lower back with its fingers
   * pointing across the waist. The temple and neck use the selected hand's
   * side. The hand makes contact at `grip` after 0.625 s, follows the site's
   * bone, and returns to its entry posture within 0.5 s after `release`.
   * A cut to `stand` or `gesture` opens at `release`.
   *
   * Keefe et al. (1984) observed guarding and touching in low-back pain.
   * The guards, timing and other sites are provisional staging choices.
   *
   * @param context The occurrence with its site, hand and optional dwell.
   * @returns The guard and self-grip with `grip` as its decisive event.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `hand` when it holds
   *   an object or bears on a support. Free the hand or choose the other.
   *   `parameter` on `phases[1].length` for a negative `hold`. The grip may
   *   also refuse an unreachable site or an inadmissible approach.
   * @see https://pubmed.ncbi.nlm.nih.gov/6238269/
   * @see https://pubmed.ncbi.nlm.nih.gov/40359619/
   */
  export function painClutch(
    context: IAutoMovieMotionHumanActionContext<IPainClutch>,
  ): IAutoMovieMotionHumanPrepared {
    const { site, hand = "right", hold = 0.75 }: IPainClutch = context.params;
    const side: AutoMovieHumanSide = AutoMovieMotionHumanEntry.free(context, {
      side: hand,
      axis: "hand",
    });
    const row: IPain = PAIN[site];
    const phases: IAutoMovieMotionHumanPhases<PainInstant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "prepare", length: CLUTCH_REACH, fixed: true, event: false },
          { name: "clutch", length: hold, fixed: true, event: false },
          { name: "unwind", length: CLUTCH_RETURN, fixed: true, event: false },
        ],
      });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.entered(context, { phases });
    const guard: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanPose.add(
      context,
      {
        phases,
        start: "start",
        end: "end",
        rise: CLUTCH_REACH,
        fall: CLUTCH_RETURN,
        angles: row.angles,
      },
    );
    const guarded: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(context, [base, guard]);
    const contact: IAutoMovieMotionHumanPreparedPart =
      site === "back"
        ? lowerBackContact(guarded, phases, side)
        : AutoMovieMotionHumanGrip.on(guarded, {
            phases,
            side,
            target: { type: "site", site: row.regions[side] },
            time: "clutch",
            release: "unwind",
            back: "end",
          });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      family: "painClutch",
      decisive: "grip",
      interrupts: RELEASE_CUTS,
      parts: [guard, contact],
    });
  }
}

/** Lay the back of the hand on the lumbar site. */
function lowerBackContact(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<PainInstant>,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPreparedPart {
  const reached: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanReach.arm(context, {
      phases,
      side,
      back: "end",
      elbow: { type: "preset", preset: "behind" },
      shape: "flat",
      stages: [
        {
          type: "goal",
          start: "clutch",
          end: "unwind",
          touch: true,
          goal: {
            effector: { type: "hand", side, surface: "handBack" },
            target: { type: "site", site: "lowerBack" },
            align: "contact",
            offset: {
              position: { x: 0, y: 0, z: 0 },
              rotation: LOWER_BACK_TURN[side],
            },
          },
        },
      ],
    });
  const slot: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanSlot.claim(context, {
      phases,
      entity: context.subject,
      site: "lowerBack",
      role: "grip",
      side,
      start: "clutch",
      end: "unwind",
    });
  const start: number = phases.time("clutch");
  const end: number = phases.time("unwind");
  return {
    ...reached,
    claims: [...reached.claims, ...slot.claims],
    events: [
      ...reached.events,
      { name: "grip", time: start },
      { name: "release", time: end },
    ],
    contacts: [
      ...reached.contacts,
      {
        part: `${side}Hand`,
        kind: "grip",
        start: start / phases.end,
        end: end / phases.end,
        region: side === "left" ? "handBackLeft" : "handBackRight",
        support: {
          kind: "person",
          subject: context.subject,
          type: "region",
          region: "lowerBack",
        },
      },
    ],
  };
}

type PainInstant = "start" | "prepare" | "clutch" | "unwind" | "end";

/** Opposite quarter turns point each hand across the back, as in parade rest. */
const LOWER_BACK_TURN: Readonly<Record<AutoMovieHumanSide, IAutoMovieQuaternion>> = {
  left: { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  right: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
};

const LAUGH_PREPARE: number = 0.125;
const VOCAL_RECOVERY: number = 0.375;
const CLUTCH_REACH: number = 0.625;
const CLUTCH_RETURN: number = 0.5;

/** Joints the pinned self-action roles take through their orbits. */
const ROLL_BONES: Readonly<
  Record<AutoMovieMotionHumanExpression.IRoll["kind"], readonly AutoMovieHumanoidBone[]>
> = {
  neckRoll: ["neck"],
  shoulderRoll: ["leftShoulder", "rightShoulder"],
};

/** A staged vocal effort's fixed timing and peak pose. */
interface IVocal {
  rise: number;
  hold: number;
  angles: IAutoMovieMotionHumanPose.Angles;
}

const VOCAL: Readonly<Record<AutoMovieMotionHumanExpression.VocalKind, IVocal>> = {
  scream: {
    rise: 0.125,
    hold: 0.875,
    angles: {
      jaw: [29, 0, 0],
      head: [-10, 0, 0],
      chest: [-5, 0, 0],
      leftShoulder: [0, 5, 0],
      rightShoulder: [0, 5, 0],
    },
  },
  shout: {
    rise: 0.25,
    hold: 0.375,
    angles: { jaw: [18, 0, 0], head: [4, 0, 0], chest: [6, 0, 0] },
  },
};

/** A self-contact site by hand and the guard around it. */
interface IPain {
  regions: Readonly<Record<AutoMovieHumanSide, AutoMovieHumanoidRegion>>;
  angles: IAutoMovieMotionHumanPose.Angles;
}

const PAIN: Readonly<Record<AutoMovieMotionHumanExpression.PainSite, IPain>> = {
  head: {
    regions: { left: "templeLeft", right: "templeRight" },
    angles: { head: [10, 0, 0], neck: [4, 0, 0] },
  },
  chest: {
    regions: { left: "sternum", right: "sternum" },
    angles: { chest: [10, 0, 0], head: [6, 0, 0] },
  },
  back: {
    regions: { left: "lowerBack", right: "lowerBack" },
    angles: { spine: [4, 0, 0], chest: [4, 0, 0] },
  },
  neck: {
    regions: { left: "neckLeft", right: "neckRight" },
    angles: { neck: [4, 0, 0], leftShoulder: [0, 4, 0], rightShoulder: [0, 4, 0] },
  },
};

const RECOVERY_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: { start: "recover", end: 1 }, blend: "smooth" },
      { target: "gesture", window: { start: "recover", end: 1 }, blend: "smooth" },
    ],
  });

const RELEASE_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: { start: "release", end: 1 }, blend: "smooth" },
      { target: "gesture", window: { start: "release", end: 1 }, blend: "smooth" },
    ],
  });
