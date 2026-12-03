import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";

/** Rise along a fitted descent that still matches the displayed entry. */
export function prepareBaseKneelRise<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IKneelDown<Instant>,
  contact: number,
  settled: number,
): IAutoMovieMotionHumanPreparedPart {
  const end: number = props.phases.end;
  if (!(0 < contact && contact < settled && settled < end))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "times",
      value: { contact, settled },
      reason: "the rise needs a knee release followed by time to reach standing",
      fix: "put contact before settled and both inside the phases",
    });
  if (
    props.knees !== "one" ||
    (props.hands ?? "free") !== "free" ||
    props.on !== undefined ||
    context.carrier !== undefined
  )
    throw unavailable("the prepared rise needs a free-handed half kneel on fixed ground at its entered site");

  const { entry, body }: IAutoMovieMotionHumanActionContext = context;
  const from: IAutoMovieMotionHumanEntryState["from"] = entry.from;
  const motion = from?.motion;
  const track = motion?.tracks[0];
  if (
    from === undefined ||
    motion === undefined ||
    motion.ends?.kind !== "kneeling" ||
    motion.overlay === true ||
    motion.physical === true ||
    motion.balance !== undefined ||
    motion.balanceWindow != null ||
    motion.inputs.length !== 0 ||
    motion.tracks.length !== 2 ||
    track?.type !== "posture" ||
    track.name !== prepareBaseKneelRise.DESCENT
  )
    throw unavailable("the preceding action did not leave a reusable prepared half-kneel descent");

  const knee: IAutoMovieMotionHumanPreparedContact["part"] =
    `${props.lead ?? "right"}LowerLeg`;
  const bearing: IAutoMovieMotionHumanPreparedContact | undefined =
    motion.contacts.find(
      (window): boolean => window.part === knee && window.kind === "bear" &&
        window.end === 1 && window.material !== undefined,
    );
  if (bearing === undefined || !(0 < bearing.start && bearing.start <= from.share))
    throw unavailable("the requested leading knee has no prepared bearing at entry");

  const landingShare: number = bearing.start;
  const landed: number = landingShare * motion.end;
  const retained: readonly IAutoMovieMotionHumanPreparedContact[] =
    motion.contacts.filter(({ end }): boolean => end === 1);
  if (
    motion.contacts.some(({ support }): boolean => support.kind !== "ground") ||
    retained.length !== 3 ||
    entry.supports.length !== retained.length ||
    !retained.every((window): boolean => matchesSupport(window, entry.supports))
  )
    throw unavailable("the entered knee and feet must still bear on the descent's original ground");

  const opening: IAutoMovieMotionHumanPosture = track.read(landed);
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const bones = body.poseResolution.prepareBones(ENTRY_BONES);
  const drawn: IAutoMovieResolvedBones = bones.map(entry.pose);
  // The posture track leaves ankle goals for the descent's evaluator to close.
  const readDescent = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const expected: IAutoMovieResolvedBones = bones.map(
    display(readDescent(landed, [])),
  );
  if (ENTRY_BONES.some((bone): boolean => {
    const index: number = AutoMovieEngineBoneIndex[bone];
    return (
      AutoMovieEngineVector3.distance(drawn[index]!.worldPosition, expected[index]!.worldPosition) >
        AutoMovieEngineFilmTolerance.SITE ||
      AutoMovieEngineQuaternion.angle(drawn[index]!.worldRotation, expected[index]!.worldRotation) >
        (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180
    );
  }))
    throw unavailable("the displayed entry has moved away from the fitted half kneel");

  const duration: number = settled - contact;
  const rate: number = landed / duration;
  const contactShare: number = contact / end;
  const remapped: IAutoMovieMotionHumanPreparedContact[] = motion.contacts.map(
    (window): IAutoMovieMotionHumanPreparedContact => ({
      ...window,
      // The fitted landing is still during the new opening hold.
      start: window.end === 1 ? 0 : riseShare(window.end),
      end: window.start === 0 ? 1 : riseShare(window.start),
    }),
  );
  // A foot that moves as soon as the descent starts has no opening plant
  // window to reverse. It still plants on its original ground when standing.
  for (const part of ["leftFoot", "rightFoot"] as const) {
    if (remapped.some((window) =>
      window.part === part && window.kind === "plant" && window.end === 1
    )) continue;
    const foot = retained.find(
      (window) => window.part === part && window.kind === "plant",
    );
    if (foot === undefined)
      throw unavailable("the descent did not prepare both foot supports");
    remapped.push({
      part,
      kind: "plant",
      support: foot.support,
      start: settled / end,
      end: 1,
    });
  }
  const prepareRead: IAutoMovieMotionHumanPreparedPosture["prepareRead"] =
    track.prepareRead;
  return prepareHumanPlan({
    base: { kind: "standing" },
    end,
    events: [
      { name: "kneeOff", time: contact },
      { name: "settled", time: settled },
    ],
    contacts: remapped,
    posture: reverse(track.read, opening),
    ...(prepareRead === undefined
      ? {}
      : {
          preparePosture: (channels) => {
            const read: IAutoMovieMotionHumanActionPlan.Read = prepareRead(channels);
            return reverse(read, read(landed));
          },
        }),
  });

  function riseShare(share: number): number {
    if (share >= landingShare) return contactShare;
    return (contact + (1 - share / landingShare) * duration) / end;
  }

  function reverse(
    read: IAutoMovieMotionHumanActionPlan.Read,
    opening: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanActionPlan.Read {
    const standing: IAutoMovieMotionHumanPosture = read(0);
    return (t, projection, evaluation) =>
      t <= contact
        ? opening
        : t >= settled
          ? standing
          : read((settled - t) * rate, projection, evaluation);
  }
}

/** The source posture an unassisted rise can reuse. */
export namespace prepareBaseKneelRise {
  /** Posture track of a free-handed, carrier-free half-kneel descent. */
  export const DESCENT: string = "halfKneelDescent";
}

/** Check that the entered support still names the same material bearing. */
function matchesSupport(
  window: IAutoMovieMotionHumanPreparedContact,
  entered: readonly IAutoMovieMotionHumanEntryState.ISupport[],
): boolean {
  const { support, material }: IAutoMovieMotionHumanPreparedContact = window;
  return support.kind === "ground" && entered.some(
    (contact): boolean =>
      contact.part === window.part &&
      contact.kind === window.kind &&
      contact.region === window.region &&
      contact.support.kind === "ground" &&
      (contact.support.height ?? 0) === (support.height ?? 0) &&
      (material === undefined ||
        (contact.material !== undefined &&
          AutoMovieEngineVector3.distance(contact.material.point, material.point) <=
            AutoMovieEngineFilmTolerance.SITE)),
  );
}

function unavailable(reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "rise",
    value: true,
    reason,
    fix: "enter directly from a matching free-handed half-kneel descent on stationary ground",
  });
}

const ENTRY_BONES: readonly AutoMovieHumanoidBone[] = [
  "hips", "leftLowerLeg", "rightLowerLeg", "leftFoot", "rightFoot",
];
