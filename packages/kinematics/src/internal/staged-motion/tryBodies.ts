import type { IAutoMovieResolvedRig, IAutoMovieStagingResult } from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPlayback } from "./IPlayback";

/**
 * Ask once at rest what every reading asks of each computed body, because a reading has no
 * way to refuse.
 *
 * @returns The first refusal, or `null` when every body answers.
 */
export function tryBodies({ motion, coordinates, wants }: IPlayback): Extract<IAutoMovieStagingResult<unknown>, { readonly success: false }> | null {
  const root = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const tried: Map<IAutoMovieResolvedRig, Set<boolean>> = new Map();
  for (const [number, { rig }] of motion.bodies.entries()) {
    if (!coordinates[number]) continue;
    const mass: boolean = wants[number]!.mass === true;
    const known: Set<boolean> = tried.get(rig) ?? new Set();
    tried.set(rig, known);
    if (known.has(mass)) continue;
    known.add(mass);
    const values: Float64Array = Float64Array.from(rig.coordinates, (one) => one.rest);
    const swept = AutoMovieKinematicsTreeSweep.sweep({ rig, want: { mass }, pose: { body: number, root, values, velocity: null, rates: null } });
    if (!swept.success) return swept;
  }
  return null;
}
