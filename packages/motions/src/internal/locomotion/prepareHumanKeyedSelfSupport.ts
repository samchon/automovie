import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_LIMB_ORDER_OWNERS } from "../limb-chain-placement/HUMAN_LIMB_ORDER_OWNERS";
import { humanLimbOrderOwner } from "../limb-chain-placement/humanLimbOrderOwner";
import { bindSelfSupport } from "../motion-compiler/support/bindSelfSupport";
import { ZERO } from "../reference-frames/ZERO";
import type { IHumanKeyedSelfSupport } from "./IHumanKeyedSelfSupport";
import { prepareHumanKeyedSupportContactParameter as parameter } from "./prepareHumanKeyedSupportContactParameter";
import { prepareHumanKeyedSupportContactSurface } from "./prepareHumanKeyedSupportContactSurface";

/** Bind a relative posture goal, and its material contact when it has one. */
export function prepareHumanKeyedSelfSupport<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanBase.ISupport<Instant>["phases"],
  declared: IAutoMovieMotionHumanBase.ISelfSupportContact<Instant>,
  index: number,
): IAutoMovieResult<IHumanKeyedSelfSupport, IAutoMovieMotionError, null> {
  const { effector } = declared;
  const axis = `selfContacts[${index}]`;
  const bound: ReturnType<typeof bindSelfSupport> | undefined =
    "type" in declared.on
      ? bindSelfSupport(context, `${axis}.on`, declared.on)
      : undefined;
  if (bound?.success === false) return bound;
  // A wrist origin lies on no surface, so only its place is taken.
  const on: Exclude<typeof declared.on, { type: string }> =
    bound === undefined
      ? (declared.on as Exclude<typeof declared.on, { type: string }>)
      : "point" in effector && effector.point === "wrist"
        ? { bone: bound.value.bone, point: bound.value.point }
        : bound.value;
  const start = phases.time(declared.start);
  const end = phases.time(declared.end);
  if (start < 0 || end < start || end > phases.end)
    return parameter(context, `${axis}.end`, end, "the relative target must stay inside the action", "choose ordered instants on this action clock");
  const limb: AutoMovieHumanLimb = effector.type === "hand"
    ? `${effector.side}Arm`
    : `${effector.side}Leg`;
  const bone = context.body.chains[limb]!.chain.effector;
  const owner = HUMAN_LIMB_ORDER_OWNERS[humanLimbOrderOwner(on.bone)]?.limb;
  if (owner === limb)
    return parameter(context, `${axis}.on.bone`, on.bone, "the limb cannot follow its own driven bones", "choose a bone outside this limb", start);
  const wrist = effector.type === "hand" &&
    "point" in effector &&
    effector.point === "wrist";
  const shaped: ReturnType<typeof prepareHumanKeyedSupportContactSurface> | undefined = wrist
    ? undefined
    : prepareHumanKeyedSupportContactSurface(context, effector, axis, start);
  if (shaped !== undefined && !shaped.success) return shaped;
  const surface: NonNullable<ReturnType<typeof prepareHumanKeyedSupportContactSurface>["value"]> | undefined = shaped?.value;
  if (wrist && declared.role !== "pose")
    return parameter(context, `${axis}.effector`, effector, "a wrist origin is a pose point", "choose a hand surface for a material contact", start);
  if (surface !== undefined && surface.frame.bone !== bone)
    return parameter(context, `${axis}.effector`, effector, "the point must be rigid in the wrist or ankle frame", "choose a palm or rigid sole socket", start);
  if (
    on.normal !== undefined &&
    (surface === undefined ||
    AutoMovieCoreVector3.length(on.normal) === 0)
  )
    return parameter(context, `${axis}.on.normal`, on.normal, "a relative normal needs a nonzero direction and a limb surface", "give the surface's outward direction or omit the normal", start);
  const point = surface?.frame.point ?? ZERO;
  const window: IAutoMovieMotionHumanPreparedContact | undefined =
    declared.role === "pose" || surface === undefined
      ? undefined
      : {
          part: surface.part,
          kind: "bear",
          support: {
            kind: "person",
            type: "bone",
            subject: context.subject,
            bone: on.bone,
          },
          start: start / phases.end,
          end: end / phases.end,
          ...(surface.region === undefined ? {} : { region: surface.region }),
          ...(effector.type === "foot" ? { socket: { type: "point", point } } : {}),
          load: 0,
        };
  return {
    success: true,
    value: {
      index,
      start,
      end,
      limb,
      on: on.bone,
      ...(owner === undefined ? {} : { owner }),
      target: {
        bone,
        point,
        goal: on.point,
        on: on.bone,
        ...(on.normal === undefined || surface === undefined ? {} : {
          normal: { local: surface.frame.normal, world: AutoMovieCoreVector3.scale(on.normal, -1) },
        }),
      },
      ...(window === undefined ? {} : { window }),
    },
  };
}
