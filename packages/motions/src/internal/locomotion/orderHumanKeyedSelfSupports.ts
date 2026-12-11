import type { IHumanKeyedSelfSupport } from "./IHumanKeyedSelfSupport";
import { prepareHumanKeyedSupportContactParameter as parameter } from "./prepareHumanKeyedSupportContactParameter";

/** Lay each relative limb after the overlapping tracks that place its frame. */
export function orderHumanKeyedSelfSupports(
  contacts: readonly IHumanKeyedSelfSupport[],
): readonly IHumanKeyedSelfSupport[] {
  const ordered = new Set<IHumanKeyedSelfSupport>();
  const waiting = new Set<IHumanKeyedSelfSupport>();
  for (const contact of contacts) place(contact);
  return [...ordered];

  function place(contact: IHumanKeyedSelfSupport): void {
    if (ordered.has(contact)) return;
    const axis = `selfContacts[${contact.index}]`;
    if (waiting.has(contact))
      throw parameter(`${axis}.on.bone`, contact.on, "these relative limb goals form a dependency cycle", "anchor one of the linked limbs on a bone outside the cycle");
    waiting.add(contact);
    for (const other of contacts) {
      if (other === contact || other.start > contact.end || contact.start > other.end)
        continue;
      if (other.limb === contact.limb)
        throw parameter(axis, contact.limb, "the same limb has overlapping relative goals", "place the limb on one goal at a time");
      if (other.limb === contact.owner) place(other);
    }
    waiting.delete(contact);
    ordered.add(contact);
  }
}
