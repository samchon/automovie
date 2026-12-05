import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanGrapple, IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanBase, IAutoMovieMotionEvent, IAutoMovieMotionClock, IAutoMovieMotionHumanContactWindow, AutoMovieHumanoidRegion } from "@automovie/interface";
import { motionClock } from "../../phase-clock/motionClock";
import { planSupport } from "../../support-contacts/planSupport";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { grappleArms } from "../grappleArms";
import { grappleMatRoll } from "../grappleMatRoll";

import { seconds as grappleStancesSeconds } from "../../floor-support/recovery/grapple-stances/seconds";
import { keys as grappleStancesKeys } from "../../floor-support/recovery/grapple-stances/keys";
import { is as grappleSumoIs } from "../../floor-support/recovery/grapple-sumo/is";
import { window as grappleSumoWindow } from "../../floor-support/recovery/grapple-sumo/window";
import type { IWindow as IGrappleWindow } from "./IWindow";
import { window as grappleWindow } from "./window";
import { regions as grappleStancesRegions } from "../../floor-support/recovery/grapple-stances/regions";

/*
 * One role of a scripted judo, wrestling or mat grappling scene. The actors
 * share an authored clock and outcome. The floor solver moves each actor
 * through changing supports and the initiator's hand goals follow the displayed
 * receiver during the declared grip window. The receiver's pose is authored
 * independently, which keeps the two performers' reads acyclic. Scene events
 * identify staging beats for cuts, camera and referee cues.
 */

/**
 * Build the pose plan for one role.
 * Parameter context: Staged role, other actor and initial support.
 * Returns: The support and partner-contact plan with approach, entry,
 * transfer and recovery events.
 * For a nonpositive duration, self as partner or a
 * held palm outside the actor's measured reach. The support action can
 * refuse a stance outside its own fit bounds.
 */
export function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGrapple.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanGrapple.IParams = context.params;
  if (p.partner === context.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: p.partner,
      reason: "a grappling scene needs two different performers",
      fix: "name the other actor in the staged scene",
    });

  const end: number = p.duration ?? grappleStancesSeconds(p.kind);
  AutoMovieMotionHumanRefusal.Bound.above("duration", end, 0, "s");

  const partnerBody: IAutoMovieMotionHumanBody = context.performer(
    p.partner,
  ).body;
  function stancesAt(pitch?: number): ReturnType<typeof grappleStancesKeys> {
    return grappleStancesKeys(p, end, context.body, partnerBody, pitch);
  }
  const asked: ReturnType<typeof grappleStancesKeys> = stancesAt();
  const askedPlan: IAutoMovieMotionHumanActionPlan = planSupport({
    ...context,
    params: { stances: asked },
  });
  // A sumo tachiai's contact gap is read at the trunk's pitch the support
  // fit takes there, not the charge pose's asked one: asked 35 degrees, the
  // fit took 28 on the small body and the chests stopped 37 mm apart. The
  // keys are laid again on that pitch.
  const fitted: number | undefined = grappleSumoIs(p.kind)
    ? askedPlan.posture(end * grappleSumoWindow().take).pitch
    : undefined;
  const keys: ReturnType<typeof grappleStancesKeys> =
    fitted === undefined ? asked : stancesAt(fitted);
  const supportPlan: IAutoMovieMotionHumanActionPlan =
    fitted === undefined
      ? askedPlan
      : planSupport({ ...context, params: { stances: keys } });
  const shoulder: boolean = p.kind === "seoiNage" && p.outcome !== "denied";
  const floor: IAutoMovieMotionHumanActionPlan =
    shoulder && p.role === "receiver"
      ? grappleMatRoll(context.body, supportPlan)
      : supportPlan;
  const ending: ReturnType<typeof grappleStancesKeys>[number] =
    keys[keys.length - 1]!;
  const base: IAutoMovieMotionHumanBase = {
    kind: ending.contacts.some((contact): boolean => contact.part === "back")
      ? "lying"
      : ending.contacts.some((contact): boolean =>
        contact.part.endsWith("Knee"),
      )
        ? "kneeling"
        : "standing",
  };
  const timing: IGrappleWindow = grappleWindow(p);
  const control: boolean =
    p.outcome !== "denied" &&
    (p.kind === "judoHold" ||
      p.kind === "wrestlingFall" ||
      p.kind === "guardPass");
  const beats: IAutoMovieMotionEvent[] = [
    ...floor.events,
    { name: "grip", time: timing.take * end },
    ...(control ? [{ name: "controlEstablished", time: timing.take * end }] : []),
    { name: "release", time: timing.release * end },
  ].sort(
    (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
      a.time - b.time,
  );
  const landing: IAutoMovieMotionEvent | undefined = floor.events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === "matTransfer",
  );

  // No mutual lookup is needed to display the receiver. Its floor support changes independently.
  if (p.role === "receiver")
    return {
      ...floor,
      base,
      events: beats,
      ...(landing === undefined ? {} : { contact: landing.name }),
    };

  const regions: ReturnType<typeof grappleStancesRegions> =
    grappleStancesRegions(p.kind, p.side ?? "right");
  const clock: IAutoMovieMotionClock = motionClock(floor.end, [
    { name: "reach", time: floor.end * timing.reach },
    { name: "take", time: floor.end * timing.take },
    { name: "release", time: floor.end * timing.release },
    { name: "rest", time: floor.end * timing.rest },
  ]);
  const contacts: IAutoMovieMotionHumanContactWindow[] = [...floor.contacts];
  for (const side of ["left", "right"] as const) {
    const region: AutoMovieHumanoidRegion | undefined = regions[side];
    if (region === undefined) continue;
    contacts.push({
      part: `${side}Hand`,
      kind: "grip",
      start: timing.take,
      end: timing.release,
      support: { kind: "person", subject: p.partner, region },
    });
  }
  // The hands are laid on the partner as one trajectory (`grappleArms`).
  const armed: IAutoMovieMotionHumanActionPlan = grappleArms({
    context,
    floor,
    regions,
    clock,
    ...(shoulder
      ? { sleeve: (p.side ?? "right") === "left" ? "right" : "left" }
      : {}),
  });
  return {
    ...armed,
    base,
    events: beats,
    contacts,
    contact: "grip",
  };
}
