import type { IMotionAccess } from "./IMotionAccess";
import type { IMotionBoundResources } from "./IMotionBoundResources";
import type { IMotionObservation } from "./IMotionObservation";
import type { IMotionResources } from "./IMotionResources";

/**
 * Bind only facts the executed owner already has. Never resolve a live
 * operand for a witness. The owner returns null for an inactive guard.
 * Complete evidence alone does not authorize eliminating ordered effects.
 */
export function bindMotionResources(
  resources: IMotionResources,
  observe: (access: IMotionAccess) => IMotionObservation | null | undefined,
): IMotionBoundResources {
  let conservative: boolean = resources.order === "barrier";
  function bind(access: IMotionAccess): IMotionObservation | null | undefined {
    const observation: IMotionObservation | null | undefined = observe(access);
    if (observation === undefined ||
        (observation === null &&
          (!("guard" in
          access) ||
          access.guard === undefined)))
      conservative = true;
    if (access.type === "channel") {
      if (observation?.interval === undefined) conservative = true;
      if (access.channel.type !== "scalar" && !observation?.frames?.length)
        conservative = true;
      if ((access.channel.type === "rotation" ||
        access.channel.type === "transform") &&
        !observation?.destination?.length) conservative = true;
    }
    if (access.type !== "channel" && access.unit === "rigid-transform" && observation !== null &&
      (!observation?.interval ||
        !observation.channel ||
        !observation.frames?.length ||
        !observation.destination?.length))
      conservative = true;
    if (!observation) return observation;
    return {
      ...observation,
      ...(observation.channel && { channel: { ...observation.channel } }),
      ...(observation.interval && { interval: { ...observation.interval } }),
      ...(observation.frames && { frames: observation.frames.map((
        [id, version],
      ) => [id, version] as const) }),
      ...(observation.destination && { destination: observation.destination.map((
        [id, version],
      ) => [id, version] as const) }),
    };
  }
  // Static signatures can be cached across runs. The observer receives no
  // references into an owned channel or the next invocation's descriptors.
  function project(access: IMotionAccess): IMotionAccess {
    if ((access.type === "input" || access.type === "slot") && access.guard)
      return { ...access, guard: { ...access.guard } };
    return access.type === "channel"
      ? { ...access, channel: { ...access.channel } }
      : { ...access };
  }
  const reads: readonly (IMotionObservation | null | undefined)[] = resources.reads.map(
    bind,
  );
  const writes: readonly (IMotionObservation | null | undefined)[] = resources.writes.map(
    bind,
  );
  return {
    resources: {
      order: resources.order,
      effects: [...resources.effects],
      reads: resources.reads.map(project),
      writes: resources.writes.map(project),
    },
    reads,
    writes,
    conservative,
  };
}
