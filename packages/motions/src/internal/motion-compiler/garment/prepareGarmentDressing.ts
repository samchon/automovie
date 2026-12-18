import {
  AutoMovieCoreFilmTolerance as tolerance,
  AutoMovieCoreVector3 as v,
} from "@automovie/core";
import type {
  IAutoMovieGarmentRim,
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieMotionGarmentDressing as Dressing } from "../../../garment/AutoMovieMotionGarmentDressing";
import { checkGarmentPassage } from "./checkGarmentPassage";
import { dressingFailure } from "./dressingFailure";

/**
 * Check a garment's material custody from hanger to grip to wearer and back,
 * and both cuff passages, at every key before publishing it.
 *
 * @param params The material history, its supports in order and its passages.
 * @returns The custody reader over the admitted interval, or the first finding.
 */
export function prepareGarmentDressing(
  params: Dressing.IParams,
): IAutoMovieResult<Dressing.IPrepared, IAutoMovieMotionError, null> {
  const { item, material: materialId, times, passages, topology, read }: Dressing.IParams = params;
  const supports: Dressing.ISupport[] = params.supports.map(
    (source: Dressing.ISupport): Dressing.ISupport => ({
      owner: source.owner,
      start: source.start,
      end: source.end,
      particle: source.particle,
      read: source.read.bind(source),
    }),
  );
  const count: number = topology.masses.length;
  if (
    !item.trim() ||
    !materialId.trim() ||
    !count ||
    times.length < 2 ||
    times[0] !== 0 ||
    times.some(
      (t: number, i: number): boolean => !Number.isFinite(t) || (i > 0 && t <= times[i - 1]!),
    )
  )
    return dressingFailure("history", times, "Supply one item and an increasing material clock from zero.");
  const end: number = times.at(-1)!;
  const order: Dressing.Owner[] = ["hanger", "grip", "wearer", "grip", "hanger"];
  if (supports.length !== order.length || supports[0]!.start !== 0 || supports.at(-1)!.end !== end)
    return dressingFailure("supports", supports, "Cover the entire dressing and removal history.");
  const keys: Set<number> = new Set(times);
  for (const [i, support] of supports.entries()) {
    const prior: Dressing.ISupport | undefined = supports[i - 1];
    if (
      support.owner !== order[i] ||
      !(support.start >= 0 && support.end > support.start && support.end <= end) ||
      !(Number.isInteger(support.particle) && support.particle >= 0 && support.particle < count) ||
      (prior && !(prior.start < support.start && support.start < prior.end && prior.end < support.end)) ||
      (i >= 2 && supports[i - 2]!.end > support.start)
    )
      return dressingFailure("supports", support, "Take up the next support before releasing the previous one.");
    keys.add(support.start);
    keys.add(support.end);
  }
  const bound: Map<Dressing.IPassage, readonly number[]> = new Map();
  const seen: Set<string> = new Set();
  for (const passage of passages) {
    const side: string = passage.limb.startsWith("left") ? "left" : "right";
    const rim: IAutoMovieGarmentRim[] = topology.rims.filter(
      (r: IAutoMovieGarmentRim): boolean =>
        r.names.length === r.particles.length &&
        r.names.every((name: string): boolean => name === passage.opening),
    );
    if (
      passage.opening !== `${side}.cuff` ||
      rim.length !== 1 ||
      !passage.limb.endsWith(params.garment === "shirt" ? "Hand" : "Foot") ||
      !rim[0]!.particles.every((i: number): boolean => Number.isInteger(i) && i >= 0 && i < count)
    )
      return dressingFailure("opening", passage.opening, "Use the matching limb and its own closed cuff.");
    if (params.dependencies.includes(passage.limb))
      return dressingFailure("dependencies", passage.limb, "A held material history cannot depend on the limb it guides.");
    const enter: boolean = passage.direction === "enter";
    const start: number = supports[enter ? 0 : 2]!.end;
    const finish: number = supports[enter ? 2 : 4]!.start;
    const key: string = passage.direction + side;
    if (
      seen.has(key) ||
      !(start <= passage.start &&
        passage.start < passage.time &&
        passage.time < passage.end &&
        passage.end <= finish &&
        passage.radius > 0 &&
        Number.isFinite(passage.radius))
    )
      return dressingFailure("passages", passage, "Place one crossing per limb in the independent grip interval.");
    seen.add(key);
    bound.set(passage, rim[0]!.particles);
    keys.add(passage.start);
    keys.add(passage.time);
    keys.add(passage.end);
  }
  if (seen.size !== 4)
    return dressingFailure("passages", passages, "Pass both cuffs during dressing and removal.");
  for (const time of [...keys].sort((a: number, b: number): number => a - b)) {
    const material: Dressing.IMaterial | undefined = read(time);
    if (
      !material ||
      material.item !== item ||
      material.material !== materialId ||
      material.positions.length !== 3 * count ||
      material.velocities.length !== 3 * count
    )
      return dressingFailure("history", item, "The same material history must cover every required key.", time);
    for (let i: number = 0; i < 3 * count; ++i)
      if (!Number.isFinite(material.positions[i]) || !Number.isFinite(material.velocities[i]))
        return dressingFailure("history", i, "Use finite particle positions and velocities.", time);
    for (const support of supports) {
      if (time < support.start || time > support.end) continue;
      const anchor: Dressing.IAnchor | undefined = support.read(time);
      const base: number = support.particle * 3;
      const at = (values: ArrayLike<number>): Vector => ({
        x: values[base]!,
        y: values[base + 1]!,
        z: values[base + 2]!,
      });
      if (!anchor)
        return dressingFailure("supports", support.owner, "Missing support target.", time);
      const distance: number = v.distance(at(material.positions), anchor.point);
      const speed: number = v.distance(at(material.velocities), anchor.velocity);
      // Both readers describe a single material point. Permit only arithmetic
      // roundoff in the prescribed rate, including a zero-velocity transfer.
      if (
        !(distance <= tolerance.SITE &&
          Number.isFinite(speed) &&
          speed <= Number.EPSILON * Math.max(1, v.length(anchor.velocity)))
      )
        return dressingFailure(
          "supports",
          { owner: support.owner, distance, speed },
          "The held particle must follow its support without a velocity step.",
          time,
        );
    }
    for (const [passage, rim] of bound) {
      if (time < passage.start || time > passage.end) continue;
      const failure: ReturnType<typeof checkGarmentPassage> = checkGarmentPassage(
        passage,
        rim,
        material.positions,
        time,
      );
      if (failure) return failure;
    }
  }
  function sample(t: number): Dressing.IFrame | undefined {
    if (!(t >= 0 && t <= end)) return undefined;
    const material: Dressing.IMaterial | undefined = read(t);
    if (
      !material ||
      material.item !== item ||
      material.material !== materialId ||
      material.positions.length !== 3 * count ||
      material.velocities.length !== 3 * count
    )
      return undefined;
    const owners: Dressing.Owner[] = [];
    for (const support of supports)
      if (support.start <= t && (t < support.end || (support.end === end && t === end)))
        owners.push(support.owner);
    return { ...material, owners };
  }
  return { success: true, value: { end, read: sample } };
}
