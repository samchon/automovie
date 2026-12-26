import { AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";
import type { IAutoMovieBodySet } from "@automovie/interface";
import assert from "node:assert/strict";

import type { ITrialReader } from "./ITrialReader";
import { readRig } from "./readRig";

/** Metres between the nearest solids of two groups of links, negative where they enter each other. Every solid counts, also a flat palm. */
export function measureGap(reader: ITrialReader, some: readonly IAutoMovieBodySet.IPart[], others: readonly IAutoMovieBodySet.IPart[], second: number): number {
  const placed = (links: readonly IAutoMovieBodySet.IPart[]) => links.flatMap(({ body, part }) => {
    const { position: { x, y, z }, rotation } = reader.frame(body, part, second);
    const frame: Float64Array = Float64Array.of(x, y, z, rotation.x, rotation.y, rotation.z, rotation.w);
    return (readRig(reader.staging, body).links.find(({ id }) => id === part)?.solids ?? []).map((solid) => {
      assert.ok(solid.kind !== "mesh" && solid.kind !== "terrain", `${part} has a solid without a core`);
      return { frame, core: Separation.prepareSeparationCore(solid) };
    });
  });
  const [from, to] = [placed(some), placed(others)];
  assert.ok(from.length > 0 && to.length > 0, "both groups have solids");
  const work = Separation.createSeparationWorkspace([...from, ...to].map(({ core }) => core));
  const found = Separation.createSeparation();
  return Math.min(...from.flatMap((one) => to.map((two) => {
    assert.ok(Separation.separateCores(one.core, one.frame, 0, two.core, two.frame, 0, Infinity, work, found));
    return found.distance;
  })));
}
