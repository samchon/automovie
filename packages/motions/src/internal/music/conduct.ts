import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanConduct,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionPropHold,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { composeMotionHumanAction } from "../phase-clock/composeMotionHumanAction";
import { humanBaseUnder } from "../partner-contact/humanBaseUnder";
import { humanHeldGrip } from "../held-prop/humanHeldGrip";
import { humanHeldHold } from "../held-prop/humanHeldHold";
import { motionClockPhrase } from "../staged-motion/partner-sequences/motionClockPhrase";
import { motionHumanHeld } from "../compose/motionHumanHeld";
import { prepareHumanHeldPoint } from "../held-prop/prepareHumanHeldPoint";
import { trajectoryArmAtPace } from "../arm-trajectory/trajectoryArmAtPace";
import { prepareDanceBeats } from "../dance-choreography/prepareDanceBeats";
import { requireHeldStrokeReach } from "../held-stroke/requireHeldStrokeReach";
import { conductFigure } from "./conductFigure";
import { conductTip } from "./conductTip";
import { FIGURES as CONDUCT_FIGURE_FIGURES } from "./conduct-figure/FIGURES";
import { BPM as CONDUCT_DATA_BPM } from "./conduct-data/BPM";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { REBOUND as CONDUCT_DATA_REBOUND } from "./conduct-data/REBOUND";
import { HALF as CONDUCT_FIGURE_HALF } from "./conduct-figure/HALF";
import { PREP as CONDUCT_DATA_PREP } from "./conduct-data/PREP";

/**
 * Beat time with a held baton. Register as `conduct`.
 *
 * The baton rides the hand rigidly, so its `tip` lies at a fixed lever from the
 * wrist (as `write` aims a held tool) and the arm aims the wrist that puts the
 * tip on its path, keeping the baton's entry attitude. The path runs in the
 * performer's frontal plane a forearm ahead of the chest: from ictus to ictus
 * of the meter's figure (`FIGURES`) in a straight line lifted by a rebound arc,
 * `REBOUND` of the figure's half height times `sin(pi u)` over each beat's
 * share `u`, so the tip leaves each ictus upward and falls into the next from
 * above: every ictus is its beat's lowest point. The ictuses fall on the shared
 * beat clock (`prepareDanceBeats`): at `bpm`, or on a cue track's beats when
 * locked. The hand comes in over the lead before the first beat and returns
 * over one beat after the last. A beat is a delivered stroke, so the arm is
 * traced at its goal's own peak speed (`trajectoryArmAtPace`), not a reach's pace.
 * Events: `strokeStart` at the first ictus and `strokeEnd` at the last.
 */
export const conduct: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanConduct.IParams> =
  {
    name: "conduct",
    interrupts: {
      any: [
        {
          window: { start: "strokeEnd", end: 1 },
          kind: "inertialize",
          entry: 0,
        },
      ],
    },
    plan,
  };

/**
 * Read the beats and the lever, then aim the baton hand along the figure.
 */
function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConduct.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanConduct.IParams = context.params;
  const figure: readonly (readonly [number, number])[] =
    CONDUCT_FIGURE_FIGURES[p.meter];
  const bars: number = p.bars ?? 2;
  const beats: IAutoMovieMotionHumanDanceBeats = prepareDanceBeats(
    context,
    p.bpm ?? CONDUCT_DATA_BPM,
    bars * figure.length,
    p.lock,
  );
  const side: AutoMovieHumanSide =
    p.hand ?? (context.entry.holds.left === p.baton ? "left" : "right");
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    side,
    p.baton,
  );
  const frame: IAutoMovieRigidTransform = context
    .prop(p.baton)
    .frame(context.entry.time);
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      frame.rotation,
      AutoMovieEngineQuaternion.inverse(held.frame.rotation),
    ),
  );
  const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    humanHandPrepareOffset(context.body, side, "grip")().point,
    prepareHumanHeldPoint(held)("tip").point,
  );
  const lever: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    contact,
  );

  // The figure's centre a forearm ahead of the chest, on the baton's side.
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const figured: ReturnType<typeof conductFigure> = conductFigure(
    posture,
    context.body.measure,
    side,
    p.meter,
    beats.count,
  );
  const ictus: IAutoMovieVector3[] = figured.ictus;
  const top: IAutoMovieVector3 = figured.top;
  requireHeldStrokeReach(context, side, [...ictus, top], lever);
  const first: number = beats.at(1);
  const last: number = beats.at(beats.count);
  const clock: IAutoMovieMotionClock = motionClockPhrase({
    prepare: first,
    attack: last - first,
    retract: beats.period,
  });
  const tip: (t: number) => IAutoMovieVector3 = conductTip(
    ictus,
    top,
    beats,
    CONDUCT_DATA_REBOUND * CONDUCT_FIGURE_HALF,
    p.lock?.mode === "exact",
  );
  const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
    context.body,
    side,
  )(posture);
  const kept: IAutoMovieMotionPropHold = humanHeldHold(context, held);
  const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    clock.end,
  );
  const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: {
      ...base,
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const at: IAutoMovieMotionHumanPosture = base.posture(t);
        return { ...at, joints: { ...at.joints, ...kept.fingers } };
      },
    },
    clock,
    primitives: [],
    contact: "strokeStart",
  });
  // The baton hand's goal at each second: the wrist that puts the tip on
  // the figure. A beat is a delivered stroke, so the arm is traced at the
  // goal's own peak speed (`trajectoryArmAtPace`), not a reach's pace.
  const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
  function prepareGoal(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const at: IAutoMovieMotionHumanPosture = read(t, projection, evaluation);
      const goal: IAutoMovieHumanLimbGoal = {
        point: AutoMovieEngineVector3.subtract(tip(t), lever),
        rotation,
        contact,
        bend,
      };
      return { ...at, limbs: { ...at.limbs, [limb]: goal } };
    };
  }
  function addGoal(
    source: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    const { prepare, preparePosture, ...plain } = source;
    return {
      ...plain,
      posture: prepareGoal(source.posture),
      ...(preparePosture === undefined
        ? {}
        : {
            preparePosture: (channels) =>
              prepareGoal(preparePosture.call(source, channels)),
          }),
      ...(prepare === undefined
        ? {}
        : { prepare: () => addGoal(prepare.call(source)) }),
    };
  }
  const goals: IAutoMovieMotionHumanActionPlan = addGoal(composed);
  const traced: IAutoMovieMotionHumanActionPlan = trajectoryArmAtPace(
    context,
    goals,
    side,
    {
      start: 0,
      ready: first * CONDUCT_DATA_PREP,
      relax: last,
      end: clock.end,
    },
  );
  function placeHold(
    source: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    const { prepare, ...plain } = source;
    return {
      ...plain,
      hands: [side],
      contacts: [...source.contacts, humanHeldGrip(held)],
      holds: [...(source.holds ?? []), { ...kept, start: 1 }],
      ...(prepare === undefined
        ? {}
        : { prepare: () => placeHold(prepare.call(source)) }),
    };
  }
  return placeHold(traced);
}
