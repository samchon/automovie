import { AutoMovieCoreEntity, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IMotionEntityDemand } from "./IMotionEntityDemand";
import type { IMotionPoseProjection } from "./IMotionPoseProjection";
import type { IMotionDemand } from "./demand/IMotionDemand";
import type { IMotionDemandProjection } from "./demand/IMotionDemandProjection";

/**
 * Select a producer stage by walking the requested world frame's ancestors.
 * A scalar travel can follow a channel outside that path. Such paths and
 * segment surfaces stay on the complete reader. Derivatives retain their
 * original law and can reuse only the exact frames they request.
 */
export function prepareMotionEntityDemand(
  demand: IMotionDemand,
  projection: IMotionPoseProjection,
): IMotionEntityDemand {
  type Read = IAutoMovieMotionEntityReader["root"];
  const { plan }: IMotionPoseProjection = projection;
  const root: IMotionDemandProjection<IAutoMovieRigidTransform> =
    demand.sample({ type: "snapshot", read: readRoot, copy });
  let prepared: IAutoMovieMotionEntityReader | undefined;
  let links: Map<string, Read> | undefined;
  let sites: Map<string, Read> | undefined;
  let active: boolean = true;
  return {
    root: root.read,
    reader(): IAutoMovieMotionEntityReader {
      prepared ??= prepare();
      return prepared;
    },
    close(): void {
      active = false;
      links = undefined;
      sites = undefined;
      prepared = undefined;
    },
  };

  function readRoot(time: number): IAutoMovieRigidTransform {
    return plan.root?.(time) ?? plan.pose(time).root;
  }

  function copy(value: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
    return {
      position: AutoMovieCoreVector3.copy(value.position),
      rotation: AutoMovieCoreQuaternion.copy(value.rotation),
    };
  }

  function supports(target: string | undefined): boolean {
    if (target === undefined) return false;
    const bones: IAutoMovieMotionEntityPlan["entity"]["rig"]["bones"] = plan.entity.rig.bones;
    let link: string | null = target;
    for (let depth: number = 0; depth < bones.length; ++depth) {
      for (const omitted of projection.omitted)
        if (omitted.includes(link)) return false;
      const bone: IAutoMovieArticulatedRig.IBone<string> | undefined = bones.find(
        (candidate: IAutoMovieArticulatedRig.IBone<string>): boolean => candidate.bone === link,
      );
      if (bone === undefined || (bone.joint.type !== "fixed" && bone.joint.type !== "spherical"))
        return false;
      if (bone.parent === null) return true;
      link = bone.parent;
    }
    return false;
  }

  function prepare(): IAutoMovieMotionEntityReader {
    const partial: IAutoMovieMotionEntityReader = AutoMovieCoreEntity.prepareReader({
      ...plan,
      root: root.read,
      pose(time: number): IAutoMovieMotionPose {
        const sample: IAutoMovieMotionPose = projection.pose(time);
        root.offer(time, sample.root);
        return sample;
      },
      rate: (time: number): IAutoMovieMotionFrameSample | null => plan.rate(time),
    });
    let complete: IAutoMovieMotionEntityReader | undefined;
    function full(): IAutoMovieMotionEntityReader {
      complete ??= AutoMovieCoreEntity.prepareReader(plan);
      return complete;
    }
    function channel(role: "link" | "site"): (name: string) => Read {
      return (name: string): Read => {
        const frames: Map<string, Read> | undefined = role === "link" ? links : sites;
        const known: Read | undefined = frames?.get(name);
        if (known !== undefined) return known;
        const link: string | undefined = role === "link" ? name : plan.entity.sites.find(
          (site: (typeof plan.entity.sites)[number]): boolean => site.id === name,
        )?.link;
        const source: IAutoMovieMotionEntityReader = supports(link) ? partial : full();
        const frame: Read = demand.sample({ type: "snapshot", read: source[role](name), copy }).read;
        if (active) {
          if (role === "link") (links ??= new Map()).set(name, frame);
          else (sites ??= new Map()).set(name, frame);
        }
        return frame;
      };
    }
    return {
      ...partial,
      site: channel("site"),
      link: channel("link"),
      segment: (...args: Parameters<IAutoMovieMotionEntityReader["segment"]>): Read =>
        full().segment(...args),
    };
  }
}
