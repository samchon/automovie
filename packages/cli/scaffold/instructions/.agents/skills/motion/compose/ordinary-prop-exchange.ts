import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanVerdicts,
  IAutoMovieProductionCheck,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
} from "@automovie/motions";
import type { IAutoMovieRenderFilm } from "@automovie/render";

export const subject = "ordinary-prop-exchange";
export const fps = 30;
export const duration = 8;
export const counterMark: IAutoMovieVector3 = { x: 0.32, y: 0.86, z: 0.37 };

const propId = "carton";
const giverId = "giver";
const receiverId = "receiver";
const giverHandle = "left";
const receiverHandle = "right";
const initialHold = 0.8;
const resultHold = 0.6;
const source = "src/composition/films/ordinary-prop-exchange-case.ts";
const clockTolerance = 1e-9;

type Passage = "transfer" | "withdraw" | "receiver-unavailable";

interface IExchange {
  body: IAutoMovieMotionHumanBody;
  carton: IAutoMovieMotionHumanProp;
  passage?: Passage;
  widen?: boolean;
}

interface ICartonHold {
  hold: number;
  stageElbow?: boolean;
}

/** Hold the entered stance while the left hand carries the carton. */
function standWithCarton(
  context: IAutoMovieMotionHumanActionContext<ICartonHold>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const standing: ReturnType<typeof AutoMovieMotionHumanEntry.base> =
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
  if (!standing.success) return standing;
  const held: ReturnType<typeof AutoMovieMotionHumanEntry.held> =
    AutoMovieMotionHumanEntry.held(context, {
      prop: propId,
      side: "left",
      axis: "hand",
    });
  if (!held.success) return held;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"hold">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "hold", length: context.params.hold, fixed: true, event: false },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | "hold" | "end"> = clock.value;
  const parts: IAutoMovieMotionHumanAuthoring.IPartOutcome[] = [];
  if (context.params.stageElbow === true) {
    const entered: IAutoMovieMotionHumanPosture = context.entry.posture;
    const [flexion, abduction, twist] = entered.joints.leftUpperArm!;
    const staged: IAutoMovieMotionHumanPosture = {
      ...entered,
      // Give the flexed forearm room beside the waist before the set-down.
      // The ten-degree shoulder opening is a blocking choice in clinical axes.
      // The entered base leaves the whole holding arm to custody. Keep its
      // elbow and wrist angles when keying the shoulder.
      joints: {
        leftUpperArm: [flexion, abduction + 10, twist],
        leftLowerArm: entered.joints.leftLowerArm!,
        leftHand: entered.joints.leftHand!,
      },
      limbs: {},
    };
    parts.push(
      AutoMovieMotionHumanPose.keys(context, {
        phases,
        channels: ["leftArm"],
        keys: [
          { time: "start", posture: staged },
          { time: "end", posture: staged },
        ],
      }),
      AutoMovieMotionHumanCustody.prepareCarry(context, {
        phases,
        prop: propId,
        sides: [held.value],
        start: "start",
        end: "end",
      }),
    );
  }
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: { ...clock, value: AutoMovieMotionHumanBase.entered(context, { phases }) },
    parts,
  });
}

/** Prepare the registered film's common source for either viewing scope. */
export function prepareExchange(input: IExchange): AutoMovieMotionHumanPerformance {
  const { body, carton, passage = "transfer", widen = true } = input;
  const giver: IAutoMovieMotionHumanPerformer = {
    subject: giverId,
    body,
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const receiver: IAutoMovieMotionHumanPerformer = {
    ...giver,
    subject: receiverId,
    at: { x: 0.64, y: 0, z: 0.74 },
    yaw: 180,
  };
  const lead = AutoMovieMotionHumanChain.subject(giverId).play({
    name: "stand",
    anchor: "lead-in",
    template: standWithCarton,
    params: { hold: initialHold, stageElbow: true },
  });
  const put = lead.play({
    ...AutoMovieMotionHumanHandling.putDownPlaying({
      type: "world",
      prop: propId,
      hand: "left",
      to: counterMark,
    }),
    anchor: "set-down",
  });
  const take = AutoMovieMotionHumanChain.subject(receiverId).play({
    name: "pickUp",
    anchor: "take",
    template: AutoMovieMotionHumanHandling.pickUp,
    params: { prop: propId, handle: receiverHandle, hand: "left", lift: 0.1 },
  });
  const result = take.play({
    name: "stand",
    anchor: "result",
    template: standWithCarton,
    params: { hold: resultHold },
  });
  return new AutoMovieMotionHumanPerformance({
    seed: subject,
    performers: passage === "receiver-unavailable" ? [giver] : [giver, receiver],
    props: [{ ...carton, subject: propId, held: { subject: giverId, side: "left", site: giverHandle } }],
    composition: {
      type: "sequence",
      parts: [
        (passage === "withdraw" ? lead : put).node,
        ...(passage === "transfer" ? [(widen ? result : take).node] : []),
      ],
    },
  });
}

/** Register one film clock for capture and the adjacent playback. */
export function exchangeFilm(
  prepare: () => AutoMovieMotionHumanPerformance,
  mount: (
    performance: AutoMovieMotionHumanPerformance,
  ) => ReturnType<IAutoMovieRenderFilm<IAutoMovieMotionHumanVerdicts.ISource>["create"]>,
): IAutoMovieRenderFilm<IAutoMovieMotionHumanVerdicts.ISource> {
  return { durationSeconds: duration, fps, create: () => mount(prepare()) };
}

/** Return the independent setup's refusal without preparing the exchange again. */
export function prepareIndependentSetup(
  body: IAutoMovieMotionHumanBody,
): ReturnType<typeof AutoMovieMotionHumanPerformance.prepare> {
  return AutoMovieMotionHumanPerformance.prepare({
    seed: "independent-setup",
    performers: [{
      subject: "extra",
      body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: AutoMovieMotionHumanChain.subject("extra").play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: -1 },
    }).node,
  });
}

