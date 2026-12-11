import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionHumanSit,
  IAutoMovieMotionHumanSitOnLap,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { personContactSupport } from "../law/personContactSupport";
import type { IHumanMaterialContactPair } from "../material-contact/geometry/IHumanMaterialContactPair";
import { prepareHumanMaterialContactPair } from "../material-contact/geometry/prepareHumanMaterialContactPair";
import { requireOtherPerformer } from "../partner-contact/requireOtherPerformer";
import { plan as sitPlan } from "../seated-placement/sit/plan";
import { prepareStrikingRegion } from "../striking-body/prepareStrikingRegion";
import type { ILap } from "./ILap";
import type { IReceiver } from "./IReceiver";
import type { IThigh } from "./IThigh";
import type { Placed } from "./Placed";
import { SIT_ON_LAP_CLEARANCE } from "./SIT_ON_LAP_CLEARANCE";
import { SIT_ON_LAP_LEGS } from "./SIT_ON_LAP_LEGS";
import { SIT_ON_LAP_THIGHS } from "./SIT_ON_LAP_THIGHS";
import { bears } from "./bears";
import { prepareLap } from "./prepareLap";
import { preparePlaced } from "./preparePlaced";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * Sit on a seated partner's lap. The lap is the seated partner's thighs where
 * they are at the start: its height is the top of the two thighs' middles
 * (`thighFrontLeft` and `thighFrontRight`), its heading the partner's hips to
 * knees. The sit law (`sit`) sits the body onto it as onto a seat facing that
 * heading, the seat's front edge set so the sitter's seat socket comes to rest
 * over the thighs' middles; a lap above the sitter's band is got onto as a high
 * seat, the feet hanging. The sit's seat window bears instead on the partner:
 * half on each thigh. A partner whose thighs are not near level is refused as
 * not seated.
 */
