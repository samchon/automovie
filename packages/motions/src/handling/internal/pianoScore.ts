import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPianoScore,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropDrive,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { typeText } from "../../everyday/internal/typeText";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../posture/internal/poseBones";
import { PianoScoreData } from "./PianoScoreData";
import { prepareFitPianoScoreContact } from "./fitPianoScoreContact";
import { pianoScoreEvents } from "./pianoScoreEvents";
import { pianoScoreHand, preparePianoScoreHand } from "./pianoScoreHand";
import { resolvePianoScoreVoicing } from "./resolvePianoScoreVoicing";
import { refitHumanPosture } from "../../posture/internal/refitHumanPosture";

/*
 * Play named keys on a fixed upright piano from a seated base. The authored
 * score fixes each digit, hand, depression and release. The moving key and its
 * fingertip share the same travel fraction, so a note can be held while the
 * other hand plays. Co-timed keys on a hand form one voicing on a shared wrist,
 * with each fingertip fitted to its own key. The law refuses a voicing that
 * misses any fitted boundary by more than 5 mm, a provisional contact margin
 * for the polygon rig. Zhu et al. describe a shared wrist and per-finger
 * inverse kinematics (doi:10.1002/cav.1477). Huang et al. distinguish note and
 * chord timing in MOSA (doi:10.1109/TASLP.2024.3407529).
 */
export const pianoScore: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPianoScore> =
  {
    name: "pianoScore",
    interrupts: {},
    plan,
  };

/*
 * Resolve the score over the seated entry's existing supports.
 */
