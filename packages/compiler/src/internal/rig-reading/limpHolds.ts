import type { IModelSource } from "./IModelSource";
import type { IRigFinding } from "./IRigFinding";
import { limpParts } from "./limpParts";
import { rigLosses } from "./rigLosses";

/**
 * Name each limp part that is held at a contact on another limp part, with those contacts.
 *
 * Only a link holds a loose part in a rig. A place on a limp part moves with it, so such a
 * hold is not carried as it was stated.
 *
 * @param limp The parts that left their links as loose ones or with them.
 */
export function limpHolds(
  source: Pick<IModelSource, "contacts" | "features" | "statedRig" | "yields">,
  limp: ReadonlySet<string>,
): readonly IRigFinding[] {
  const carriers: ReadonlyMap<string, string> = new Map(
    source.contacts.map((contact) => [contact.id, contact.part]),
  );
  const stated: ReadonlySet<string> = new Set(
    (source.statedRig?.loose ?? []).map((part) => part.id),
  );
  return rigLosses([...limpParts(source, "sheet"), ...limpParts(source, "cord")].flatMap(
    (
      { id, parts, give },
    ): readonly (readonly [name: string, reason: string])[] => {
      if (stated.has(id) || !parts.some((part) => limp.has(part))) return [];
      const own: ReadonlySet<string> = new Set([...parts, ...(give.carries ?? [])]);
      const lost: readonly string[] = give.held.filter((contact) => {
        const part: string | undefined = carriers.get(contact);
        return part !== undefined && limp.has(part) && !own.has(part);
      });
      return lost.length === 0 ? [] : [[
        id,
        `It is held at ${lost.join(", ")} on another limp part, which cannot hold it. A cord is free where such a place lies on a sheet. Any other hold stays where that place is at rest.`,
      ]];
    },
  ));
}
