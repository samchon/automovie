import { AutoMovieGeometryRigidTransform as Rigid, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieResolvedBones, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IPerformanceCall } from "./IPerformanceCall";
import type { IPhaseRequest } from "./IPhaseRequest";
import { aimedSite } from "./aimedSite";
import { rigSite } from "./retainedRigs";

/** Project initial action targets once, before keying the phase clock. */
export function measureAimedSites(
  sequence: IPhaseRequest["sequence"],
  call: IPerformanceCall,
  start: number,
): IPhaseRequest["sequence"] {
  const targets = call.facts?.targets;
  if (!targets || call.ordinal !== 0) return sequence;
  let bones: IAutoMovieResolvedBones | undefined;
  let body: ReturnType<NonNullable<IPerformanceCall["bar"]>>;
  let root: IAutoMovieRigidTransform | undefined;
  let phases: IPhaseRequest["sequence"]["phases"][number][] | undefined;
  // An operation often returns along the same reach after its stroke.
  let previous: { target: typeof targets[number]; socket: string; reach: number } | undefined;
  for (const [i, phase] of sequence.phases.entries()) {
    const { length } = phase;
    if (typeof length === "number" || length.type !== "aimed") continue;
    const aim = aimedSite(length);
    if (!aim) continue;
    const target: typeof targets[number] | undefined =
      previous?.target.id === aim.entity && previous.target.site === aim.site
        ? previous.target : targets.find((item) => item.id === aim.entity && item.site === aim.site);
    if (!target || (!target.fixed && start !== 0)) continue;
    const width = typeof length.target === "number" ? length.target : target.aperture;
    if (width === undefined || (typeof length.target !== "number" && !(width > 0))) continue;
    if (previous?.target !== target || previous.socket !== aim.socket) {
      root ??= call.entry?.();
      body ??= call.bar?.();
      if (!root || !body?.rig.resolve || !body.rig.skeleton) break;
      bones ??= body.rig.resolve({ skeleton: body.rig.skeleton.id, root: null, joints: [...body.joints] });
      const source = rigSite(body.rig, bones, aim.socket);
      if (!source) continue;
      const reach: number = V.distance(Rigid.preparePoint(root)(source.position), target.frame.position);
      previous = { target, socket: aim.socket, reach };
    }
    phases ??= [...sequence.phases];
    phases[i] = { ...phase, length: { type: "aimed", reach: previous.reach, target: width } };
  }
  return phases ? { ...sequence, phases } : sequence;
}
