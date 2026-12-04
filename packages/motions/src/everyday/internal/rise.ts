import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanSeated,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../internal/arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { HUMAN_BALANCE_TOLERANCE } from "../../internal/balance-authoring/HUMAN_BALANCE_TOLERANCE";
import { motionManner } from "../../compose/internal/motionManner";
import { prepareHumanPostureCorrection } from "../../internal/walking-terrain/posture-correction/prepareHumanPostureCorrection";
import { prepareStandFeet } from "../../internal/foot-support/prepareStandFeet";
import { prepareStandRoot } from "../../internal/locomotion/prepareStandRoot";
import { prepareStandingLegs } from "../../internal/foot-support/prepareStandingLegs";
import { planHumanAction } from "../../internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { humanMountOffPlan } from "../../internal/rider-placement/mount-transfers/HumanMountOff";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { prepareHipJoints } from "../../internal/rider-placement/equestrian/prepareHipJoints";
import { prepareHumanFramePoint } from "../../internal/reference-frames/prepareHumanFramePoint";
import { prepareBearingTrunkBalance } from "./prepareBearingTrunkBalance";
import { prepareGroundedBalance } from "./prepareGroundedBalance";
import { prepareRiseFeet } from "../../internal/floor-support/recovery/prepareRiseFeet";
import { prepareSeatedRoot } from "./prepareSeatedRoot";
import { riseBody } from "./riseBody";
import { riseSeatOff } from "../../internal/floor-support/recovery/riseSeatOff";
import { seated } from "./seated";
import { seatedTrajectory } from "./seatedTrajectory";

/*
 * Standing up from a seat, in the four phases of sit-to-stand (Schenkman,
 * Berger, Riley, Mann and Hodge 1990, Phys Ther 70:638): flexion momentum,
 * where the trunk flexes forward while the seat still bears the weight;
 * momentum transfer at seat-off, where the hips leave the seat and the body
 * moves forward over the feet; extension of the hips and knees; and
 * stabilisation.
 *
 * The goal is the seat socket's path from where it rests to where it stands
 * over the planted feet; the root follows from it and the trunk's pitch, and
 * the legs are solved onto the unmoved feet. The trunk flexes on a minimum-jerk
 * profile over the first half of the rise to a peak of at least `35 + 50 (1 -
 * r)` degrees, so it is still flexing fast when the seat is left (peak trunk
 * flexion closely follows seat-off, Schenkman et al.). Seat-off occurs at 36
 * percent of the rise (McDonald, Villarejo Mayor and Lennon 2025, Front Bioeng
 * Biotechnol 13:1605524). The seat still constrains the pelvis before release.
 * A requested hip correction starts when the feet take the load. A lumbar
 * correction uses the actual seat, hand and sole contacts of its phase. From
 * seat-off the socket travels forward and up to standing at 85 %, the trunk
 * returns upright by the end, and the hands leave the thighs, or the armrests
 * they pushed on, over the next 30 %. The time is `2 (1 + 0.6 (1 - r))` seconds
 * for a seat at `r` of the popliteal height, the seat height being where the
 * socket rests (provisional, as the sit's).
 *
 * Before it, a body sitting deep edges forward on the seat until its hip joints
 * stand at most one thigh length behind the ankles, so the knees come near over
 * the feet, as people do before rising from a deep seat (a provisional rule,
 * kept 0.6 thigh lengths inside the front edge when the entered sit names its
 * seat); the edging takes `0.4 + 1.5 d` seconds for `d` metres (provisional).
 *
 * Then each foot standing ahead of its knee is drawn back, one at a time over
 * `DRAW` seconds with a `LIFT` clearance, until the ankle stands behind the
 * knee with the shank 12 degrees forward of vertical, inside the 10 to 15
 * degrees of a prepared sit-to-stand (moving the feet behind the knees reduces
 * the trunk lean the rise needs; Shepherd and Koh 1996, Scand J Rehabil Med
 * 28:79, values provisional). A pelvis that stands more than 1 cm aside of the
 * feet's middle, as after a shift along the seat, has both feet set across by
 * that distance in the same draws, the foot on that side first: the body rises
 * between its feet, not over the edge of their base.
 *
 * The rise reads only the seated posture it is entered from, so it follows a
 * sit, a shift or any posture with the socket on a seat. Events `seatOff` and
 * `standing`; the seat window ends at seat-off.
 *
 * A seat above 1.2 of the popliteal height with a foot off the floor, as a bar
 * stool or a saddle is sat on, is got off instead (HumanMountOff), ahead
 * of the seat or to the side `to` names, with the same events.
 */
