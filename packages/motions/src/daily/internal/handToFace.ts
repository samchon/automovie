import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHandToFace,
  IAutoMovieMotionHumanHandToFaceArm,
  IAutoMovieMotionHumanHandToFaceHold,
  IAutoMovieMotionHumanHandToFaceRows,
  IAutoMovieMotionHumanHandToFaceTask,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchDrink,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionManner,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { HUMAN_TOUCH_FORM_FORMS } from "../../internal/touch-placement/HUMAN_TOUCH_FORM_FORMS";
import { composeMotionHumanAction } from "../../internal/phase-clock/composeMotionHumanAction";
import { humanArmPlannedTogether } from "../../internal/arm-pose-planning/humanArmPlannedTogether";
import { humanBaseUnder } from "../../internal/partner-contact/humanBaseUnder";
import { humanJointsAdd } from "../../internal/action-channels/humanJointsAdd";
import { humanJointsChannels } from "../../internal/action-channels/humanJointsChannels";
import { humanJointsPulse } from "../../internal/authored-joint-motion/humanJointsPulse";
import { humanTimingSeconds } from "../../internal/human-reaction/balance/humanTimingSeconds";
import { humanTimingTransport } from "../../internal/partner-contact/humanTimingTransport";
import { humanTouchFormCurled } from "../../internal/touch-placement/humanTouchFormCurled";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { motionClockPhrase } from "../../internal/staged-motion/partner-sequences/motionClockPhrase";
import { motionManner } from "../../compose/internal/motionManner";
import { motionMannerTime } from "../../internal/phase-clock/motionMannerTime";
import { prepareHumanArmAnglesAngles } from "../../internal/arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanArmObservationReachingGoal } from "../../internal/arm-observation/prepareHumanArmObservationReachingGoal";
import { prepareHumanHeadShare } from "../../internal/partner-contact/prepareHumanHeadShare";
import { prepareHumanTouchEffectorPoint } from "../../internal/touch-placement/prepareHumanTouchEffectorPoint";
import { prepareHumanTouchFormPeriod } from "../../internal/touch-placement/prepareHumanTouchFormPeriod";
import {
  prepareHumanVariationDrawUniforms,
} from "../../internal/seeded-variation/prepareHumanVariationDrawUniforms";
import { touchPrimitive } from "../../internal/touch-placement/touchPrimitive";
import { keepHumanHeldContact } from "../../internal/held-prop/keepHumanHeldContact";
import { planHumanHeldSupport } from "../../internal/held-prop/planHumanHeldSupport";
import { prepareHeldPropEffector } from "../../internal/held-prop/prepareHeldPropEffector";
import { readHumanHeldContactSides } from "../../internal/held-prop/readHumanHeldContactSides";
import { selectSteadiestHeldEffector } from "../../internal/held-prop/selectSteadiestHeldEffector";
import { prepareKeptHeldUse } from "../../internal/held-prop/prepareKeptHeldUse";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../internal/body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { handToFaceDrinkable } from "../../internal/face-gestures/handToFaceDrinkable";
import { handToFaceMirrored } from "../../internal/face-gestures/handToFaceMirrored";
import { handToFacePhone } from "../../internal/face-gestures/handToFacePhone";
import { handToFaceRows } from "./handToFaceRows";
import { handToFaceSheet } from "./handToFaceSheet";
import type { handToFaceVessel } from "./handToFaceVessel";
import { prepareHandToFaceArm } from "../../internal/touch-placement/prepareHandToFaceArm";
import { prepareHandToFaceHeldPhone } from "../../internal/collider-placement/prepareHandToFaceHeldPhone";
import { prepareHandToFaceRegion } from "./prepareHandToFaceRegion";
import { prepareHandToFaceVessel } from "./prepareHandToFaceVessel";