function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPianoScore>,
): IAutoMovieMotionHumanActionPlan {
  const { entry, params } = context;
  if (entry.base.kind !== "seated" || context.carrier !== undefined)
    refuse("base", entry.base.kind, "enter this score seated at the keyboard");
  const piano: IAutoMovieMotionHumanPropReader = context.prop(params.prop);
  if (
    piano.prop.fixed !== true ||
    piano.prop.motion !== undefined ||
    piano.prop.articulate === undefined
  )
    refuse(
      "prop",
      params.prop,
      "place the upright piano as a fixed articulated prop",
    );
  if (params.notes.length === 0)
    refuse("notes", 0, "provide at least one scored key");
  if (params.notes[0]!.from < PianoScoreData.READY)
    refuse(
      "notes.from",
      params.notes[0]!.from,
      "allow 0.25 s for the seated entry to settle before the first key contact",
    );

  const groups: Record<AutoMovieHumanSide, resolvePianoScoreVoicing.Key[][]> = {
    left: [],
    right: [],
  };
  // Until when each key of the keyboard is held, in the order of its sites.
  const until: number[] = [];
  const sites: readonly IAutoMovieAffordance[] = piano.prop.affordances ?? [];
  const state: Readonly<Record<string, number>> =
    piano.state?.(context.start) ?? {};
  const frame: IAutoMovieRigidTransform = piano.frame(context.start);
  const bends: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: AutoMovieMotionHumanBend.hang(
      context.body,
      entry.posture,
      "left",
      0.1,
    ),
    right: AutoMovieMotionHumanBend.hang(
      context.body,
      entry.posture,
      "right",
      0.1,
    ),
  };
  const notes: resolvePianoScoreVoicing.Key[] = [];
  const entryShape: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of entry.pose.joints)
    entryShape[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  let duration: number = 0;
  for (const score of params.notes) {
    if (score.hand !== "left" && score.hand !== "right")
      refuse("notes.side", score.hand, "name the left or right hand");
    if (
      score.digit !== "thumb" &&
      score.digit !== "index" &&
      score.digit !== "middle" &&
      score.digit !== "ring" &&
      score.digit !== "little"
    )
      refuse("notes.digit", score.digit, "name one of the hand's five digits");
    const previous: resolvePianoScoreVoicing.Key | undefined = notes.at(-1);
    if (
      0 >= score.from ||
      score.from >= score.at ||
      score.at > score.release ||
      score.release >= score.to ||
      (previous !== undefined && previous.score.from > score.from)
    )
      refuse(
        "notes",
        score.key,
        "use finite 0 < from < at <= release < to times, in attack order",
      );
    const own: resolvePianoScoreVoicing.Key[][] =
      score.hand === "left" ? groups.left : groups.right;
    const group: resolvePianoScoreVoicing.Key[] | undefined = own.at(-1);
    const prior: IAutoMovieMotionHumanPianoScore.INote | undefined =
      group?.[0]?.score;
    const simultaneous: boolean = prior?.from === score.from;
    if (prior !== undefined && prior.to >= score.from) {
      if (
        !simultaneous ||
        prior.at !== score.at ||
        prior.release !== score.release ||
        prior.to !== score.to
      )
        refuse(
          "notes.side",
          score.hand,
          "match all four chord times or leave time for the hand to travel",
        );
      if (
        group!.some(
          ({ score: member }): boolean => member.digit === score.digit,
        )
      )
        refuse(
          "notes.digit",
          score.digit,
          "assign a different digit to each key of the chord",
        );
    }
    // The authored key resolved to its site once, by a scan of the sites.
    const index: number = sites.findIndex(
      (site: IAutoMovieAffordance): boolean => site.id === score.key,
    );
    if ((until[index] ?? 0) >= score.from)
      refuse(
        "notes.key",
        score.key,
        "use different keys for overlapping notes and leave time to transfer a key",
      );

    const key: IAutoMovieAffordance | undefined = sites[index];
    if (
      !/^key(?:[1-9]|[1-7][0-9]|8[0-8])$/.test(score.key) ||
      key?.kind !== "button" ||
      key.travel === undefined ||
      key.travel <= 0 ||
      key.rides !== undefined ||
      key.follows !== undefined ||
      AutoMovieEngineAffordanceArticulation.travel(sites, state, score.key) !==
        0
    )
      refuse(
        "notes.key",
        score.key,
        "name an upright piano button that starts at rest",
      );
    const note: resolvePianoScoreVoicing.Key = { score, key };
    notes.push(note);
    if (simultaneous) group!.push(note);
    else own.push([note]);
    until[index] = score.to;
    duration = Math.max(duration, score.to);
  }

  const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    duration,
  );
  const bones: IAutoMovieResolvedBones = poseBones(context.body, entry.pose);
  const byHand: Record<AutoMovieHumanSide, resolvePianoScoreVoicing.Voicing[]> =
    {
      left: groups.left.map(
        (keys): resolvePianoScoreVoicing.Voicing =>
          resolvePianoScoreVoicing(context, frame, keys, bends.left),
      ),
      right: groups.right.map(
        (keys): resolvePianoScoreVoicing.Voicing =>
          resolvePianoScoreVoicing(context, frame, keys, bends.right),
      ),
    };
  // Reuse the final key return's duration for withdrawal, shortened by the
  // end of the score or a later strike on one of those keys.
  function returnAt(voicings: resolvePianoScoreVoicing.Voicing[]): number {
    const last: resolvePianoScoreVoicing.Voicing = voicings.at(-1)!;
    const { release, to } = last.score;
    let end: number = Math.min(duration, to + (to - release));
    for (const { score } of notes)
      if (
        score.from > to &&
        last.notes.some((note): boolean => note.score.key === score.key)
      )
        end = Math.min(end, score.from);
    return end;
  }
  // One hand's samples of the score and its arm's goal, left before right.
  const plays: IPlay[] = [];
  for (const side of ["left", "right"] as const) {
    const voicings: resolvePianoScoreVoicing.Voicing[] =
      side === "left" ? byHand.left : byHand.right;
    if (voicings.length === 0) continue;
    plays.push({
      side,
      voicings,
      sample: preparePianoScoreHand(voicings, returnAt(voicings)),
      arm: prepareMovingArm(
        bones[
          side === "left"
            ? AutoMovieEngineBoneIndex.leftHand
            : AutoMovieEngineBoneIndex.rightHand
        ]!,
        bones[
          side === "left"
            ? AutoMovieEngineBoneIndex.leftLowerArm
            : AutoMovieEngineBoneIndex.rightLowerArm
        ]!.worldPosition,
      ),
    });
  }
  const hands: AutoMovieHumanSide[] = plays.map(
    (play: IPlay): AutoMovieHumanSide => play.side,
  );

  // Simultaneous boundaries share a single arm fit, with the same pair of
  // goals as the displayed pose. Transport uses these actual contact angles.
  const boundaries: IBoundary[] = [];
  for (const play of plays)
    for (const voicing of play.voicings) {
      const { from, at, release, to } = voicing.score;
      const fit: ReturnType<typeof prepareFitPianoScoreContact> =
        prepareFitPianoScoreContact(context.body, voicing);
      const checked: Array<IPlanCheckedItem> = [
        { time: from, end: 0 },
        { time: to, end: 1 },
      ];
      if (voicing.notes.length > 1) {
        checked.push({ time: at });
        if (release !== at) checked.push({ time: release });
      }
      for (const { time, end } of checked) {
        const contacts: Array<IPlanContactsItem> =
          boundaries.find((boundary: IBoundary): boolean => boundary.time === time)
            ?.contacts ?? [];
        contacts.push(
          end === undefined ? { voicing, fit } : { voicing, fit, end },
        );
        if (
          !boundaries.some((one: IBoundary): boolean => one.contacts === contacts)
        )
          boundaries.push({ time, contacts });
      }
    }
  for (const { time, contacts } of boundaries) {
    const arms: IAutoMovieMotionHumanPosture["limbs"] = {
      leftArm: entry.posture.limbs.leftArm,
      rightArm: entry.posture.limbs.rightArm,
    };
    for (const play of plays) {
      const goal: IAutoMovieHumanLimbGoal = play.arm(play.sample(time));
      if (play.side === "left") arms.leftArm = goal;
      else arms.rightArm = goal;
    }
    const pose: IAutoMoviePose = refitHumanPosture(
      context.body,
      entry.pose,
      arms,
      {},
    ).pose;
    for (const { voicing, fit, end } of contacts) {
      const joints: IAutoMovieMotionHumanPosture["joints"] = fit(
        pose,
        end === undefined,
      );
      if (end !== undefined) voicing.ends[end] = joints;
    }
  }
  const fingers: ReturnType<typeof prepareFingers> =
    prepareFingers(entryShape);
  return {
    duration,
    contacts: base.contacts,
    events: pianoScoreEvents(
      notes.map(
        ({
          score,
        }: resolvePianoScoreVoicing.Key): IAutoMovieMotionHumanPianoScore.INote =>
          score,
      ),
      duration,
    ),
    drives: notes.map(
      ({
        score,
        key,
      }: resolvePianoScoreVoicing.Key): IAutoMovieMotionPropDrive => {
        const depress: (t: number) => number = prepareDepression(score);
        return {
          prop: params.prop,
          articulation: score.key,
          from: score.from / duration,
          to: score.to / duration,
          travel: (t: number): number => key.travel! * depress(t),
        };
      },
    ),
    hands,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const held: IAutoMovieMotionHumanPosture = base.posture(t);
      const posture: IAutoMovieMotionHumanPosture = {
        ...held,
        limbs: { ...held.limbs },
        joints: { ...held.joints },
        digits: { ...held.digits },
      };
      if (t > 0)
        for (const play of plays) {
          const hand: pianoScoreHand.ISample = play.sample(t);
          if (play.side === "left") posture.limbs.leftArm = play.arm(hand);
          else posture.limbs.rightArm = play.arm(hand);
          fingers(t, posture, hand);
        }
      return posture;
    },
  };
}
/*
 * Minimum-jerk progress from the undepressed surface to the key's stop.
 */
