import type {
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import type { CastRole } from "./motion-human-bearing-couple/CastRole";
import type { ICast } from "./motion-human-bearing-couple/ICast";
import type { ICoupled } from "./motion-human-bearing-couple/ICoupled";
import type { IMember } from "./motion-human-bearing-couple/IMember";
import type { IMembers } from "./motion-human-bearing-couple/IMembers";
import type { IWindow } from "./motion-human-bearing-couple/IWindow";
import { bearer } from "./motion-human-bearing-couple/bearer";
import { borne } from "./motion-human-bearing-couple/borne";
import { clasps } from "./motion-human-bearing-couple/clasps";
import { kind } from "./motion-human-bearing-couple/kind";
import { ordered } from "./motion-human-bearing-couple/ordered";
import { prepareWeight } from "./motion-human-bearing-couple/prepareWeight";
import { reader } from "./motion-human-bearing-couple/reader";
import { rested } from "./motion-human-bearing-couple/rested";
import { seated } from "./motion-human-bearing-couple/seated";
import { solved } from "./motion-human-bearing-couple/solved";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/**
 * One role of a body borne on others, the body of
 * `AutoMovieMotionHumanBearing.couple`.
 *
 * The group is solved once through the performance's meeting record, whose key
 * names the coupling's key and the whole cast, so whichever role plans first,
 * every role reads one coupling (`humanCarriedCouplingCoupleCouple`). The
 * role's motion is planned once on it and read by the second. The borne part
 * rides the first bearer's resting bone at the key offset, read live
 * at every second; a bearer's part lays each holding palm on its held region in
 * that bone's frame, shapes the hand, and for a lone bearer takes the key
 * stance and tips by the pair's balance.
 * Parameter context: The occurrence's context.
 * Parameter props: The role, the performers, the keys, the extra load and the
 * window.
 * Returns: The role's part.
 * As `AutoMovieMotionHumanBearing.couple` refuses.
 */
export function motionHumanBearingCouple<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBearing.ICouple<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { role, partners } = props;
  const own: string | undefined =
    role === "bearer"
      ? partners.bearer
      : role === "borne"
        ? partners.borne
        : partners.second;
  if (own !== context.subject)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: `partners.${role}`,
      value: own ?? null,
      feasible: { kind: "alternatives", values: [context.subject] },
      reason: `this law performs the ${role}, but the ${role} named is ${own === undefined ? "nobody" : `"${own}"`}`,
      fix: `name this performer as the ${role}`,
    });
  if ((partners.second === undefined) !== (props.secondKey === undefined))
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: partners.second === undefined ? "partners.second" : "secondKey",
      value: partners.second ?? null,
      reason:
        partners.second === undefined
          ? "a second key is given but no second helper"
          : "a second helper is named but no key on it",
      fix: "give a second helper and its key together, or neither",
    });
  clasps(props.key, "bearer", partners.second !== undefined, "key");
  if (props.secondKey !== undefined)
    clasps(props.secondKey, "second", true, "secondKey");
  rested(props.key, "key");
  if (props.secondKey !== undefined) rested(props.secondKey, "secondKey");
  // A hand seat places its locked palms at the hands' carrying reach, the
  // elbow raised by the carrying flexion every carry shares.
  const elbow: IAutoMovieMotionHumanDefault.INumbered | undefined =
    seated(props.key).length > 0 ||
    (props.secondKey !== undefined && seated(props.secondKey).length > 0)
      ? AutoMovieMotionHumanDefaults.number(context, { key: "carry.elbow" })
      : undefined;

  // The window: the hands leave at `reach`, hold from `start` to `end`, and are
  // back at `back`.
  const reach: Instant = props.reach ?? props.start;
  const back: Instant = props.back ?? props.end;
  const at: IWindow = {
    reach: props.phases.time(reach),
    start: props.phases.time(props.start),
    end: props.phases.time(props.end),
    back: props.phases.time(back),
  };
  ordered(at);

  // Every role reads one coupling: the first role planned solves it.
  const cast: readonly ICast[] = [
    { role: "bearer", subject: partners.bearer },
    { role: "borne", subject: partners.borne },
    ...(partners.second === undefined
      ? []
      : [{ role: "second", subject: partners.second } as const]),
  ];
  const others: readonly ICast[] = cast.filter(
    (other: ICast): boolean => other.role !== role,
  );
  function prepareMember(
    member: CastRole,
    subject: string | undefined,
  ): IMember | undefined {
    if (subject === undefined) return undefined;
    if (member === role) return { body: context.body };
    const read: IAutoMovieMotionHumanPerformerReader = reader(
      context,
      member,
      subject,
    );
    return { body: read.body, reader: read };
  }
  const members: IMembers = {
    bearer: prepareMember("bearer", partners.bearer)!,
    borne: prepareMember("borne", partners.borne)!,
    second: prepareMember("second", partners.second),
  };
  const coupling: IAutoMovieMotionCoupling | undefined = solved(() =>
    requireHumanValidation(context.meeting(kind(props, cast, elbow?.value ?? 0), role, others)),
  ).coupling;
  if (coupling === undefined)
    throw createHumanMotionAbort({
      kind: "participant",
      axis: "partners",
      value: partners,
      reason: "the bearing meeting is not solid, so no body rests on another",
      fix: "place every named performer in the scene at the action's start",
    });

  const end: number = props.phases.end;
  const made: ICoupled =
    role === "borne"
      ? borne(context, props, coupling, at, end, members)
      : bearer(
          context,
          props,
          coupling,
          at,
          end,
          prepareWeight(props, at, end),
          members,
        );
  return prepareHumanPlan(
    elbow === undefined
      ? made.plan
      : { ...made.plan, defaults: [...(made.plan.defaults ?? []), elbow.use] },
    { name: "couple", channels: made.channels, start: at.reach, end: at.back },
  );
}
