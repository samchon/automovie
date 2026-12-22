import type { IWearTie } from "../human-dressing/IWearTie";
import type { IBodyActor } from "./IBodyActor";
import type { IBodyMember } from "./IBodyMember";
import type { IBodyTether } from "./IBodyTether";
import { prepareBody } from "./prepareBody";
import { prepareBodyCarriers } from "./prepareBodyCarriers";
import { prepareBodyDemand } from "./prepareBodyDemand";
import { prepareBodyMove } from "./prepareBodyMove";

/**
 * Prepare the measured bodies among some members, with what ties and carries them.
 *
 * Both the search and the reader of its result need them. No instant of a
 * reference is read here, so a solution that is known already is shown without
 * any part of the search.
 *
 * @param props.end The end of the motion.
 */
export function prepareBodyActors({ members, end, ties }: {
  readonly members: readonly IBodyMember[];
  readonly end: number;
  readonly ties: readonly IWearTie[];
}): {
  readonly actors: readonly IBodyActor[];
  readonly ties: readonly IBodyTether[];
  readonly carriers: ReturnType<typeof prepareBodyCarriers>;
} {
  const actors: readonly IBodyActor[] = members.flatMap((member, m) => {
    const material = member.material();
    if (!material) return [];
    const { rig, contacts, supports, added } = member;
    const tools = prepareBody(rig.skeleton!, material.segments);
    return [{ member, m, tools, move: prepareBodyMove(rig, tools),
      demand: prepareBodyDemand({ rig, body: tools, contacts, soles: material.soles, terminal: end, supports, added }) }];
  });
  const order: ReadonlyMap<string, number> = new Map(actors.map(({ member: { id } }, a) => [id, a]));
  return {
    actors,
    ties: ties.flatMap((tie) => {
      const a = order.get(tie.from.performer), b = order.get(tie.to.performer);
      return a === undefined || b === undefined ? [] : [{ ...tie, ends: [a, b] as const }];
    }),
    carriers: prepareBodyCarriers(actors.map(({ member: { id }, tools: { body: { count } } }) => ({ id, count }))),
  };
}
