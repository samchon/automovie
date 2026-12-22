import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { resolveFrame } from "../human-action/resolveFrame";
import { motionFailure } from "../motion/motionFailure";
import type { bodyAtEntry } from "./bodyAtEntry";
import type { IAimedPoint } from "./IAimedPoint";
import type { IPerformanceCall } from "./IPerformanceCall";
import type { IRig } from "./retainedRigs";

/**
 * Place a composed target as an action opens, by the law that playback reads it by.
 *
 * @param point What is placed.
 * @param performer Whose place it is.
 * @param call The action, which knows the measured bodies.
 * @param props Where a site or the root of a prop is, undefined where nobody can say.
 * @param body The entered body of the performer. It is read only where the target names it.
 */
export function composedAtEntry(
  point: IAimedPoint.IComposed,
  performer: string,
  call: IPerformanceCall,
  props: (entity: string, site?: string) => Frame | undefined,
  body: () => bodyAtEntry.IBody | undefined,
): Frame | undefined {
  const own: bodyAtEntry.IBody | undefined = point.bodied ? body() : undefined;
  if (point.bodied && !own) return undefined;
  const rigs = new Map<string, IRig>();
  for (const id of [performer, ...point.measures.map(({ person }) => person ?? performer)]) {
    const rig: IRig | undefined = (id === call.performer ? call.bar?.() : call.performerBar?.(id))?.rig;
    if (rig) rigs.set(id, rig);
  }
  // A target that names no body never reads this root.
  const root: Frame = own?.root ?? { position: V.create(), rotation: Q.identity() };
  const placed = resolveFrame({ id: performer, root, bones: own?.bones ?? null, frames: [] }, point.target, (id, site) => {
    const frame: Frame | undefined = id === performer && site !== undefined ? own?.site(site) : props(id, site);
    return frame ? { success: true, value: frame } : motionFailure("motion.phase", "reference", id,
      "a place known at the entry", "Nobody can say where this is before the bodies are solved.");
  }, rigs);
  return placed.success ? placed.value : undefined;
}
