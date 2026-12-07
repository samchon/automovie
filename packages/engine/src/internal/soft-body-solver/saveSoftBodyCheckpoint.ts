import type { ISoftBodyCheckpoint } from "./ISoftBodyCheckpoint";
import type { ISoftBodyTethered } from "./ISoftBodyTethered";

/**
 * Save an integration's state before a step into its one checkpoint.
 *
 * Like MuJoCo `da8449a12f4c`, `src/engine/engine_support.c` (`mj_getState`,
 * l.213-255), the state is copied into storage the integration owns: the
 * first save allocates the checkpoint, and every later save overwrites the
 * same buffers in place and returns them.
 */
export function saveSoftBodyCheckpoint(
  checkpoint: ISoftBodyCheckpoint | undefined,
  buffers: Pick<
    ISoftBodyCheckpoint,
    "position" | "velocity" | "carried" | "inverseMass" | "free"
  >,
  external: ReadonlySet<number>,
  contacts: number,
  tethered: ISoftBodyTethered | null,
): ISoftBodyCheckpoint {
  if (checkpoint === undefined)
    return {
      position: buffers.position.slice(),
      velocity: buffers.velocity.slice(),
      carried: buffers.carried.slice(),
      inverseMass: buffers.inverseMass.slice(),
      free: buffers.free.slice(),
      external: Array.from(external),
      contacts,
      tethered,
    };
  checkpoint.position.set(buffers.position);
  checkpoint.velocity.set(buffers.velocity);
  checkpoint.carried.set(buffers.carried);
  checkpoint.inverseMass.set(buffers.inverseMass);
  checkpoint.free.set(buffers.free);
  checkpoint.external.length = 0;
  for (const particle of external) checkpoint.external.push(particle);
  checkpoint.contacts = contacts;
  checkpoint.tethered = tethered;
  return checkpoint;
}
