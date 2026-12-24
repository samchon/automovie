import type { IAutoMovieMotionFrameTarget as Target } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { crawlGait } from "../human-floor/crawlGait";
import { isDirectDescent } from "../human-floor/isDirectDescent";
import { coupledStance } from "../human-stance/coupledStance";
import { crossedSurface } from "./crossedSurface";
import { supportSite } from "./supportSite";

export function supportSites(action: IHumanAction): readonly string[] {
  const names: Set<string> = new Set();
  function visit(target: Target): void {
    if (
      target.type === "site" &&
      (target.entity ??
      action.row.performer) === action.row.performer
    )
      names.add(target.site);
    if (
      target.type === "offset" ||
      target.type === "proportional" ||
      target.type === "extended"
    )
      visit(target.of);
    if (target.type === "turn") {
      visit(target.of);
      visit(target.from);
      visit(target.to);
    }
    if (target.type === "proportional")
      for (
        const ref of
        [target.toward, target.x?.from, target.y?.from, target.z?.from]
      )
        if (ref) visit(ref);
  }
  for (const part of action.parts) {
    if (action.row.entryBase === "standing" && (part.type === "gripOn" || part.type === "gripDrive" ||
        (part.type === "trunkCrouch" && typeof part.props.depth === "object" &&
          "type" in part.props.depth && part.props.depth.heels === "up") ||
        (part.type === "reachArm" &&
          part.props.recourse?.some((mode) => mode === "lean" || mode === "lower"))))
      for (const side of ["Left", "Right"])
        names.add("ball" + side).add("heel" + side).add("toe" + side);
    if (part.type === "crawlDown" || part.type === "crawl") {
      const gait = part.type === "crawl" ? crawlGait(part.props) : undefined;
      const knees = gait?.knees ?? true;
      const standing = part.type === "crawlDown" &&
        action.row.entryBase === "standing";
      for (const side of ["Left", "Right"]) {
        // A tucked shin uses the articulated toe even during knee support.
        names.add("palm" + side).add("toe" + side);
        if (knees) names.add("knee" + side);
        if (!knees || standing || gait?.riseToStand)
          for (const site of ["heel", "ball", "sole"]) names.add(site + side);
      }
    }
    if (part.type === "bearPerson") {
      const { role, key, secondKey } = part.props;
      for (const contact of [key, secondKey]) {
        if (!contact) continue;
        if (role === "borne") {
          if (contact.rests) names.add(contact.rests);
          for (const hold of contact.holds)
            if (hold?.grips.type === "borne") names.add(hold.grips.region);
          for (const pair of contact.nearer ??
            [])
            for (const region of pair)
            if (
            region
          )
            names.add(region);
        } else {
          if (contact.on) names.add(contact.on);
          for (const region of contact.clings) if (region) names.add(region);
        }
        const hands = role === "borne" ? contact.clings : contact.holds;
        if (hands[0]) names.add("palmLeft");
        if (hands[1]) names.add("palmRight");
      }
      for (const side of ["Left", "Right"])
        names.add("ball" + side).add("heel" + side).add("toe" + side);
    }
    if (
      part.type === "entered" ||
      part.type === "enteredStanding" ||
      part.type === "standingEntry"
    )
      for (const side of part.props.require?.planted ??
        [])
        names.add(side === "left" ? "ballLeft" : "ballRight");
    if (part.type === "lieDown") {
      names.add("seat").add("heelLeft").add("heelRight");
      if (
        action.row.entryBase !== "lying" &&
        !isDirectDescent(action.row.entryBase, part.props)
      )
        for (const side of ["Left", "Right"])
          for (const site of ["knee", "toe", "ball", "sole", "palm"])
            names.add(site + side);
    }
    if (part.type === "standUp" || part.type === "scoot") {
      names.add("seat").add("soleLeft").add("soleRight");
      for (const suffix of ["Left", "Right"])
        names.add("heel" + suffix).add("ball" + suffix).add("toe" + suffix);
    }
    if (part.type === "reachLeg")
      for (const stage of part.props.stages)
        if (stage.type === "goal") visit(stage.goal.target);
    if (part.type === "footBounce") {
      const suffix = part.props.side === "left" ? "Left" : "Right";
      names.add("heel" + suffix).add("ball" + suffix).add("toe" + suffix);
    }
    if (part.type === "stepShuffle" || part.type === "stepLunge" ||
        (part.type === "travel" &&
          (!!part.props.gait?.heels ||
          !!part.props.gait?.bob?.mean)))
      names.add("ballLeft").add("ballRight");
    if (
      part.type === "footSlide" ||
      (part.type === "footPlant" &&
      !action.parts.some((
      p,
    ) => p.type === "ride"))
    ) {
      const point = part.type === "footSlide"
        ? part.props.part
        : part.props.point;
      names.add(
        (point ?? "sole") + (part.props.side === "left" ? "Left" : "Right"),
      );
      if (part.type === "footPlant" && part.props.target)
        visit(part.props.target);
    } else if (part.type === "footwork") {
      for (const step of part.props.steps) {
        names.add(
          (step.point ?? "ball") + (step.side === "left" ? "Left" : "Right"),
        );
        if (step.forefoot)
          names.add(step.side === "left" ? "toeLeft" : "toeRight");
        visit(step.target);
      }
    } else if (part.type === "support") {
      const { contacts, stances } = part.props;
      const footprint: boolean = coupledStance(part.props) ||
        (!!part.props.keys?.length &&
          contacts?.some((c) => c.effector.type === "hand")) ||
        (part.props.balance !== "free" && !!part.props.keys?.length) ||
        (!!stances && part.props.ends === "standing" &&
          (action.row.entryBase === "lying" ||
            action.row.entryBase === "seated"));
      for (const { effector, on } of part.props.selfContacts ?? []) {
        const name = supportSite(effector);
        if (name) names.add(name);
        if ("type" in on && on.type === "site") visit(on);
      }
      const { row } = action;
      const begins = (name?: string) => name === undefined ||
        row.instants.some((i) => i.name === name && i.filmSecond === row.interval.start);
      if (
        stances ? !begins(stances[0]?.time) : !contacts.some((c) => begins(c.start))
      )
        names.add("soleLeft").add("soleRight");
      const crossing = !!crossedSurface(part);
      for (
        const { effector, target } of
        stances ? stances.flatMap((s) => s.contacts) : contacts
      ) {
        const name: string | undefined = supportSite(effector, crossing);
        if (name) names.add(name);
        if (footprint && effector.type === "foot") {
          const suffix: string = effector.side === "left" ? "Left" : "Right";
          names.add("heel" + suffix).add("ball" + suffix).add("toe" + suffix);
        }
        if (target && "type" in target) {
          if (target.type !== "seat") visit(target);
          else for (const link of target.contacts ?? []) {
            const side = link.side === "left" ? "Left" : "Right";
            if (link.type === "handhold") names.add("grip" + side);
            else names.add("ball" + side).add("heel" + side).add("toe" + side);
          }
        }
      }
    }
  }
  return [...names];
}
