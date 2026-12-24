import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { ILeadChange } from "./ILeadChange";
import type { IRelationLead } from "./IRelationLead";
import type { IRelationShare } from "./IRelationShare";
import type { IRelationShareRow } from "./IRelationShareRow";
import { frameBodies } from "./frameBodies";
import { nameLeadingLink } from "./nameLeadingLink";

/**
 * Settle who leads a body that several relations lead whole.
 *
 * Only those of the strongest rule count. Leaders on one link are one leader, and each
 * of them gives the whole place, because all of them move alike. Unlike ones share the
 * body: `over` tells how two of them follow each other, and without an answer all have
 * equal parts.
 *
 * A stated lead is never changed here.
 *
 * @param over How two leaders follow each other over the time in which both hold,
 *   or `null` when they do not follow each other.
 */
export function settleLeaders(
  staging: IAutoMovieResolvedStaging,
  leads: readonly IRelationLead[],
  over: (first: readonly number[], second: readonly number[]) => ILeadChange | null,
): readonly IRelationShareRow[] {
  const shares: Map<number, IRelationShare | null> = new Map<number, IRelationShare | null>(
    leads.map(({ relation, share }): readonly [number, IRelationShare | null] => [relation, share]),
  );
  const followers: Map<number, IRelationLead[]> = new Map<number, IRelationLead[]>();
  for (const lead of leads)
    for (const side of [0, 1] as const) {
      if (lead.share === null || lead.share === 1 - side) continue;
      const bodies: readonly number[] = frameBodies(staging.statements[lead.relation]!.frames[side]!);
      if (bodies.length !== 1) continue;
      const known: IRelationLead[] | undefined = followers.get(bodies[0]!);
      if (known) known.push(lead);
      else followers.set(bodies[0]!, [lead]);
    }
  for (const all of followers.values()) {
    const rule: number = Math.min(...all.map((lead): number => lead.rule));
    for (const lead of all) if (lead.rule > rule) shares.set(lead.relation, null);
    const links: Map<string, number[]> = new Map<string, number[]>();
    for (const lead of all) {
      if (lead.rule > rule || rule === 1) continue;
      const side: 0 | 1 = lead.share === 1 ? 0 : 1;
      const name: string = nameLeadingLink(staging.statements[lead.relation]!.frames[side]!) ?? `relation ${lead.relation}`;
      const known: number[] | undefined = links.get(name);
      if (known) known.push(lead.relation);
      else links.set(name, [lead.relation]);
    }
    if (links.size < 2) continue;
    const groups: readonly (readonly number[])[] = Array.from(links.values());
    const change: ILeadChange | null = groups.length === 2 ? over(groups[0]!, groups[1]!) : null;
    for (const group of groups)
      group.forEach((relation: number, index: number): void => {
        const whole: boolean = shares.get(relation) === 1;
        const part: number = 1 / groups.length;
        // Several relations on one link move alike, so the first of them speaks for all.
        shares.set(relation, index > 0 ? null : change
          ? { from: change.from, to: change.to, rises: (group === change.later) === whole }
          : whole ? part : 1 - part);
      });
  }
  return leads.map(({ relation }): IRelationShareRow => ({ relation, share: shares.get(relation) ?? null }));
}