function prepareDepression(
  score: IAutoMovieMotionHumanPianoScore.INote,
): (t: number) => number {
  return (t: number): number => {
    if (t <= score.from || t >= score.to) return 0;
    if (t >= score.at && t <= score.release) return 1;
    // The symmetric polynomial read keeps a nearly released key nonnegative.
    // Near full depression, floating-point evaluation can exceed one by an ulp.
    const ratio: number =
      t < score.at
        ? (t - score.from) / (score.at - score.from)
        : (score.to - t) / (score.to - score.release);
    return Math.min(1, AutoMovieEngineMotionSampling.minimumJerkShare(ratio));
  };
}

/*
 * Read the wrist and elbow goals shared by planning and playback.
 */
function prepareMovingArm(
  entry: IAutoMovieResolvedBone,
  elbow: IAutoMovieVector3,
): (hand: pianoScoreHand.ISample) => IAutoMovieHumanLimbGoal {
  return ({
    note,
    previous,
    transport,
  }: pianoScoreHand.ISample): IAutoMovieHumanLimbGoal => {
    if (transport === 1) return note.arm;
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
      previous?.arm.point ?? entry.worldPosition,
      note.arm.point,
      transport,
    );
    return {
      ...note.arm,
      point: AutoMovieEngineVector3.add(
        point,
        AutoMovieEngineVector3.scale(
          note.normal,
          typeText.HOVER * Math.sin(Math.PI * transport),
        ),
      ),
      bend: AutoMovieEngineVector3.lerp(
        previous?.arm.bend ?? elbow,
        note.arm.bend,
        transport,
      ),
      rotation: AutoMovieEngineQuaternion.slerp(
        previous?.arm.rotation ?? entry.worldRotation,
        note.arm.rotation!,
        transport,
      ),
    };
  };
}