interface IWitness {
  placed: number;
  released: number;
  closed: number;
  lifted: number;
  join: number;
  liftMetres: number;
}

/** Read the played occurrence and the left hand's custody of this carton. */
export function transferWitness(performance: AutoMovieMotionHumanPerformance): IWitness {
  if (!performance.performers.some(({ subject }) => subject === receiverId))
    missing("receiver participant");
  const setDown = performance.segments(giverId).find(({ id }) => id === "set-down");
  const pickup = performance.segments(receiverId).find(({ id }) => id === "take");
  if (setDown === undefined || pickup === undefined) missing("set-down or take occurrence");

  function played(of: string, event: string): number {
    const instant: ReturnType<typeof performance.time> =
      performance.time({ type: "reference", of, event });
    if (!instant.success)
      throw new Error(`Missing ${subject} witness: ${of}.${event}.`, { cause: instant.errors });
    return instant.value;
  }
  const placed: number = played(setDown.id, "placed");
  const released: number = played(setDown.id, "release");
  const closed: number = played(pickup.id, "gripClosed");
  const lifted: number = played(pickup.id, "lifted");
  if (!(placed < released && released < closed && closed < lifted && lifted <= pickup.end && pickup.end < duration))
    missing("played release, receiving grip and lift in order");

  const giverGrip = cartonGrip(setDown);
  const receiverGrip = cartonGrip(pickup);
  if (
    giverGrip === undefined || receiverGrip === undefined ||
    Math.abs(setDown.offset + giverGrip.end * setDown.motion.end - placed) > clockTolerance ||
    Math.abs(pickup.offset + receiverGrip.start * pickup.motion.end - closed) > clockTolerance ||
    !pickup.motion.holds.some(({ prop, side }) => prop === propId && side === "left")
  ) missing("played left-hand carton custody on both occurrences");

  const frame = performance.prop(propId);
  const resting = frame((released + closed) / 2).position;
  if (AutoMovieCoreVector3.distance(resting, counterMark) > 0.01)
    throw new Error("The carton missed the counter mark by more than 0.01 m.");
  return { placed, released, closed, lifted, join: pickup.end, liftMetres: frame(lifted).position.y - resting.y };
}

function cartonGrip(
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieMotionHumanPreparedContact | undefined {
  return segment.motion.contacts.find(({ kind, part, support }) =>
    kind === "grip" && part === "leftHand" && support.kind === "prop" &&
    support.subject === propId && support.carries !== false,
  );
}

function missing(witness: string): never {
  throw new Error(`Missing ${subject} witness: ${witness}.`);
}

/** Measure the lift and match the exercise cut to one review attempt. */
export function exchangeChecks(
  prepare: () => AutoMovieMotionHumanPerformance,
  inputs: readonly string[],
  reviewDirectory: string = "docs/acceptance/ordinary-prop-exchange/playback-001",
): IAutoMovieProductionCheck {
  return {
    id: subject,
    checks: [
      {
        kind: "measure",
        id: "receiver-lift",
        title: "The receiver lifts the carton after the giver sets it down",
        scope: "Film seconds [0, 8), giver and receiver left hands, carton at the counter mark",
        source,
        inputs,
        unit: "m",
        minimum: 0.09,
        measure: () => transferWitness(prepare()).liftMetres,
      },
      {
        kind: "review",
        id: "delivery-playback",
        title: "The independent viewer sees the set-down, pause and pickup",
        scope: "Complete delivery camera cut at 1×, frames [0, 240)",
        file: "media/automovie/ordinary-prop-exchange/videos/film.mp4",
        observation: `${reviewDirectory}/review.json`,
        subject,
        viewed: "playback",
        frames: { fromFrame: 0, endFrame: duration * fps },
      },
    ],
    required: { passage: ["receiver-lift"], delivery: ["receiver-lift", "delivery-playback"] },
  };
}
