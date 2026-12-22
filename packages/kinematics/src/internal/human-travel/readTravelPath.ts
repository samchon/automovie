import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGaitContact } from "../human-gait/IGaitContact";
import type { IGaitKnot } from "../human-gait/IGaitKnot";
import type { IGaitMotion } from "../human-gait/IGaitMotion";
import { prepareGuide } from "../human-gait/prepareGuide";

/**
 * The path of a performer over the routes that are not over at a second.
 *
 * Its knots lie at every lift and landing, between which a gait goes on evenly.
 *
 * @param opens The film second from which the knots count.
 * @returns No knot for one who stands from that second on.
 */
export function readTravelPath(
  actions: readonly Pick<IHumanAction, "row" | "travel" | "travelOffset">[], opens: number,
): IGaitKnot[] {
  const knots: IGaitKnot[] = [];
  for (const { row, travel, travelOffset = 0 } of actions) {
    const from: number = row.entry + travelOffset - opens;
    if (!travel || row.interval.end <= opens || from + travel.seconds <= 0) continue;
    for (const { start, plan } of travel.plans) {
      const guide: (second: number) => IGaitMotion = prepareGuide(plan.guide);
      for (const second of new Set([0, ...plan.contacts.flatMap((contact: IGaitContact): number[] => [contact.start, contact.end]), plan.seconds])) {
        const { position, heading }: IGaitMotion = guide(second);
        knots.push({ second: from + (start + second), position, heading });
      }
    }
  }
  knots.sort((a: IGaitKnot, b: IGaitKnot): number => a.second - b.second);
  // Two plans meet at one second, where the later one holds.
  return knots.filter((knot: IGaitKnot, k: number): boolean => knots[k + 1]?.second !== knot.second);
}
