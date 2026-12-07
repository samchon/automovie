import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdSnapshot } from "../../physics/AutoMovieEngineXpbdSnapshot";
import type { IXpbdWorldBinding } from "../xpbd-world/IXpbdWorldBinding";

/** Identify unambiguous pre-versioned collider references. */
export function legacyContactIndices(
  state: AutoMovieEngineXpbdSnapshot.IState,
  world: IXpbdWorldBinding,
  colliders: ReadonlyMap<number, AutoMovieEngineXpbdCollider>,
): boolean {
  if (state.format !== undefined) return false;
  let indexed: boolean = true;
  let handled: boolean = true;
  let different: boolean = false;
  for (const { a, b } of state.contacts)
    for (const reference of [a, b]) {
      const index = world.colliders[reference];
      const handle = colliders.get(reference);
      indexed &&= index !== undefined;
      handled &&= handle !== undefined;
      different ||= index !== handle;
    }
  if (indexed && handled && different)
    throw new Error("Ambiguous legacy XPBD snapshot collider references");
  return indexed;
}