/*
 * A hand-to-face task of daily living while standing: drinking, sipping, eating
 * with a spoon, biting held food, a phone at the ear, reading a held sheet,
 * brushing the teeth, combing the hair, washing the face and wiping the mouth.
 *
 * Every task takes the drinking task's phases (Alt Murphy et al. 2006, 2011):
 * reach and forward transport to the face, the task at the face, back transport
 * and return. Each is a row of the touch generator
 * (`AutoMovieMotionHumanTouch`) on a region of the performer's own head: the
 * effector is the tip of the implied tool (a cup's rim, a spoon's bowl, a
 * brush's head, a phone's face) stated in the hand's axes as shares of the
 * hand's length, or a bare palm, so the task is performed with no prop and the
 * hand stands where the tool would put it. A grooming task repeats its stroke
 * at the face (rub kinds); eating brings the head forward to meet the spoon
 * (van der Kamp and Steenbergen 1999), drinking tips the head back only once
 * the vessel is at the lips, in the drinking phase that follows the transport
 * (Alt Murphy et al. 2011), and reading holds the sheet 36.2 cm from the eyes
 * (Bababekova et al. 2011, the mean for text) where the hanging arm's hand
 * meets that distance. While walking, the sheet follows the preferred
 * head-relative gaze and viewing distance measured for walking readers
 * (doi:10.1007/s00221-021-06267-6, Table 1). The head flexes by Lee et al.
 * 2015's measured 35 degrees and the eyes taking the rest of the line of sight
 * up to their range (`handToFaceSheet`). Tool lengths, the other head shares
 * and the sip's extension have no located measurement.
 *
 * Events: the phrase instants, with `atMouth` (or `atEar`, `atFace`, `atSheet`)
 * at `ready` and `taskEnd` at `strokeEnd`. The back transport may be cut into a
 * put-down or standing from `relax`.
 *
 * With `prop`, the task is performed with the prop the hand already holds (a
 * glass a `pickUp` took): the prop's own point, a vessel's `lip` or a phone's
 * `screen`, replaces the implied tool (`HumanHeld`), the fingers keep their
 * grip, and the hand holds the prop through the task and after it. A prop that
 * is not in the hand is refused. With the `grasp` the prop was taken up by for
 * its use, the hand holds it at the face as that grasp presents it there
 * (`HumanHeldUse`), so the task asks the wrist only what the grip was chosen
 * for; with `other` as well, the other hand takes the prop's other handle where
 * the first carries it, as a camera is held in both hands.
 */
export namespace handToFace {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "handToFace";

  /*
   * Cancel table.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "putDown", window: "fromRelax", blend: "smooth" },
        { target: "gesture", window: "fromRelax", blend: "smooth" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
        { target: "flinch", window: "anytime", blend: "reflex" },
      ],
    });

  /*
   * A hand-to-face task may be performed over a carrier: it claims the acting
   * arms, their hands and the head.
   */
  export const overlay: boolean = true;

  /*
   * The tasks' rows.
   */
  export const ROWS: Readonly<
    Record<
      IAutoMovieMotionHumanHandToFaceRows.Task,
      IAutoMovieMotionHumanHandToFaceRows.IRow
    >
  > = handToFaceRows.ROWS;

  /*
   * How finely the arm planner resolves the turn about the region's normal at
   * which it lays a held tool's flat face on its region (a phone's screen on
   * the ear), degrees. The face lies flat at every turn about the normal, so
   * the turn spans the whole circle and the planner's nearest-first search
   * keeps the admitted turn nearest the row's tangent
   * (`IAutoMovieMotionHumanTouch.ITouch.turn`); no located measurement bounds
   * how far a phone turns at the ear. The admissible turns have no closed form
   * (each turn's admission reads the whole elbow-swivel circle against the
   * joint ranges and the body), so they are sampled, as finely as the
   * admission tells two places apart: between neighbouring candidates no point
   * of the hand moves farther than the trajectory's tolerance
   * (`HUMAN_ARM_TRAJECTORY_TOLERANCE`). The hand lies within its length of
   * the turn's axis through the contact, so the step is that tolerance over
   * the hand's length, in radians: about 0.3 degrees on an average man.
   * Parameter body: The body.
   * Returns: The resolution, degrees.
   */
  export function turnResolution(
    body: IAutoMovieMotionHumanActionContext["body"],
  ): number {
    return (
      ((HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000 / body.measure.hand) * 180) /
      Math.PI
    );
  }

