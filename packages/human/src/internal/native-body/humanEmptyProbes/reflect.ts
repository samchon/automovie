import type { IProbe } from "./IProbe";

export function reflect(probe: IProbe): IProbe {
  const name: string = `${probe.name}.mirror`;
  const derivation: string = `the reflection in the median plane of ${probe.name}, ${probe.derivation}`;
  return probe.type === "placed"
    ? {
        type: "placed",
        name,
        derivation,
        point: [probe.point[0], probe.point[1], -probe.point[2]],
      }
    : { type: "unplaced", name, derivation, reason: probe.reason };
}
