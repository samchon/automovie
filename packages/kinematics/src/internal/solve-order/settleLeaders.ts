import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { ILeadGroup } from "./ILeadGroup";
import type { ILeadPart } from "./ILeadPart";
import type { IRelationLead } from "./IRelationLead";
import type { IRelationShare } from "./IRelationShare";
import type { IRelationShareRow } from "./IRelationShareRow";
import { frameBodies } from "./frameBodies";
import { holdOf } from "./holdOf";
import { nameLeadingLink } from "./nameLeadingLink";

/**
 * Settle who leads a body that several relations lead whole.
 *
 * Only those of the strongest rule count. Leaders on one link are one leader, and each
 * of them gives the whole place, because all of them move alike. Unlike ones share the
 * body.
 *
 * A stated lead is never changed here.
 *
 * @param divide The part of each of several unlike leaders of one body, or `null` for one
 *   that never leads.
 */
export function settleLeaders(
  staging: IAutoMovieResolvedStaging,
  leads: readonly IRelationLead[],
  divide: (groups: readonly ILeadGroup[]) => readonly (ILeadPart | null)[],
): readonly IRelationShareRow[] {
  const shares: Map<number, IRelationShare | null> = new Map<number, IRelationShare | null>(
    leads.map(
      ({ relation, share }): readonly [number, IRelationShare | null] => [
        relation,
        share,
      ],
    ),
  );
  const followers: Map<number, IRelationLead[]> = new Map<number, IRelationLead[]>();
  for (const lead of leads)
    for (const side of [0, 1] as const) {
      if (lead.share === null || lead.share === 1 - side) continue;
      const bodies: readonly number[] = frameBodies(
        staging.statements[lead.relation]!.frames[side]!,
      );
      if (bodies.length !== 1) continue;
      const known: IRelationLead[] | undefined = followers.get(bodies[0]!);
      if (known) known.push(lead);
      else followers.set(bodies[0]!, [lead]);
    }
  for (const [body, all] of followers) {
    const hasWholeFrame: boolean = all.some(({ relation }) => {
      const resolved = staging.statements[relation]!;
      const held = holdOf(resolved, body);
      if (held === null) return false;
      const { links } = staging.bodies[body]!.rig;
      for (let at: number = held.link; at > 0; at = links[at]!.parent)
        if (links[at]!.count > 0) return false;
      return true;
    });
    const active: readonly IRelationLead[] = hasWholeFrame
      ? all.filter(({ relation }) => {
          const { statement } = staging.statements[relation]!;
          const isSurface: boolean =
            statement.type === "relation" && statement.meet === "surfaces";
          if (isSurface) shares.set(relation, null);
          return !isSurface;
        })
      : all;
    const rule: number = Math.min(...active.map((lead): number => lead.rule));
    for (const lead of active)
      if (lead.rule > rule) shares.set(lead.relation, null);
    const groups: { readonly relations: number[]; readonly link: string | null; readonly body: number }[] = [];
    for (const lead of active) {
      if (lead.rule > rule || rule === 1) continue;
      const side: 0 | 1 = lead.share === 1 ? 0 : 1;
      const link: string | null = nameLeadingLink(
        staging.statements[lead.relation]!.frames[side]!,
      );
      const known = link === null
        ? undefined
        : groups.find((one): boolean => one.link === link);
      if (known) known.relations.push(lead.relation);
      else groups.push({ relations: [lead.relation], link, body });
    }
    if (groups.length < 2) continue;
    for (const [at, part] of divide(groups).entries())
      groups[at]!.relations.forEach((relation: number, index: number): void => {
        const side: 0 | 1 = shares.get(relation) === 1 ? 0 : 1;
        // Several relations on one link move alike, so the first of them speaks for all.
        shares.set(relation, index > 0 || part === null ? null
          : part.gains !== null || part.yields !== null ? { ...part, side }
            : side === 0 ? part.part : 1 - part.part);
      });
  }
  return leads.map(
    ({ relation }): IRelationShareRow => ({
      relation,
      share: shares.get(relation) ?? null,
    }),
  );
}