  /*
   * Plan a hand-to-face task.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the count is not a positive whole number, the
   * time at the face is negative, `prop` names a prop the hand does not hold
   * or a point the prop lacks, a vessel drunk from is held by a grip not
   * taken for drinking (`pickUp` without a `use` at the mouth), `grasp` comes
   * without a held prop, its point or a region of the face, or `other` comes
   * without `grasp` or names a handle the prop lacks.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandToFace.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanHandToFace.IParams = context.params;
    const task: IAutoMovieMotionHumanHandToFaceTask = admitTask(p.kind);
    const row: IAutoMovieMotionHumanHandToFaceRows.IRow =
      task.type === "named" ? ROWS[task.name] : task.row;
    const isPhone: boolean = task.type === "named" && task.name === "phone";
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const count: number = p.count ?? row.count;
    const duration: IAutoMovieMotionHumanHandToFaceHold = admitHold(
      p.hold === undefined ? row.hold : p.hold,
    );
    let hold: number;
    if (duration.type === "range") {
      const lower: number = AutoMovieMotionHumanRefusal.Bound.least(
        "seconds.between[0]",
        duration.between.minimumDuration,
        0,
        "s",
      );
      const upper: number = AutoMovieMotionHumanRefusal.Bound.least(
        "seconds.between[1]",
        duration.between.maximumDuration,
        lower,
        "s",
      );
      hold =
        lower +
        (upper - lower) *
          prepareHumanVariationDrawUniforms(1)(context.series("seconds"))[0]!;
    } else
      hold = AutoMovieMotionHumanRefusal.Bound.least(
        "hold",
        duration.duration,
        0,
        "s",
      );
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      p.manner,
    );
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const bones: IAutoMovieResolvedBones = preparePoseBones(body)(
      context.entry.pose,
    );
    const first: AutoMovieHumanSide = p.hand ?? "right";

    // The acting hand's effector: the row's implied tool, or the point of
    // the prop that hand holds.
    // The held prop's effector is read within this plan once its hand's
    // distance to its place is measured, after the arm's geometry below is
    // laid (`grasped`).
    const phone: IAutoMovieMotionHumanTouchEffector.IEffector | undefined =
      isPhone && p.prop === undefined && body.profile.earRayOrigin !== undefined
        ? handToFacePhone(body, first, row.effector)
        : undefined;
    // A held phone's screen is a flat face brought to the ear: it rests on
    // the head there (`prepareHandToFaceRegion`), as its displayed check asks.
    const screen: boolean =
      isPhone && p.prop !== undefined && (p.point ?? "screen") === "screen";
    const region: ReturnType<typeof prepareHandToFaceRegion> =
      prepareHandToFaceRegion(context, row, bones, screen ? first : undefined);
    const firstName: AutoMovieHumanoidRegion | null =
      row.region === null ? null : handToFaceMirrored(row.region, first);
    // Reuse each region reader for the transport, arm fit and stroke.
    const firstPlace: ReturnType<typeof region> = region(first, firstName);
    const hands: {
      side: AutoMovieHumanSide;
      name: AutoMovieHumanoidRegion | null;
      place: ReturnType<typeof region>;
    }[] = [{ side: first, name: firstName, place: firstPlace }];
    // A second hand on the held prop takes the place of the row's other.
    if (row.other !== undefined && p.other === undefined) {
      const side: AutoMovieHumanSide = first === "right" ? "left" : "right";
      hands.push({ side, name: row.other, place: region(side, row.other) });
    }

    // The head turns as the hand arrives, or, drinking from a vessel, once
    // the vessel is at the lips: the head tips back with the vessel in the
    // drinking phase, after the transport (Alt Murphy et al. 2006, 2011).
    // A held sheet's reader flexes the head by the measured reading flexion,
    // more where the line of sight to the sheet passes the eye's range.
    const head: number =
      row.region === null
        ? handToFaceSheet.prepareHead(context, first)(entry)
        : row.head;
    const turn: IAutoMovieMotionHumanJoints.Angles = prepareHumanHeadShare(0)(
      head * modifiers.extent,
    );
    const rises: readonly [string, string] =
      row.upright === true ? ["ready", "strokeEnd"] : ["start", "ready"];

    // The head's place at the face, for the elbow's hint and the arm's
    // search: the entry with the head turned as it is on the hand's arrival,
    // the turn added to the entry's own head and neck as the pulse adds it.
    // A drinker's head turns after the vessel arrives, so the vessel must
    // also be held there (`turned`).
    const turned: IAutoMovieMotionHumanPosture = humanJointsAdd({
      channels: humanJointsChannels(turn),
      start: 0,
      end: 0,
      delta: (): IAutoMovieMotionHumanJoints.Angles => turn,
    }).write(entry, 0);
    const atFace: IAutoMovieMotionHumanPosture =
      row.upright === true ? entry : turned;

    // A tool held as the grasp it was taken up by keeps that grasp's turn.
    const kept: IAutoMovieMotionHumanGrasp.IKey | null = prepareKeptHeldUse(
      context,
      first,
      {
        ...p,
        ...(row.point === undefined ? {} : { point: p.point ?? row.point }),
      },
      firstName,
    );

    // A kept vessel presents the named rim point captured at pickup. Other
    // vessels may present any rim side admitted with the drinking lean
    // and the facing (`handToFaceVessel`); any other prop the side held most
    // upright (`HumanHeld.steadiest`).
    function grasped(subject: string): IGrasped {
      if (firstName === null)
        return {
          effector: prepareHeldPropEffector(context, row, first, subject, p.point)(),
        };
      // A vessel is drunk from with the grip it was taken for drinking: the
      // drinking task grasps the glass in its reach phase and transports it
      // to the mouth in that grasp (Alt Murphy et al. 2006). A grip chosen
      // for its reach alone (`pickUp` without a `use` at this region) is set
      // by where the vessel stood, not by the drink, so the drink is refused
      // with the way to take it, never searched for an arm it may not leave.
      // A prop the hand does not hold is refused by its owner (`HumanHeld`).
      if (
        row.upright === true &&
        context.entry.holds[first] === subject &&
        !handToFaceDrinkable(context.entry.uses[first], firstName)
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "facing",
          value: first,
          reason: `the ${first} hand holds ${subject} by a grip chosen for its reach alone, not for drinking from it at the ${row.region}, so no arm brings it to the lips as a person drinks`,
          fix: `take ${subject} by a grip for its use: \`pickUp\` with \`use\` bringing its ${row.point ?? "lip"} to the mouth`,
        });
      if (row.upright !== true)
        return {
          effector: selectSteadiestHeldEffector(
            context,
            row,
            first,
            subject,
            p.point,
            atFace,
            firstPlace(atFace, 0),
            false,
          ),
        };
      const vessel: handToFaceVessel.IVessel = prepareHandToFaceVessel(
        body,
        first,
        kept === null
          ? readHumanHeldContactSides(context, row, first, subject, p.point)
          : [prepareHeldPropEffector(context, row, first, subject, p.point, true)()],
      )(
        atFace,
        firstPlace(atFace, 0),
        AutoMovieMotionHumanBend.prepareHang(body, first)(atFace),
        { posture: turned, place: firstPlace(turned, 0) },
      );
      return { effector: vessel.effector, drink: vessel.drink };
    }

    // Each hand's tool, and the transport's length: the farther hand's
    // distance to its place.
    const tooled: ITooled[] = hands.map(
      (hand: (typeof hands)[number]): ITooled => {
        const at: IAutoMovieVector3 = hand.place(entry, 0).point;
        const grasp: IGrasped =
          p.prop === undefined || hand.side !== first
            ? { effector: humanTouchFormCurled(phone ?? row.effector, row.kind) }
            : grasped(p.prop);
        const from: IAutoMovieVector3 = prepareHumanTouchEffectorPoint(
          body,
          hand.side,
          grasp.effector,
        )(bones);
        return {
          ...hand,
          ...grasp,
          distance: AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(at, from),
          ),
        };
      },
    );
    const far: number = Math.max(
      0,
      ...tooled.map(({ distance }: ITooled): number => distance),
    );
    // How each hand lies at the face, its elbow's hint and its reference.
    const laid: ILaid[] = tooled.map(
      (hand: ITooled): ILaid => ({
        ...hand,
        rest: prepareHumanArmAnglesAngles(hand.side)(context.entry.pose),
        arm: prepareHandToFaceArm({
          body,
          atFace,
          turned,
          side: hand.side,
          effector: hand.effector,
          place: hand.place,
          tangent: row.tangent,
          upright: row.upright === true,
          own: hand.side === first && hand.drink === undefined ? kept : null,
          // The held vessel's search sets it.
          ...(hand.side === first && hand.drink !== undefined
            ? { drink: hand.drink }
            : {}),
        }),
      }),
    );

    // The transport lasts at least as long as each arm needs to keep within
    // the audit's travel bound on the way to its place at the face
    // (`humanArmObservationReachingGoal`): the default time reads
    // the hand's straight distance alone, and an arm whose fingertips sweep
    // an arc half again as long was asked to pass the bound whatever path
    // it took.
    const reach: number = Math.max(
      0,
      ...laid.map(
        ({ side, rest, arm }: ILaid): number =>
          prepareHumanArmObservationReachingGoal(body, side)(atFace, rest, {
            ...arm.goal,
            reference: arm.reference,
          }),
      ),
    );
    const transport: number = Math.max(humanTimingTransport(far), reach);
    const repetition: number = prepareHumanTouchFormPeriod(
      body,
      row.kind,
    )(humanTimingSeconds(HUMAN_TOUCH_FORM_FORMS[row.kind].period));
    const support: boolean =
      kept !== null && p.prop !== undefined && p.other !== undefined;
    // Present the held tool before the support starts. The extra hold
    // interval lets the support withdraw before the holding arm returns.
    const timed: IAutoMovieMotionClock = motionMannerTime(
      motionClockPhrase({
        prepare: transport,
        ...(support ? { delay: transport } : {}),
        attack: count * repetition,
        hold: hold + (support ? transport : 0),
        retract: transport,
      }),
      modifiers,
    );
    const clock: IAutoMovieMotionClock = motionClock(timed.end, [
      ...timed.instants,
      { name: row.at, time: timed.time("ready") },
      { name: "taskEnd", time: timed.time("strokeEnd") },
    ]);

    const primitives: IAutoMovieMotionHumanPrimitive[] = [];
    if (head !== 0)
      primitives.push(humanJointsPulse(clock, rises, ["relax", "end"], turn));
    // Direct touches can share a trajectory. A tool's secondary grip is
    // prepared separately against the already posed holding arm.
    const together: IAutoMovieMotionHumanArmPlanned.ITogether | undefined =
      humanArmPlannedTogether(context.handover, true, context.tempo);
    for (const { side, name, place, effector, drink, rest, arm } of laid) {
      const own: IAutoMovieMotionHumanGrasp.IKey | null =
        side === first ? kept : null;
      const { lay, bend, lean, facing } = arm;
      const stroke: IAutoMovieMotionHumanTouch.ITouch = {
        body,
        clock,
        side,
        rest,
        effector,
        region: place,
        kind: row.kind,
        count,
        tangent: row.tangent,
        extent: modifiers.extent,
        bend,
        reference: arm.reference,
        lay,
        ...(screen && side === first
          ? {
              turn: {
                axis: {
                  from: 0,
                  to: 180,
                  resolution: turnResolution(body),
                  unit: "deg",
                  symmetric: true,
                  periodic: true,
                },
              },
            }
          : {}),
        ...(facing === undefined ? {} : { facing }),
        ...(lean === undefined ? {} : { lean }),
        ...(own === null || drink !== undefined
          ? {}
          : { held: own.wrist.rotation }),
        entry,
        ...(together === undefined ? {} : { together }),
        ...(p.prop !== undefined && side === first
          ? { fingers: "keep" as const }
          : {}),
        ...(name === null || (p.prop !== undefined && side === first)
          ? {}
          : {
              contact: {
                kind: "person",
                subject: context.subject,
                region: name,
              },
            }),
      };
      primitives.push(...touchPrimitive(stroke));
    }
    const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
      context,
      clock.end,
    );
    if (support && p.prop !== undefined && p.other !== undefined) {
      // Preparation publishes the lead group's trajectory. The final composer
      // reuses that trajectory and adds the independently admitted support.
      const lead: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
        base,
        clock,
        primitives,
      });
      const strokeStart: number = clock.time("strokeStart");
      const ready: number = clock.time("ready");
      const relax: number = clock.time("relax");
      const prepare: number = strokeStart - ready;
      primitives.push(
        ...planHumanHeldSupport({
          context,
          clock,
          side: first,
          prop: p.prop,
          handle: p.other,
          lead,
          span: {
            start: ready,
            ready: strokeStart,
            relax: relax - prepare,
            end: relax,
          },
        }),
      );
    }
    const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
      base,
      clock,
      primitives,
      contact: row.at,
    });
    const verify: IAutoMovieMotionHumanActionPlan["verifyDisplayed"] =
      screen && p.prop !== undefined && body.profile.earRayOrigin !== undefined
        ? prepareHandToFaceHeldPhone(context, first, p.prop, clock)
        : undefined;
    function prepareVerification(source: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanActionPlan {
      if (verify === undefined) return source;
      const { prepare, ...prepared } = source;
      return {
        ...prepared,
        verifyDisplayed: (bones, interval): void => {
          source.verifyDisplayed?.(bones, interval);
          verify(bones, interval);
        },
        ...(prepare === undefined
          ? {}
          : { prepare: () => prepareVerification(prepare()) }),
      };
    }
    const plan: IAutoMovieMotionHumanActionPlan = prepareVerification(composed);

    // With a prop, the hand grips it through the whole task and keeps it after.
    return p.prop === undefined
      ? plan
      : keepHumanHeldContact(context, plan, first, p.prop);
  }
}

/*
 * A hand's tool: the effector its place is aimed with and, for a held vessel,
 * the drink its rim side was admitted with.
 */
interface IGrasped {
  effector: IAutoMovieMotionHumanTouchEffector.IEffector;
  drink?: IAutoMovieMotionHumanTouchDrink.IDrink;
}

/*
 * A hand with its tool and the distance of the tool to its place.
 */
interface ITooled extends IGrasped {
  side: AutoMovieHumanSide;
  name: AutoMovieHumanoidRegion | null;
  place: ReturnType<ReturnType<typeof prepareHandToFaceRegion>>;
  distance: number;
}

/*
 * A hand with its tool and the arm that lays it at the face.
 */
interface ILaid extends ITooled {
  rest: IAutoMovieMotionHumanArmAngles.IAngles;
  arm: IAutoMovieMotionHumanHandToFaceArm.IArm;
}

/*
 * Tag the legacy shorthands. A bare name and an untagged row carry no tag.
 */
function admitTask(
  input: IAutoMovieMotionHumanHandToFace.TaskInput,
): IAutoMovieMotionHumanHandToFaceTask {
  if (typeof input === "string") return { type: "named", name: input };
  if (input.type === undefined) return { type: "row", row: input };
  return input;
}

/*
 * Tag the legacy shorthands. A bare number is a fixed hold and an untagged
 * range draws one.
 */
function admitHold(
  input: IAutoMovieMotionHumanHandToFace.HoldInput,
): IAutoMovieMotionHumanHandToFaceHold {
  if (typeof input === "number") return { type: "seconds", duration: input };
  if (input.type === undefined)
    return { type: "range", between: input.between };
  return input;
}
