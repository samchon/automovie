import type {
  AutoMovieHumanoidRegion,
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieMotionHumanBase as Base,
} from "@automovie/interface";

import { crawlGait } from "../floor-descent/crawlGait";
import type { IHumanAction } from "../human-action/IHumanAction";
import { crossedSurface } from "./crossedSurface";
import { opensEntered } from "./opensEntered";
import { readsStance } from "./readsStance";
import { supportSite } from "./supportSite";

/** The points of a measured sole. */
const SOLE: readonly string[] = ["sole", "heel", "ball", "toe"];

/** Name the measured sites of the performer that the support laws of an action read. */
export function supportSites(action: IHumanAction): readonly string[] {
  const { row: { performer, entryBase }, parts } = action;
  const names: Set<string> = new Set();
  function pair(sites: readonly string[]): void {
    for (const site of sites) names.add(site + "Left").add(site + "Right");
  }
  function own(side: AutoMovieHumanSide, sites: readonly string[]): void {
    for (const site of sites) names.add(site + (side === "left" ? "Left" : "Right"));
  }
  function visit(target: Target): void {
    if (target.type === "site" && (target.entity ?? performer) === performer) names.add(target.site);
    if (target.type === "offset" || target.type === "proportional" || target.type === "extended") visit(target.of);
    if (target.type === "turn") {
      visit(target.of);
      visit(target.from);
      visit(target.to);
    }
    if (target.type === "proportional")
      for (const ref of [target.toward, target.x?.from, target.y?.from, target.z?.from])
        if (ref) visit(ref);
  }
  /** What a body enters with and what a later stance lets go. */
  function entered(): void {
    if (entryBase === "standing") pair(["sole"]);
    if (entryBase === "seated") names.add("seat");
    if (entryBase === "kneeling") pair(["knee"]);
  }
  for (const part of parts) {
    if (entryBase === "standing" && (part.type === "gripOn" || part.type === "gripDrive" ||
        (part.type === "trunkCrouch" && typeof part.props.depth === "object" &&
          "type" in part.props.depth && part.props.depth.heels === "up") ||
        (part.type === "reachArm" && part.props.recourse?.some((mode): boolean => mode === "lean" || mode === "lower"))))
      pair(["ball", "heel", "toe"]);
    if (part.type === "crawlDown" || part.type === "crawl" || part.type === "lieDown") {
      names.add("seat");
      pair(["palm", "knee", ...SOLE]);
    }
    if (part.type === "crawl" && crawlGait(part.props).riseToStand) pair(SOLE);
    if (part.type === "bearPerson") {
      const { role, key, secondKey } = part.props;
      for (const contact of [key, secondKey]) {
        if (!contact) continue;
        if (role === "borne") {
          if (contact.rests) names.add(contact.rests);
          for (const hold of contact.holds) {
            // A hand locked on a bearer closes under the region that `at` names.
            const region: AutoMovieHumanoidRegion | undefined = hold?.grips.type === "borne" ? hold.grips.region : hold?.grips.at;
            if (region) names.add(region);
          }
          for (const near of contact.nearer ?? []) for (const region of near) if (region) names.add(region);
        } else {
          if (contact.on) names.add(contact.on);
          for (const region of contact.clings) if (region) names.add(region);
          for (const hold of contact.holds) {
            if (hold && hold.grips.type !== "borne") names.add(hold.grips.region);
            if (hold?.place) names.add(hold.place.region);
          }
        }
        const hands = role === "borne" ? contact.clings : contact.holds;
        if (hands[0]) names.add("palmLeft");
        if (hands[1]) names.add("palmRight");
      }
      pair(["ball", "heel", "toe"]);
    }
    if (part.type === "entered" || part.type === "enteredStanding" || part.type === "standingEntry")
      for (const side of part.props.require?.planted ?? []) own(side, ["ball"]);
    if (part.type === "standUp" || part.type === "scoot") names.add("seat");
    if (part.type === "reachLeg")
      for (const stage of part.props.stages) if (stage.type === "goal") visit(stage.goal.target);
    if (part.type === "footBounce") own(part.props.side, ["heel", "ball", "toe"]);
    if (readsStance(action, part)) pair(SOLE);
    if (part.type === "travel" && (!!part.props.gait?.heels || !!part.props.gait?.bob?.mean)) pair(["ball"]);
    if (part.type === "footPlant" && part.props.target && readsStance(action, part)) visit(part.props.target);
    else if (part.type === "footwork") for (const step of part.props.steps) visit(step.target);
    else if (part.type === "support") {
      const { contacts, stances, selfContacts, ends } = part.props;
      for (const { effector, on } of selfContacts ?? []) {
        const name: string | undefined = supportSite(effector);
        if (name) names.add(name);
        if ("type" in on && on.type === "site") visit(on);
      }
      if (opensEntered(action, part)) entered();
      if (ends === "standing" && entryBase !== "standing") {
        // A rise from the floor may pass through any of these.
        names.add("seat");
        pair(["knee", "palm", ...SOLE]);
      }
      const crossing: boolean = crossedSurface(part) !== undefined;
      const all: readonly Pick<Base.ISupportContact<string>, "effector" | "target">[] = stances
        ? stances.flatMap((stance) => stance.contacts) : contacts;
      for (const { effector, target } of all) {
        const name: string | undefined = supportSite(effector, crossing);
        if (name) names.add(name);
        if (!target || !("type" in target)) continue;
        if (target.type !== "seat") visit(target);
        else for (const { side, type } of target.contacts ?? []) if (type === "handhold") own(side, ["grip"]);
      }
    }
  }
  return [...names];
}
