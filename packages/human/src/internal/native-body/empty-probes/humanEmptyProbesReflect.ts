import type { AutoMovieHumanEmptyProbes } from "../../../generation/anatomy/AutoMovieHumanEmptyProbes";

/**
 * A probe's twin across the median plane `z = 0`: its point reflected and its
 * name followed by `.mirror`.
 *
 * @param probe The stored side's probe.
 * @returns The twin's probe.
 */
export function humanEmptyProbesReflect(
  probe: AutoMovieHumanEmptyProbes.IProbe,
): AutoMovieHumanEmptyProbes.IProbe {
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
