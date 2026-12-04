import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { CarrierBones } from "../CarrierBones";
import type { IPropDemand } from "./IPropDemand";
import type { IPropSample } from "./IPropSample";
import type { ISiteSample } from "./ISiteSample";
import type { Prop } from "../Prop";
import { prepareDisplayTravel } from "./prepareDisplayTravel";

type DisplayedProp = IAutoMovieMotionHumanPerformance.IDisplayedProp;

interface IDisplayPropReader {
  sample(
    time: number,
    contactFrame: boolean,
    contactSites: readonly boolean[] | undefined,
    carrierBones: CarrierBones | undefined,
  ): IPropSample;
  project(sample: IPropSample): DisplayedProp;
}

function prepareIndependentPropFrame({ prop, tethered, grips, driven }: Prop): (
  time: number,
) => boolean {
  if (tethered.length !== 0) return (): boolean => false;
  if (prop.motion !== undefined || (grips?.length ?? 0) === 0)
    return (): boolean => true;
  // During a root path the producer reads the drive before consulting custody.
  return (time): boolean => time < (driven?.at(time)?.end ?? -Infinity);
}

/** Bind a prop's display frame, travel and material sites for its demanded reads. */
export function prepareDisplayProp(demand: IPropDemand): IDisplayPropReader {
  const { prop }: Prop = demand.state;
  const readFrame: Prop["frame"] =
    demand.state.display?.frame ?? demand.state.frame;
  const independent: (time: number) => boolean = prepareIndependentPropFrame(
    demand.state,
  );
  const named: readonly number[] = demand.requestedSites ?? [];
  const requestedByDisplay: boolean[] = [];
  for (const index of named) requestedByDisplay[index] = true;
  const travelAt: Prop["travel"] = demand.state.travel;
  const degrees = demand.travel
    ? prepareDisplayTravel(demand.state)
    : undefined;
  const base: boolean = demand.frame || named.length > 0;
  return {
    sample(time, contactFrame, contactSites, carrierBones): IPropSample {
      const hasContactFrame: boolean = contactFrame && independent(time);
      const requested: readonly number[] =
        !hasContactFrame || contactSites === undefined
          ? named
          : demand.sites.flatMap((_, index): number[] =>
              requestedByDisplay[index] || contactSites[index] ? [index] : [],
            );
      const frame: IAutoMovieRigidTransform | undefined =
        base || hasContactFrame
          ? readFrame(time, undefined, undefined, carrierBones)
          : undefined;
      const needsTravel: boolean = requested.some(
        (index) => demand.sites[index]!.needsTravel,
      );
      const travel: Record<string, number> | undefined =
        demand.travel || needsTravel ? travelAt(time) : undefined;
      const sites: ISiteSample[] = [];
      const pending: number[] = [];
      for (const index of requested) {
        const site: ISiteSample | undefined = demand.sites[index]!.early(
          time,
          frame!,
          travel,
        );
        if (site === undefined) pending.push(index);
        else sites[index] = site;
      }
      if (pending.length > 0) {
        const material = (
          prop.poseAt?.(time, travel ?? {}) ??
          (travel === undefined ? undefined : prop.articulate?.(travel))
        )?.affordances;
        for (const index of pending)
          sites[index] = demand.sites[index]!.material(frame!, material);
      }
      const state: readonly number[] | undefined = degrees?.(travel);
      return {
        sites,
        hasContactFrame,
        ...(frame === undefined ? {} : { frame }),
        ...(state === undefined ? {} : { state }),
      };
    },
    project(sample): DisplayedProp {
      return {
        subject: prop.subject,
        ...(demand.frame ? { frame: sample.frame! } : {}),
        ...(demand.requestedSites === undefined
          ? {}
          : {
              sites: named.map((index) => sample.sites[index]!.frame),
            }),
        ...(demand.travel ? { state: sample.state! } : {}),
      };
    },
  };
}