export namespace rise {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "rise";

  /*
   * Once the seat releases, the feet bear the pelvis until standing (Schenkman
   * et al., 1990, Phys Ther 70:638).
   */
  export const balance: IAutoMovieMotionHumanBalance = {
    by: "hips",
    from: { event: "seatOff" },
    to: { event: "standing" },
  };

  /*
   * Cancel table: a rise cut before seat-off returns to sitting; after standing
   * it may become anything a stand can.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    sit: [
      {
        window: { start: 0, end: "seatOff" },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    stand: [
      { window: { start: "standing", end: 1 }, kind: "inertialize", entry: 0 },
    ],
    walk: [
      {
        window: { start: "standing", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
  };

  /* Prepare the rise with its planned clock, seat-off events and cuts. */
  export function template(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRise.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const planned: IAutoMovieMotionHumanActionPlan = plan(context);
    const motion = planHumanAction(planned, context);
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "rise", length: motion.end, fixed: true, event: false }],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: { ...phases, events: () => [] },
      base: prepareHumanPlan(motion),
      parts: [],
      interrupts,
      balance,
      ...(planned.contact === undefined ? {} : { decisive: planned.contact }),
      ...(planned.yields === undefined ? {} : { yields: planned.yields }),
    });
  }

  /*
   * Seconds a foot takes to be drawn back (provisional).
   */
  export const DRAW: number = 0.5;

  /*
   * How high a drawn foot lifts, metres (provisional).
   */
  export const LIFT: number = 0.03;

  /*
   * Shank angles forward of vertical the feet are drawn back to, tried in
   * order, degrees: from 12 (provisional, Shepherd and Koh 1996) by 2 up to the
   * dorsiflexion of a foot that bears no weight
   * (`AutoMovieEngineAnkleDorsiflexion.unloaded`), as the seated foot being drawn does not.
   */
  export const SHANK: readonly number[] = Array.from(
    {
      length:
        Math.floor((AutoMovieEngineAnkleDorsiflexion.unloaded - 12) / 2) + 1,
    },
    (_: unknown, i: number): number => 12 + 2 * i,
  );

  /*
   * Plan a rise.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the requested balancing part cannot move on the
   * selected support.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRise.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const body: IAutoMovieMotionHumanBody = context.body;
    const socketOf: ReturnType<typeof seated.prepareSocket> =
      seated.prepareSocket(body);
    const start: IAutoMovieVector3 = socketOf(context.entry.posture);
    const under: number = HumanSupportFrame.floor(body, context.entry);
    const r: number = (start.y - under) / seated.popliteal(body);

    // A seat above the band with a foot off the floor is got off, not risen from over the feet.
    if (seated.preparePerched(body)(context.entry, start, under)) {
      HumanPhysics.fixed(
        context.params,
        "perch dismounts require the seat and feet together to support the transfer",
        rise,
      );
      return humanMountOffPlan(context, start, r);
    }
    const rising: number =
      seatedTrajectory.descent(r) *
      motionManner(context, context.params.manner).tempo;
    const yaw: number = context.entry.posture.yaw;
    const legged: ReturnType<ReturnType<typeof prepareStandingLegs>> =
      prepareStandingLegs(body)(yaw);
    const rests: IAutoMovieMotionHumanSeated.ISeat["armrests"] =
      context.entry.base.kind === "seated"
        ? context.entry.base.seat?.armrests
        : undefined;
    const pitch0: number = context.entry.posture.pitch;
    const entryHeading: Pick<IAutoMovieMotionHumanPosture, PlanEntryHeading> = {
      yaw,
      pitch: pitch0,
      roll: 0,
    };
    const entryRoot: ReturnType<typeof prepareSeatedRoot> = prepareSeatedRoot(
      body,
      entryHeading,
    );
    const feet: Record<AutoMovieHumanSide, IAutoMovieVector3> =
      prepareStandFeet(body)(context.entry, yaw).flat;
    const relaxed: IAutoMovieMotionHumanPosture["joints"] = {
      ...body.relaxed,
      ...body.upright.joints,
    };
    const turned: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw });
    const hipsAt: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
    const { share }: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
    > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const rootOf: ReturnType<typeof prepareStandRoot> = prepareStandRoot(body);

    // Shallow sitting first: the pelvis edges forward on the seat until the
    // hip joints stand at most one thigh length behind the ankles, staying
    // 0.6 thigh lengths inside the front edge when the entered sit names its
    // seat.
    const forwardDir: IAutoMovieVector3 = turned({ x: 0, y: 0, z: 1 });
    function along(p: IAutoMovieVector3): number {
      return p.x * forwardDir.x + p.z * forwardDir.z;
    }

    // The hip joints' middle along the heading, under the entry's pitch.
    const entryTurn: ReturnType<typeof humanPostureHeading> =
      humanPostureHeading(entryHeading);
    function hipJointAt(socket: IAutoMovieVector3): number {
      const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipsAt(
        entryRoot(socket),
        entryTurn,
      );
      return (along(hips.left) + along(hips.right)) / 2;
    }
    const ankles: number = (along(feet.left) + along(feet.right)) / 2;
    let scoot: number = Math.max(
      0,
      ankles - hipJointAt(start) - body.measure.thigh,
    );
    const from: IAutoMovieMotionHumanEntryState["from"] = context.entry.from;
    const sat: IAutoMovieMotionHumanSeated.ISeat | undefined =
      from !== undefined && from.family === "sit"
        ? (from.params as IPlanSat).seat
        : undefined;
    if (sat !== undefined)
      scoot = Math.min(
        scoot,
        Math.max(0, along(sat.at) - 0.6 * body.measure.thigh - along(start)),
      );
    const edging: number = scoot > EDGE ? 0.4 + 1.5 * scoot : 0;
    const begin: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      start,
      AutoMovieEngineVector3.scale(forwardDir, scoot),
    );
    const edged:
      | ReturnType<typeof AutoMovieEngineVector3.prepareLerp>
      | undefined =
      edging > 0 ? AutoMovieEngineVector3.prepareLerp(start, begin) : undefined;

    // Then the feet are drawn back, one at a time, until each ankle stands
    // behind its knee with the shank at an angle forward of vertical, and
    // across, until their middle stands under the pelvis again.
    const leftDir: IAutoMovieVector3 = turned({ x: 1, y: 0, z: 0 });
    function across(p: IAutoMovieVector3): number {
      return p.x * leftDir.x + p.z * leftDir.z;
    }
    const aside: number =
      across(begin) - (across(feet.left) + across(feet.right)) / 2;
    const hipBegin: number = hipJointAt(begin);
    function drawAt(
      angle: number,
    ): Record<AutoMovieHumanSide, IAutoMovieVector3> {
      const behind: number =
        hipBegin +
        body.measure.thigh -
        body.measure.shank * Math.sin((angle * Math.PI) / 180);
      // One foot drawn back and across.
      function drawnFoot(foot: IAutoMovieVector3): IAutoMovieVector3 {
        let out: IAutoMovieVector3 = foot;
        const back: number = along(foot) - behind;
        if (back > NUDGE)
          out = AutoMovieEngineVector3.subtract(
            out,
            AutoMovieEngineVector3.scale(forwardDir, back),
          );
        if (Math.abs(aside) > NUDGE)
          out = AutoMovieEngineVector3.add(
            out,
            AutoMovieEngineVector3.scale(leftDir, aside),
          );
        return out;
      }
      return { left: drawnFoot(feet.left), right: drawnFoot(feet.right) };
    }

    // The seat height sets peak flexion. Release fixes the start of foot-supported hip balance.
    const flex: number = 0.5 * rising;
    function pitchAt(t: number, peak: number): number {
      return pitch0 + (peak - pitch0) * share(t / flex);
    }
    const drawn: ReturnType<typeof drawAt> = drawAt(SHANK[0]!);
    const peak: number = seatedTrajectory.flexion(r);
    const off: number = riseSeatOff(rising);

    let clock: number = edging;
    let leftSwing: [number, number] | undefined;
    let rightSwing: [number, number] | undefined;
    // The foot on the side the feet move to leads, so they never cross.
    for (const side of aside < 0
      ? (["right", "left"] as const)
      : (["left", "right"] as const)) {
      if (side === "left" ? drawn.left === feet.left : drawn.right === feet.right)
        continue;
      const swing: [number, number] = [clock, clock + DRAW];
      if (side === "left") leftSwing = swing;
      else rightSwing = swing;
      clock += DRAW;
    }
    const swings: Partial<Record<AutoMovieHumanSide, [number, number]>> = {
      ...(leftSwing === undefined ? {} : { left: leftSwing }),
      ...(rightSwing === undefined ? {} : { right: rightSwing }),
    };
    const prepared: number = clock;
    const legsAt: ReturnType<typeof prepareRiseFeet> = prepareRiseFeet({
      feet,
      drawn,
      swings,
      draw: DRAW,
      lift: LIFT,
      legged,
    });

    // The standing posture the rise ends in: the stand law's pelvis over the drawn feet.
    const standing: IAutoMovieVector3 = rootOf(drawn, yaw);
    const goal: IAutoMovieVector3 = socketOf({
      root: standing,
      yaw,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    });
    const away: number = off;
    const seatOff: number = prepared + away;
    const duration: number = prepared + rising;
    function ratio(t: number): number {
      return t / duration;
    }

    // The hands' goals at each second, on the thighs or the armrests and
    // leaving them, are fitted along the rise's trajectory, each second
    // continuing the swivel the trajectory chose before it.
    const releasing: number = 0.3 * rising;
    const released: number = prepared + away + releasing;
    const { posture: rose, settles }: riseBody.IBody = riseBody({
      context,
      body,
      yaw,
      pitch0,
      relaxed,
      legged,
      legsAt,
      rests,
      entryRoot,
      edged,
      edging,
      begin,
      goal,
      drawn,
      swings,
      prepared,
      away,
      rising,
      flex,
      pitchAt,
      peak,
      duration,
      seatOff,
      releasing,
      released,
      STOOD,
      LAG,
    });
    const seatedSupport: IAutoMovieMotionHumanEntryState.ISupport | undefined =
      context.entry.supports.find(
        (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          contact.part === "seat",
      );
    const backSupport: IAutoMovieMotionHumanEntryState.ISupport | undefined =
      context.entry.supports.find(
        (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          contact.part === "back" && contact.material !== undefined,
      );
    const contacts: IAutoMovieMotionHumanContactWindow[] = [
      {
        part: "seat",
        kind: "seat",
        start: 0,
        end: ratio(seatOff),
        support:
          seatedSupport?.support ?? HumanSupportFrame.contact(context, "seat"),
        ...(edging !== 0 || seatedSupport?.material === undefined
          ? {}
          : {
              material: seatedSupport.material,
            }),
      },
      ...(backSupport === undefined
        ? []
        : [{ ...backSupport, start: 0, end: 0 }]),
    ];
    for (const { side, swing, rest, settled } of [
      {
        side: "left" as const,
        swing: leftSwing,
        rest: rests?.left,
        settled: settles.left,
      },
      {
        side: "right" as const,
        swing: rightSwing,
        rest: rests?.right,
        settled: settles.right,
      },
    ]) {
      const windows: [
        IAutoMovieMotionHumanContactWindow["part"],
        number,
        number,
      ][] =
        swing === undefined
          ? [[`${side}Foot`, 0, 1]]
          : [
              [`${side}Foot`, 0, ratio(swing[0])],
              [`${side}Foot`, ratio(swing[1]), 1],
            ];

      // A hand on an armrest pushes on it until the seat leaves the seat,
      // from the start, or from when it has settled there while the feet were
      // drawn (`riseBody.IBody.settles`).
      if (rest !== undefined)
        windows.push([
          `${side}Hand`,
          settled === true ? ratio(prepared) : 0,
          ratio(seatOff),
        ]);
      for (const [part, start, end] of windows)
        contacts.push({
          part,
          kind: "plant",
          start,
          end,
          support: HumanSupportFrame.contact(context, part),
        });
    }

    const events: IAutoMovieMotionHumanActionPlan["events"] = [
      { name: "seatOff", time: seatOff },
      { name: "standing", time: prepared + STOOD * rising },
    ];
    const requested: IAutoMovieMotionHumanBalance.Window = HumanPhysics.prepare(
      context.params,
      rise,
      context.offset,
      { end: duration, events },
      context.time,
    );
    const window: IAutoMovieMotionHumanBalance.Window =
      requested?.by === "hips"
        ? HumanPhysics.prepareDuring(requested)(seatOff, duration)
        : requested;
    const adjust: ReturnType<typeof prepareGroundedBalance> =
      window?.by === "trunk"
        ? prepareBearingTrunkBalance(body, window, duration, contacts)
        : prepareGroundedBalance(body, window);
    // The correction is solved at its knots on the rise's own posture and
    // read from their trajectory (`prepareHumanPostureCorrection`).
    const corrected: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ) => IAutoMovieMotionHumanPosture =
      window === null
        ? (
            posture: IAutoMovieMotionHumanPosture,
          ): IAutoMovieMotionHumanPosture => posture
        : prepareHumanPostureCorrection(
            rose,
            window,
            contacts.flatMap(
              (contact: IAutoMovieMotionHumanContactWindow): number[] => [
                contact.start * duration,
                contact.end * duration,
              ],
            ),
            (
              posture: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieMotionHumanPosture => adjust(posture, t),
            {
              root: HUMAN_BALANCE_TOLERANCE,
              angle: AutoMovieEngineRomTolerance,
              step: HUMAN_ARM_TRAJECTORY_STEP,
            },
          );
    return {
      end: duration,
      events,
      ...HumanPhysics.declared(context.params, window),
      contacts,
      base: { kind: "standing" },
      posture: (t: number): IAutoMovieMotionHumanPosture =>
        corrected(rose(t), t),
    };
  }

  /*
   * The least edging, metres, worth a move: below a millimetre's scale a body
   * does not shift on its seat (provisional).
   */
  const EDGE: number = 0.005;

  /*
   * The least horizontal correction of a foot, metres, that draws it back or
   * across (provisional, the namespace's 1 cm).
   */
  const NUDGE: number = 0.01;

  /*
   * The share of the rise at which the socket stands over the feet
   * (provisional, the namespace's 85 %).
   */
  const STOOD: number = 0.85;

  /*
   * The delay of the socket's rise behind its forward travel after seat-off, as
   * a share of the rise (provisional).
   */
  const LAG: number = 0.03;
}

/*
 * The record of `IPlanSat`'s site.
 */
type IPlanSat = { seat?: IAutoMovieMotionHumanSeated.ISeat };

/*
 * The alternatives of `PlanEntryHeading`'s site.
 */
type PlanEntryHeading = "yaw" | "pitch" | "roll";