export function planSitOnLap(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSitOnLap>,
): ReturnType<typeof sitPlan> {
  const p: IAutoMovieMotionHumanSitOnLap = context.params;
  const other: ReturnType<typeof requireOtherPerformer> = requireOtherPerformer(
    context.subject,
    p.partner,
    "a performer sits on another performer's lap",
    context.offset,
  );
  if (!other.success) return other;
  const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
    p.partner,
  );
  const lap: (bones: IAutoMovieResolvedBones) => ILap = prepareLap(
    partner,
    p.partner,
  );
  const partnerBones = partner.prepareBones(SIT_ON_LAP_LEGS);
  function at(t: number): ILap {
    return lap(partnerBones(context.offset + t));
  }
  const start: ILap = at(0);
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    start.frame.rotation,
    { x: 0, y: 0, z: 1 },
  );
  const thigh: number = context.body.measure.thigh;
  const seat: IAutoMovieMotionHumanSeated.ISeat = {
    at: AutoMovieEngineVector3.add(
      start.frame.position,
      AutoMovieEngineVector3.scale(forward, thigh - SIT_ON_LAP_CLEARANCE),
    ),
    yaw: (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
    depth: thigh + SIT_ON_LAP_CLEARANCE,
  };
  const params: IAutoMovieMotionHumanSit.IParams = {
    seat,
    ...(p.hold === undefined ? {} : { hold: p.hold }),
    ...(p.manner === undefined ? {} : { manner: p.manner }),
  };
  const seated = sitPlan({
    ...context,
    params,
  });
  if (!seated.success) return seated;
  const plan: IAutoMovieMotionHumanActionPlan = seated.value;
  const entered: number =
    (plan.contacts.find(
      (contact: IAutoMovieMotionHumanContactWindow): boolean =>
        contact.part === "seat",
    )?.start ?? 1) * plan.end;
  const full: number =
    plan.events.find((event): boolean => event.name === "seated")?.time ?? plan.end;
  const own: AutoMovieHumanoidBone = context.body.surfaces.sockets.seat.bone;
  const pelvis: IHumanPoseBones = preparePoseBones(context.body, [own]);
  const thighs: readonly IThigh[] = SIT_ON_LAP_THIGHS.map(
    (region: AutoMovieHumanoidRegion): IThigh => ({
      surface: prepareStrikingRegion(partner.body, region),
      pair: prepareHumanMaterialContactPair(
        context.body,
        own,
        partner.body,
        partner.body.surfaces.regions[region].bone,
      ),
    }),
  );
  const resolve = prepareResolveHumanPosture(context.body);
  const placed: Placed = preparePlaced(start.frame, entered, full);

  // Prepare the pelvis on each thigh it bears on at a second, by the height
  // correction.
  function prepareCheck(
    read: IAutoMovieMotionHumanActionPlan["posture"],
    t: number,
  ): (correction: number) => IHumanMaterialContactPair[] {
    const receiver: ILap = at(t);
    const source: IAutoMovieMotionHumanPosture = read(t);
    const receivers: readonly IReceiver[] = thighs.map(
      ({ surface, pair }: IThigh): IReceiver => ({
        pair,
        normal: surface(receiver.bones).normal,
      }),
    );
    return (correction: number): IHumanMaterialContactPair[] => {
      const bones: IAutoMovieResolvedBones = pelvis(
        resolve(
          placed(source, t, receiver, correction),
        ).pose,
      );
      return receivers.flatMap(
        ({ pair, normal }: IReceiver): IHumanMaterialContactPair[] => {
          const found: IHumanMaterialContactPair | undefined = pair(
            bones,
            receiver.bones,
            { x: 0, y: -1, z: 0 },
            normal,
            Infinity,
          );
          return found === undefined ? [] : [found];
        },
      );
    };
  }
  const preparePosture = (
    read: IAutoMovieMotionHumanActionPlan["posture"],
    lift: number,
  ): IAutoMovieMotionHumanActionPlan["posture"] =>
    (...args): IAutoMovieMotionHumanPosture =>
      placed(read(...args), args[0], at(args[0]), lift);
  function contactsOf(source: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanContactWindow[] {
    return source.contacts.flatMap(
    (
      window: IAutoMovieMotionHumanContactWindow,
    ): IAutoMovieMotionHumanContactWindow[] =>
      window.part !== "seat"
        ? [window]
        : SIT_ON_LAP_THIGHS.map(
            (
              region: AutoMovieHumanoidRegion,
            ): IAutoMovieMotionHumanContactWindow => ({
              ...window,
              ...(window.load === undefined ? {} : { load: window.load / 2 }),
              support: { kind: "person", subject: p.partner, region },
            }),
          ),
    );
  }
  const contacts = contactsOf(plan);
  const value: IAutoMovieMotionHumanActionPlan = {
    ...plan,
    contacts,
    posture: preparePosture(plan.posture, 0),
    preparePosture: (channels) =>
      preparePosture(plan.preparePosture?.(channels) ?? plan.posture, 0),
    prepare: (): IAutoMovieMotionHumanActionPlan => {
      const { prepare: _prepare, ...prepared } = plan.prepare?.() ?? plan;
      const check: (correction: number) => IHumanMaterialContactPair[] =
        prepareCheck(prepared.posture, full);
      function gap(correction: number): number {
        return Math.min(
          ...check(correction).map(
            (pair: IHumanMaterialContactPair): number => pair.first.clearance,
          ),
        );
      }
      const range: number = context.body.measure.thighRadius;
      const low: number = gap(-range);
      const high: number = gap(range);
      const lift: number =
        AutoMovieMotionHumanBase.fitSeatHeight({
          low: { height: -range, clearance: low },
          high: { height: range, clearance: high },
          clearance: gap,
          tolerance: 0.0001,
        }) ?? 0;
      const held: IHumanMaterialContactPair[] = check(lift);
      const last: IHumanMaterialContactPair[] = prepareCheck(prepared.posture, prepared.end)(
        lift,
      );
      if (!bears(held) || !bears(last))
        throw createHumanMotionAbort({
          kind: "reach",
          axis: "partner",
          value: p.partner,
          reason:
            "both displayed thighs cannot continue to bear the seated pelvis",
          fix: "keep the receiver seated with both thighs under the sitter",
        });
      const bearing: IAutoMovieMotionHumanActionPlan["contacts"] =
        contactsOf(prepared).map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => {
          if (window.part !== "seat" || window.support.kind !== "person")
            return window;
          const destination: ReturnType<typeof personContactSupport> =
            personContactSupport(window.support);
          if (destination.type !== "region") return window;
          const index: number =
            destination.region === SIT_ON_LAP_THIGHS[0] ? 0 : 1;
          return { ...window, material: held[index]!.first };
        },
      );
      return {
        ...prepared,
        contacts: bearing,
        posture: preparePosture(prepared.posture, lift),
        preparePosture: (channels) =>
          preparePosture(prepared.preparePosture?.(channels) ?? prepared.posture, lift),
      };
    },
  };
  return { ...seated, value };
}
