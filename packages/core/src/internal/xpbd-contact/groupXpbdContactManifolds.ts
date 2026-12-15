import type { AutoMovieCoreXpbdWorld } from "../../physics/solver/AutoMovieCoreXpbdWorld";

/** Group responding points in canonical pair order, preserving point identity. */
export function groupXpbdContactManifolds(
  contacts: readonly AutoMovieCoreXpbdWorld.IContact[],
): AutoMovieCoreXpbdWorld.IContact[][] {
  const result: AutoMovieCoreXpbdWorld.IContact[][] = [];
  for (const contact of contacts) {
    if (contact.a.sensor || contact.b.sensor) continue;
    const last: AutoMovieCoreXpbdWorld.IContact[] | undefined =
      result[result.length - 1];
    if (last !== undefined && last[0]!.pair === contact.pair)
      last.push(contact);
    else result.push([contact]);
  }
  return result;
}
