import { crossedSurface } from "../human-support/crossedSurface";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";

/**
 * Project only the prop declarations and prop-referencing action parts from a snapshot
 * so unrelated performer edits backdate `motion.propSites`.
 */
export function projectPropsInput(
  snapshot: IPerformanceSnapshot,
): projectPropsInput.ISlice {
  const pickups: { readonly entity: string; readonly site: string }[] = [];
  const taken: string[] = [];
  const physical: string[] = [];
  const weighed: string[] = [];
  let hasHeldSupport = false;
  for (const { parts } of snapshot.timing.humans ?? []) {
    for (const part of parts) {
      if (part.type === "gripOn" && part.props.take && part.props.target.type === "site" && part.props.target.entity) {
        taken.push(part.props.target.entity);
        if (!part.props.use && !part.props.freedom)
          pickups.push({ entity: part.props.target.entity, site: part.props.target.site });
      }
      const entity = part.type === "handClose" ? part.props.target.entity : crossedSurface(part);
      if (entity) physical.push(entity);
      if (part.type === "custodyPush" && part.props.resistance.type === "weight") weighed.push(part.props.carrier);
      if (part.type === "support") {
        for (const c of part.props.contacts ?? []) {
          if (c.effector.type === "held") {
            hasHeldSupport = true;
            physical.push(c.effector.prop);
          }
        }
      }
    }
  }
  return {
    selection: snapshot.selection,
    props: snapshot.props,
    ...(snapshot.round?.length ? { round: snapshot.round } : {}),
    pickups,
    ...(taken.length ? { taken: [...new Set(taken)].sort((a, b) => a < b ? -1 : a > b ? 1 : 0) } : {}),
    ...(weighed.length ? { weighed: [...new Set(weighed)].sort((a, b) => a < b ? -1 : a > b ? 1 : 0) } : {}),
    physical: [...new Set(physical)].sort((a, b) => a < b ? -1 : a > b ? 1 : 0),
    hasHeldSupport,
  };
}

export namespace projectPropsInput {
  export interface ISlice {
    readonly selection: IPerformanceSnapshot["selection"];
    readonly props: IPerformanceSnapshot["props"];
    readonly round?: readonly string[];
    readonly pickups: readonly { readonly entity: string; readonly site: string }[];
    readonly taken?: readonly string[];
    /** The carriers whose own mass a push reads. */
    readonly weighed?: readonly string[];
    readonly physical: readonly string[];
    readonly hasHeldSupport: boolean;
  }
}
