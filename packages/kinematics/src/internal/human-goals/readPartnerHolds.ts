import type {
  AutoMovieHumanoidRegion,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import { effectorSite } from "./effectorSite";
import { handSite } from "./handSite";
import type { IGoalContext } from "./IGoalContext";
import type { IPartnerHold } from "./IPartnerHold";

/**
 * Read every touch that a link declares, with its two measured surfaces.
 *
 * A touch closes and opens where it says, else with its link. The way to it
 * takes the phase before it and the way back the phase after it, so a touch in
 * the middle of an act leaves the limb to what comes before. A leader who names
 * a delay answers the touch by that much later.
 *
 * @param actions Every action of the scene, among which a partner is looked for.
 */
export function readPartnerHolds(
  context: IGoalContext,
  { row, parts }: IHumanAction,
  actions: readonly IHumanAction[],
): IAutoMovieResult<IPartnerHold[], IAutoMovieCompilerFinding, null> {
  const holds: IPartnerHold[] = [];
  for (const part of parts) {
    if (part.type !== "meetingLink") continue;
    const { partner, role, anchor, delay } = part.props;
    const own = context.rigs.get(row.performer);
    const other = context.rigs.get(partner);
    const fail = (kind: "service" | "reference" | "timing", index: number | null, field: string, reason: string) =>
      motionFailure("motion.link", kind, partner, "a touch between two measured surfaces of two performers", reason,
        [row.action, ...index === null ? [] : ["holds", String(index)], field]);
    if (!own || !other || !context.actors.has(partner) || partner === row.performer)
      return fail("reference", null, "partner", "The partner is no other performer of the scene.");
    if (!part.props.holds.length) return fail("reference", null, "holds", "The link names no touch.");
    if (anchor !== undefined && !actions.some((item) => item.row.performer === partner && item.row.action === anchor))
      return fail("reference", null, "anchor", "The partner does not play the action that the link names.");
    const seconds = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
    for (const [index, hold] of part.props.holds.entries()) {
      const { effector, on, kind } = hold;
      const named: string | undefined = effectorSite(effector);
      // Fingers close round a body part with the palm on its skin.
      const surface: string | undefined = effector.type === "hand" && kind === "grip" ? handSite(effector.side) : named;
      const site = surface === undefined ? undefined : own.sites.get(surface);
      const under = on.entity !== undefined && on.entity !== partner ? undefined : other.sites.get(on.site);
      if (!site || !surface) return fail("reference", index, "effector", "The touching part has no measured surface.");
      if (!under) return fail("reference", index, "on", "The partner has no such measured surface.");
      if (on.along) return fail("service", index, "on", "A place along a body surface needs a law of its own.");
      if (kind === "grip" && effector.type !== "hand") return fail("service", index, "kind", "Only a hand can grip.");
      const closes: number | undefined = seconds.get(hold.start ?? part.props.start);
      const opens: string | undefined = hold.end ?? part.props.end;
      const departure: number | undefined = opens === undefined ? row.interval.end : seconds.get(opens);
      if (closes === undefined || departure === undefined)
        return fail("timing", index, "start", "The touch names an instant that its act does not have.");
      const arrival: number = closes + (role === "lead" ? delay ?? 0 : 0);
      if (arrival >= departure) return fail("timing", index, "end",
        `The touch opens ${arrival - departure} seconds before it closes.`);
      const times: readonly number[] = [...seconds.values()];
      holds.push({
        row, hold, role, partner, own: site, on: under,
        region: surface as AutoMovieHumanoidRegion, hand: effector.type === "hand" ? effector.side : null,
        begin: Math.max(row.entry, ...times.filter((time) => time < arrival)), arrival,
        departure: Math.min(departure, row.interval.end),
        end: Math.min(row.interval.end, ...times.filter((time) => time > departure)),
      });
    }
  }
  return { success: true, value: holds };
}
