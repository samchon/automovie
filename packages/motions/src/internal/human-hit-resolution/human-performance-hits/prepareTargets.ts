import { type IAutoMovieMotionHumanSegment, type AutoMovieHumanoidBone, type IAutoMovieVector3, IAutoMovieResolvedBones, type AutoMovieHumanoidRegion } from "@automovie/interface";
import { prepareHumanCollidersNearest } from "../../collider-distance/prepareHumanCollidersNearest";
import { prepareHumanPerformanceBones } from "../../human-performance-reading/prepareHumanPerformanceBones";
import { readHumanPerformancePerson } from "../../human-performance-reading/readHumanPerformancePerson";

import type { ITargetReaders as IHumanPerformanceHitsTargetReaders } from "./ITargetReaders";
import type { ITarget as IHumanPerformanceHitsTarget } from "./ITarget";
import type { IRegions as IHumanPerformanceHitsRegions } from "./IRegions";
import { regionFrames as humanPerformanceHitsRegionFrames } from "./regionFrames";
import { prepareNearestRegion } from "./prepareNearestRegion";
import type { IPersonResult } from "./IPersonResult";
import type { IContactTarget as IHumanPerformanceHitsContactTarget } from "./IContactTarget";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/** Prepare only the projections the hit sources request in this solve. */
export function prepareTargets(
  self: IHumanPerformanceState,
): IHumanPerformanceHitsTargetReaders {
  const prepared: Map<string, IHumanPerformanceHitsTarget> = new Map();
  function targetOf(subject: string): IHumanPerformanceHitsTarget {
    const known: IHumanPerformanceHitsTarget | undefined = prepared.get(subject);
    if (known !== undefined) return known;
    const { body }: IAutoMovieMotionHumanSegment.IPerson["performer"] =
      readHumanPerformancePerson(self, subject).performer;
    const frames: IHumanPerformanceHitsRegions = humanPerformanceHitsRegionFrames(body);
    const target: IHumanPerformanceHitsTarget = {
      body,
      owners: frames.map(([, frame]): AutoMovieHumanoidBone => frame.bone),
      readRegion: prepareNearestRegion(frames),
    };
    prepared.set(subject, target);
    return target;
  }
  return {
    nearest: (
      subject: string,
      t: number,
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
    ): IPersonResult => {
      const target: IHumanPerformanceHitsTarget = targetOf(subject);
      const { contact, nearest }: IHumanPerformanceHitsContactTarget = (target.contact ??= {
        contact: prepareHumanPerformanceBones(self, subject, [
          ...target.body.colliders.bones,
          ...target.owners,
        ]),
        nearest: prepareHumanCollidersNearest(target.body),
      });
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
      const target: IHumanPerformanceHitsTarget = targetOf(subject);
      const regions: NonNullable<IHumanPerformanceHitsTarget["regions"]> = (target.regions ??=
        prepareHumanPerformanceBones(self, subject, target.owners));
      return target.readRegion(regions(t), point);
    },
  };
}