/*
 * Place one hand's digits while preserving the other hand's goals.
 */
function prepareFingers(
  entryShape: IAutoMovieMotionHumanPosture["joints"],
): (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
  hand: pianoScoreHand.ISample,
) => void {
  return (
    t: number,
    posture: IAutoMovieMotionHumanPosture,
    { note, previous, transport }: pianoScoreHand.ISample,
  ): void => {
    const digits: NonNullable<IAutoMovieMotionHumanPosture["digits"]> =
      posture.digits!;
    for (const digit of Object.keys(digits) as AutoMovieHumanDigit[])
      if (digit.startsWith(note.score.hand)) delete digits[digit];
    const retracting: boolean = t > note.score.to;
    if (retracting || t < note.score.from) {
      // Transport uses the fitted release and attack shapes. After the last
      // release the fitted fingers travel back toward the entry shape.
      for (const bone of Object.keys(note.ends[0]) as AutoMovieHumanoidBone[]) {
        const from = (previous?.ends[1] ?? entryShape)[bone]!;
        const to = note.ends[retracting ? 1 : 0][bone]!;
        posture.joints[bone] = [
          from[0] + (to[0] - from[0]) * transport,
          from[1] + (to[1] - from[1]) * transport,
          from[2] + (to[2] - from[2]) * transport,
        ];
      }
    } else {
      Object.assign(posture.joints, note.shape);
      const travel: number = prepareDepression(note.score)(t);
      for (const contact of note.notes)
        digits[contact.digit] = goal(
          AutoMovieEngineVector3.lerp(
            contact.points[0],
            contact.points[1],
            travel,
          ),
          contact.normal,
        );
    }
  };
}

/*
 * The moving button's top meets the active fingertip.
 */
function goal(
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieHumanDigitGoal {
  return { point, normal, surface: "tip", contact: true };
}

/*
 * Report the score field and its corrected authoring direction.
 */
function refuse(axis: string, value: RefuseValue, fix: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason: "the input cannot be placed as a seated piano score",
    fix,
  });
}

/*
 * The record of `IPlanContactsItem`'s site.
 */
type IPlanContactsItem = {
  voicing: resolvePianoScoreVoicing.Voicing;
  fit: ReturnType<typeof prepareFitPianoScoreContact>;
  end?: ContactsEndItem;
};

/*
 * The alternatives of `ContactsEndItem`'s site.
 */
type ContactsEndItem = 0 | 1;

/*
 * The record of `IPlanCheckedItem`'s site.
 */
type IPlanCheckedItem = { time: number; end?: CheckedEndItem };

/*
 * The alternatives of `CheckedEndItem`'s site.
 */
type CheckedEndItem = 0 | 1;

/*
 * The record of `IBoundariesItemEntry`'s site.
 */
type IBoundariesItemEntry = {
  voicing: resolvePianoScoreVoicing.Voicing;
  fit: ReturnType<typeof prepareFitPianoScoreContact>;
  end?: EndItemEntry;
};
/*
 * The alternatives of `EndItemEntry`'s site.
 */
type EndItemEntry = 0 | 1;

/*
 * The alternatives of `RefuseValue`'s site.
 */
type RefuseValue = string | number;

/*
 * A boundary's time and the contacts checked at it.
 */
interface IBoundary {
  time: number;
  contacts: Array<IBoundariesItemEntry>;
}

/*
 * One hand's voicings, its samples of them and its arm's goal at a sample.
 */
interface IPlay {
  side: AutoMovieHumanSide;
  voicings: resolvePianoScoreVoicing.Voicing[];
  sample: (t: number) => pianoScoreHand.ISample;
  arm: (hand: pianoScoreHand.ISample) => IAutoMovieHumanLimbGoal;
}
