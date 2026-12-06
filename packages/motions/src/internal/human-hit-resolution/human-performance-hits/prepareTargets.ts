import { type IAutoMovieMotionHumanSegment, type AutoMovieHumanoidBone, type IAutoMovieVector3, IAutoMovieResolvedBones, type AutoMovieHumanoidRegion } from "@automovie/interface";
import { prepareHumanCollidersNearest } from "../../collider-distance/prepareHumanCollidersNearest";
import { prepareHumanPerformanceBones } from "../../human-performance-reading/prepareHumanPerformanceBones";
import { readHumanPerformancePerson } from "../../human-performance-reading/readHumanPerformancePerson";

import type { ITargetReaders } from "./ITargetReaders";
import type { ITarget } from "./ITarget";
import type { IRegions } from "./IRegions";
import { regionFrames } from "./regionFrames";
import { prepareNearestRegion } from "./prepareNearestRegion";
import type { IPersonResult } from "./IPersonResult";
import type { IContactTarget } from "./IContactTarget";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/** Prepare only the projections the hit sources request in this solve. */
export function prepareTargets(
  self: IHumanPerformanceState,
): ITargetReaders {
  const prepared: Map<string, ITarget> = new Map();
  function targetOf(subject: string): ITarget {
    const known: ITarget | undefined = prepared.get(subject);
    if (known !== undefined) return known;
    const { body }: IAutoMovieMotionHumanSegment.IPerson["performer"] =
      readHumanPerformancePerson(self, subject).performer;
    const frames: IRegions = regionFrames(body);
    const target: ITarget = {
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
      const target: ITarget = targetOf(subject);
      const { contact, nearest }: IContactTarget = (target.contact ??= {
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
      const target: ITarget = targetOf(subject);
      const regions: NonNullable<ITarget["regions"]> = (target.regions ??=
        prepareHumanPerformanceBones(self, subject, target.owners));
      return target.readRegion(regions(t), point);
    },
  };
}
