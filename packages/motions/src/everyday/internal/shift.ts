import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanShift,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStandFeet } from "../../compose/locomotion/standFeet";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPreparedPlayback } from "../../perform/internal/HumanPreparedPlayback";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanSampledTrajectory } from "../../posture/internal/prepareHumanSampledTrajectory";
import { prepareSeatedMaterial } from "./prepareSeatedMaterial";
import { prepareSeatedPalms } from "./prepareSeatedPalms";
import { seated } from "./seated";
import { seatedHands } from "./seatedHands";
import { prepareStandingLegs } from "../../compose/locomotion/prepareStandingLegs";
import { prepareHumanFramePoint } from "../../posture/internal/humanFramePoint";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";

/*
 * Shifting along a bench while seated: the seat socket slides sideways along
 * the seat by the requested distance, while the feet stay planted and the hands
 * stay on the thighs.
 *
 * The goal is the socket's path; the root follows with the seated pitch kept,
 * and the legs and hands are solved by inverse kinematics. A seated person
 * edges along by unweighting the buttocks, not by lifting them off: the seat
 * bears throughout, sliding, so the body never stands on its feet alone with
 * its centre of mass behind them, and the socket keeps to the seat on the
 * slide's minimum-jerk share `s`; the slide lasts `0.6 + |d|` seconds for `d`
 * metres (provisional). The feet do not step, so a shift is limited to what the
 * planted legs allow sideways: 0.35 thigh lengths, which turns each thigh about
 * 19 degrees in abduction or adduction, inside their 30 degree range
 * (provisional); a longer shift is refused and takes several shifts, as people
 * edge along a bench a few tens of centimetres at a time.
 *
 * On a seat above 1.2 of the popliteal height, where a foot is off the floor,
 * the shift is refused: getting off and sitting down again moves the body
 * there.
 *
 * Events `seatOff` (the buttocks unweighted as the slide starts) and
 * `seatContact` (bearing fully again as it ends).
 */
