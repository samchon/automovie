import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersNearest } from "../../collider-distance/prepareHumanCollidersNearest";
import { prepareHumanPerformanceBones } from "../../human-performance-reading/prepareHumanPerformanceBones";
import { readHumanPerformancePerson } from "../../human-performance-reading/readHumanPerformancePerson";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IRegions } from "./IRegions";
import type { ITarget } from "./ITarget";
import type { ITargetDemand } from "./ITargetDemand";
import type { ITargetReaders } from "./ITargetReaders";
import type { IPersonResult } from "./IPersonResult";
import { prepareNearestRegion } from "./prepareNearestRegion";
import { regionFrames } from "./regionFrames";

/**
 * Prepare only the target bone and collider projections reached by this solve,
 * once before any hit is sampled.
 *
 * Follows Blender's dependency graph preparation (`blender/blender@2cf106e2`,
 * GPL-2.0-or-later, `source/blender/depsgraph/intern/eval/deg_eval_flush.cc`,
 * `deg_graph_flush_updates`) and ozz-animation's bounded joint projection
 * (`guillaumeblanc/ozz-animation@744eb9d`, MIT,
 * `src/animation/runtime/local_to_model_job.cc`, `LocalToModelJob::Run`):
 * unreached performers bind no bone or collider readers, and reads mutate no
 * state.
 */
export function prepareTargets(
  self: IHumanPerformanceState,
  demand: ITargetDemand,
): ITargetReaders {
  const subjects: Set<string> = new Set<string>([
    ...demand.contacts,
    ...demand.regions,
  ]);
  const prepared: Map<string, ITarget> = new Map<string, ITarget>();
  for (const subject of subjects) {
    const { body }: IAutoMovieMotionHumanSegment.IPerson["performer"] =
      readHumanPerformancePerson(self, subject).performer;
    const frames: IRegions = regionFrames(body);
    const owners: readonly AutoMovieHumanoidBone[] = frames.map(
      ([, frame]): AutoMovieHumanoidBone => frame.bone,
    );
    const readRegion: ReturnType<typeof prepareNearestRegion> =
      prepareNearestRegion(frames);
    const contact: ITarget["contact"] = demand.contacts.has(subject)
      ? {
          contact: prepareHumanPerformanceBones(self, subject, [
            ...body.colliders.bones,
            ...owners,
          ]),
          nearest: prepareHumanCollidersNearest(body),
        }
      : undefined;
    const regions: ITarget["regions"] = demand.regions.has(subject)
      ? prepareHumanPerformanceBones(self, subject, owners)
      : undefined;
    prepared.set(subject, {
      readRegion,
      ...(contact === undefined ? {} : { contact }),
      ...(regions === undefined ? {} : { regions }),
    });
  }
  return {
    nearest: (
      subject: string,
      t: number,
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
    ): IPersonResult => {
      const target: ITarget = prepared.get(subject)!;
      const { contact, nearest } = target.contact!;
      const bones: IAutoMovieResolvedBones = contact(t);
      const near = nearest(bones)(a, b);
      const region: AutoMovieHumanoidRegion | undefined = target.readRegion(
        bones,
        near.point,
      );
      return { ...near, ...(region === undefined ? {} : { region }) };
    },
    region: (
      subject: string,
      t: number,
      point: IAutoMovieVector3,
    ): AutoMovieHumanoidRegion | undefined => {
      const target: ITarget = prepared.get(subject)!;
      return target.readRegion(target.regions!(t), point);
    },
  };
}
