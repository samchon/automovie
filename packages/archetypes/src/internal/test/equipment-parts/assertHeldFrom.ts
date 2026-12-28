import assert from "node:assert/strict";

import type { IPartFixture } from "../archetypes/IPartFixture";

type Values = Readonly<Record<string, number>>;

/**
 * Check that a control stays where a lock holds it, and moves once the lock is free.
 *
 * @param fixture The opened objects.
 * @param id The object.
 * @param held The other controls while the lock is shut, one set for each way to shut it.
 * @param free The same controls once it is free.
 * @param to The control with a value that it can take.
 */
export function assertHeldFrom(
  { compiler }: Pick<IPartFixture, "compiler">,
  id: string,
  held: readonly Values[],
  free: Values,
  to: Values,
): void {
  for (const from of [...held, free]) {
    const prepared = compiler.parts.prepare(id, {
      ports: [],
      controls: Object.keys({ ...from, ...to }),
    });
    assert.ok(prepared.success, `${id} has no such control`);
    const { success } = prepared.value.pose({ ...from, ...to }, from);
    prepared.value.close();
    assert.equal(success, from === free, `${id} from ${JSON.stringify(from)}`);
  }
}