export namespace shift {
  /*
   * Admit a sideways displacement in metres within the planted thigh span.
   */
  export function travel(thigh: number, by: number): number {
    const limit: number = 0.35 * thigh;
    if (Math.abs(by) > limit)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "by",
        value: by,
        feasible: { kind: "range", minimum: -limit, maximum: limit, unit: "m" },
        reason: `a seated shift moves at most ${limit.toFixed(3)} m without stepping; shift several times`,
        fix: "shift several times, each within the limit",
      });
    return by;
  }
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "shift";

  /*
   * Cancel table: after setting down a shift may continue sitting.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    rise: [
      {
        window: { start: "seatContact", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    shift: [
      {
        window: { start: "seatContact", end: 1 },
        kind: "inertialize",
        entry: 0,
      },
    ],
  };

  /*
   * Plan a shift.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the shift exceeds the planted legs' side reach.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanShift.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const body: IAutoMovieMotionHumanBody = context.body;
    const by: number = travel(body.measure.thigh, context.params.by);
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const origin: IAutoMovieVector3 = seated.prepareSocket(body)(entry);
    const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(entry),
      seated.offset(body),
    );
    const under: number = HumanSupportFrame.floor(body, context.entry);

    // The shift pushes off the feet planted on the floor, which a high seat takes off it.
    if (seated.preparePerched(body)(context.entry, origin, under))
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: "a high seat",
        feasible: { kind: "alternatives", values: ["rise", "sit"] },
        reason: `a seated shift edges along on both planted feet, and this seat holds a foot off the floor`,
        fix: "get off the seat and sit down again where the shift would end",
      });
    const goal: IAutoMovieVector3 = prepareHumanFramePoint({
      origin,
      yaw: entry.yaw,
    })({ x: by, y: 0, z: 0 });
    const travelX: number = goal.x - origin.x;
    const travelZ: number = goal.z - origin.z;
    const slide: number = 0.6 + Math.abs(by);
    const duration: number = slide + (context.params.hold ?? 0.5);
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const feet: Record<AutoMovieHumanSide, IAutoMovieVector3> =
      prepareStandFeet(body)(context.entry, entry.yaw).flat;
    const legged: ReturnType<ReturnType<typeof prepareStandingLegs>> =
      prepareStandingLegs(body)(entry.yaw);
    const lift: number = UNWEIGHT * slide;
    const set: number = (1 - UNWEIGHT) * slide;
    // A world digit goal can change the flat hand's local articulation.
    const palms: ReturnType<typeof prepareSeatedPalms> | undefined =
      entry.digits === undefined ? prepareSeatedPalms(body, entry) : undefined;
    const free: ReturnType<typeof seatedHands.prepareArms> =
      seatedHands.prepareArms(body);
    const rested: ReturnType<typeof seatedHands.prepareArms> | undefined =
      palms === undefined ? undefined : seatedHands.prepareArms(body, palms);
    const entered: IAutoMovieMotionHumanEntryState.ISupport | undefined =
      context.entry.supports.find(
        (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          contact.part === "seat",
      );
    const support: IAutoMovieMotionHumanContactWindow.ISupport =
      entered?.support ?? HumanSupportFrame.contact(context, "seat");
    const named: prepareSeatedMaterial.ISeat | undefined =
      support.kind === "prop" && support.point !== undefined
        ? prepareSeatedMaterial(context, {
            at: origin,
            yaw: entry.yaw,
            carrier: support.subject,
            point: support.point,
          })
        : undefined;
    const correction: ((t: number) => number[]) | undefined =
      named === undefined
        ? undefined
        : prepareHumanSampledTrajectory({
            start: 0,
            end: slide,
            marks: [lift, set],
            sample: (t: number): readonly number[] => {
              const bearing:
                | IAutoMovieMotionHumanContactWindow.IMaterial
                | undefined = named.bearing(raw(t), context.offset + t);
              if (bearing === undefined)
                throw prepareSeatedMaterial.refusal(
                  "seat",
                  support.kind === "prop" ? support.point : undefined,
                );
              return [-bearing.clearance / named.vertical];
            },
            tolerance: { kind: "absolute", absolute: 0.0005 },
            step: 1 / 120,
          });
    const end: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
      named?.bearing(placed(slide), context.offset + slide);
    if (
      named !== undefined &&
      (end === undefined || Math.abs(end.clearance) > HUMAN_FOOT_BEARING)
    )
      throw prepareSeatedMaterial.refusal(
        "seat",
        support.kind === "prop" ? support.point : undefined,
      );
    const planned: IAutoMovieMotionHumanActionPlan = {
      end: duration,
      // A shift slides along the seat it was entered on and stays seated on
      // it (a base transition declares the base it ends in).
      base:
        context.entry.base.kind === "seated"
          ? context.entry.base
          : { kind: "seated" },
      events: [
        { name: "seatOff", ratio: lift / duration },
        { name: "seatContact", ratio: set / duration },
      ],
      contacts: [
        {
          part: "leftFoot",
          kind: "plant",
          start: 0,
          end: 1,
          support: HumanSupportFrame.contact(context, "leftFoot"),
        },
        {
          part: "rightFoot",
          kind: "plant",
          start: 0,
          end: 1,
          support: HumanSupportFrame.contact(context, "rightFoot"),
        },
        {
          part: "seat",
          kind: "seat",
          start: 0,
          end: end === undefined ? 1 : slide / duration,
          support,
        },
        ...(end === undefined
          ? []
          : [
              {
                part: "seat" as const,
                kind: "seat" as const,
                start: slide / duration,
                end: 1,
                support,
                material: end,
              },
            ]),
      ],
      posture: (t: number): IAutoMovieMotionHumanPosture => read(free, t),
    };
    const bounds: readonly number[] = [0, lift, set, slide, duration];
    HumanPreparedPlayback.attach(planned, body, {
      mode: "posture",
      phases: bounds.slice(0, -1).map((start, index) => ({
        start,
        end: bounds[index + 1]!,
        sample: (t: number) =>
          rested !== undefined
            ? {
                posture: read(rested, t),
              }
            : undefined,
      })),
    });
    return planned;

    /*
     * Socket and leg goals before the finite seat's height correction.
     */
    function raw(t: number): IAutoMovieMotionHumanPosture {
      return placed(t, false);
    }

    /*
     * Keep the ankles placed while the hull follows the receiving surface.
     */
    function placed(
      t: number,
      corrected: boolean = true,
    ): IAutoMovieMotionHumanPosture {
      const u: number = share(t / slide);
      const socket: IAutoMovieVector3 = {
        x: origin.x + travelX * u,
        y: origin.y + (corrected ? (correction?.(t)[0] ?? 0) : 0),
        z: origin.z + travelZ * u,
      };
      const root: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        socket,
        offset,
      );
      return { ...entry, root, limbs: legged(root, feet) };
    }

    /*
     * Follow the authored socket and observe the current legs at their plants.
     */
    function read(
      arms: ReturnType<typeof seatedHands.prepareArms>,
      t: number,
    ): IAutoMovieMotionHumanPosture {
      const clamped: number = Math.min(duration, Math.max(0, t));
      return arms(placed(clamped), 1);
    }
  }

  /*
   * The share of the slide over which the buttocks unweight at its start, and
   * bear fully again before its end (provisional).
   */
  const UNWEIGHT: number = 0.15;
}
