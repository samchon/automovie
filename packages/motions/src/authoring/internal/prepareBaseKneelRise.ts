import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { floorEntry } from "../../internal/floor-support/floorEntry";
import { kneel } from "../../internal/floor-support/kneeling/kneel";
import { prepareStandPosture } from "../../compose/locomotion/prepareStandPosture";
import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";
import { planHumanAction } from "../../compose/prepared/planHumanAction";
import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";

/** Reverse the fitted half-kneel phases from the displayed entry. */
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
  const preceding: IAutoMovieMotionHumanPrepared | undefined = from?.motion;
  const first: IAutoMovieMotionHumanPreparedTrack | undefined = preceding?.tracks[0];
  const reusable: IAutoMovieMotionHumanEntryState["from"] =
    preceding !== undefined &&
    preceding.ends?.kind === "kneeling" &&
    preceding.overlay !== true &&
    preceding.physical !== true &&
    preceding.balance === undefined &&
    (preceding.balanceWindow === undefined ||
      preceding.balanceWindow === null) &&
    preceding.inputs.length === 0 &&
    preceding.tracks.length === 2 &&
    first?.type === "posture" &&
    first.name === prepareBaseKneelRise.DESCENT
      ? from
      : undefined;
  const lead: AutoMovieHumanSide = props.lead ?? "right";
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const motion: IAutoMovieMotionHumanPrepared =
    reusable?.motion ?? prepareEnteredDescent(context, lead, contact, end, display);
  const track: IAutoMovieMotionHumanPreparedTrack | undefined = motion.tracks[0];
  if (track?.type !== "posture")
    throw unavailable("the half-kneel has no prepared posture to reverse");

  const knee: IAutoMovieMotionHumanPreparedContact["part"] =
    `${lead}LowerLeg`;
  const bearing: IAutoMovieMotionHumanPreparedContact | undefined =
    motion.contacts.find(
      (window): boolean => window.part === knee && window.kind === "bear" &&
        window.end === 1 && window.material !== undefined,
    );
  const enteredAt: number = reusable?.share ?? 1;
  if (bearing === undefined || !(0 < bearing.start && bearing.start <= enteredAt))
    throw unavailable("the requested leading knee has no prepared bearing at entry");

  const landingShare: number = bearing.start;
  const landed: number = landingShare * motion.end;
  const retained: readonly IAutoMovieMotionHumanPreparedContact[] =
    motion.contacts.filter(({ end }): boolean => end === 1);
  const supports = new Map(retained.map((window) =>
    [window, findSupport(window, entry.supports)] as const,
  ));
  if (
    motion.contacts.some(({ support }): boolean => support.kind !== "ground") ||
    retained.length !== 3 ||
    entry.supports.length !== retained.length ||
    [...supports.values()].includes(undefined)
  )
    throw unavailable("the entered knee and feet must still bear on the descent's original ground");

  const entered: IAutoMovieMotionHumanPosture | undefined =
    reusable === undefined ? floorEntry.displayed(context) : undefined;
  const opening: IAutoMovieMotionHumanPosture = entered ?? track.read(landed);
  const observed: readonly AutoMovieHumanoidBone[] =
    entered === undefined ? ENTRY_BONES : body.colliders.bones;
  const bones = body.poseResolution.prepareBones(observed);
  const drawn: IAutoMovieResolvedBones = bones.map(entry.pose);
  // The posture track leaves ankle goals for the descent's evaluator to close.
  const readDescent = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const expected: IAutoMovieResolvedBones = bones.map(
    display(readDescent(landed, [])),
  );
  const position: number = entered === undefined
    ? AutoMovieEngineFilmTolerance.SITE
    : AutoMovieEngineFilmTolerance.REFINEMENT;
  const attitude: number = entered === undefined
    ? AutoMovieEngineFilmTolerance.SITE_ATTITUDE
    : AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE;
  if (observed.some((bone): boolean => {
    const index: number = AutoMovieEngineBoneIndex[bone];
    return (
      AutoMovieEngineVector3.distance(drawn[index]!.worldPosition, expected[index]!.worldPosition) >
        position ||
      AutoMovieEngineQuaternion.angle(drawn[index]!.worldRotation, expected[index]!.worldRotation) >
        (attitude * Math.PI) / 180
    );
  }))
    throw unavailable("the displayed entry has moved away from the fitted half kneel");

  const duration: number = settled - contact;
  const rate: number = landed / duration;
  const contactShare: number = contact / end;
  const remapped: IAutoMovieMotionHumanPreparedContact[] = motion.contacts.map(
    (window): IAutoMovieMotionHumanPreparedContact => ({
      ...window,
      ...(entered === undefined ? undefined : supports.get(window)),
      // The fitted landing is still during the new opening hold.
      start: window.end === 1 ? 0 : riseShare(window.end),
      end: window.start === 0 ? 1 : riseShare(window.start),
    }),
  );
  // A foot that moves as soon as the descent starts has no opening plant
  // window to reverse. It still plants on its original ground when standing.
  for (const part of ["leftFoot", "rightFoot"] as const) {
    if (remapped.some((window) =>
      window.part === part && window.kind === "plant" && window.end === 1,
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
            return reverse(read, entered ?? read(landed));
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

/** Prepare the quiet reverse lunge anchored to the displayed front plant. */
function prepareEnteredDescent(
  context: IAutoMovieMotionHumanActionContext,
  lead: AutoMovieHumanSide,
  hold: number,
  end: number,
  display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay>,
): IAutoMovieMotionHumanPrepared {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const front: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const knee: IAutoMovieMotionHumanEntryState.ISupport | undefined = entry.supports.find(
    ({ part }): boolean => part === `${lead}LowerLeg`,
  );
  const feet: IAutoMovieMotionHumanEntryState.ISupport[] = entry.supports.filter(
    ({ part, kind }): boolean =>
      kind === "plant" && (part === "leftFoot" || part === "rightFoot"),
  );
  const linear: number = AutoMovieEngineVector3.length(entry.velocity.linear);
  const angular: number = AutoMovieEngineVector3.length(entry.velocity.angular);
  const attitude: number = (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180;
  if (
    entry.supports.length !== 3 ||
    entry.supports.some(({ support }): boolean =>
      support.kind !== "ground" || (support.height ?? 0) !== 0,
    ) ||
    knee?.kind !== "bear" ||
    knee.load !== undefined ||
    knee.material?.bone !== knee.part ||
    Math.abs(knee.material.clearance) > AutoMovieEngineFilmTolerance.SITE ||
    !entry.feet.left.planted ||
    !entry.feet.right.planted ||
    feet.length !== 2 ||
    feet[0]!.part === feet[1]!.part ||
    feet.some(({ socket, load, material }): boolean =>
      socket !== undefined || load !== undefined || material !== undefined,
    ) ||
    entry.holds.left !== undefined ||
    entry.holds.right !== undefined ||
    linear * end > AutoMovieEngineFilmTolerance.REFINEMENT ||
    angular * end > attitude
  )
    throw unavailable(
      "the entry needs a still free-handed half kneel bearing on the requested knee and both feet on the default ground plane",
    );

  const yaw: number = entry.posture.yaw;
  const ankleOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    humanFrameTurn(yaw),
    body.rest[AutoMovieEngineBoneIndex[`${front}Foot`]]!,
  );
  const ankle: IAutoMovieVector3 = entry.feet[front].ankle;
  const standing: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: ankle.x - ankleOffset.x, y: 0, z: ankle.z - ankleOffset.z },
    yaw,
  );
  const pose: IAutoMoviePose = display(standing);
  const bones: IAutoMovieResolvedBones = body.poseResolution
    .prepareBones(["leftFoot", "rightFoot"])
    .map(pose);
  const reference: IAutoMovieMotionHumanActionContext = {
    ...context,
    entry: {
      ...entry,
      base: { kind: "standing" },
      posture: standing,
      pose,
      feet: { left: foot("left"), right: foot("right") },
      supports: feet,
    },
  };
  const plan: IHumanPlan = planHumanAction(
    kneel.plan(
      {
        ...reference,
        params: { kind: "one", knee: lead, hold, rise: false },
      },
      "free",
    ),
    reference,
  );
  return { ...prepareHumanPlan(plan), end: plan.end, interrupts: {} };

  function foot(side: AutoMovieHumanSide): IAutoMovieMotionHumanEntryState.IFoot {
    const bone: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    return {
      ...entry.feet[side],
      ankle: bone.worldPosition,
      rotation: bone.worldRotation,
    };
  }
}

/** The source posture an unassisted rise can reuse. */
export namespace prepareBaseKneelRise {
  /** Posture track of a free-handed, carrier-free half-kneel descent. */
  export const DESCENT: string = "halfKneelDescent";
}

/** Check that the entered support still names the same material bearing. */
function findSupport(
  window: IAutoMovieMotionHumanPreparedContact,
  entered: readonly IAutoMovieMotionHumanEntryState.ISupport[],
): IAutoMovieMotionHumanEntryState.ISupport | undefined {
  const { support, material }: IAutoMovieMotionHumanPreparedContact = window;
  if (support.kind !== "ground") return undefined;
  return entered.find(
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
    fix: "enter a stationary reverse-lunge half kneel with free hands and the requested knee bearing",
  });
}

const ENTRY_BONES: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "leftLowerLeg",
  "rightLowerLeg",
  "leftFoot",
  "rightFoot",
];
