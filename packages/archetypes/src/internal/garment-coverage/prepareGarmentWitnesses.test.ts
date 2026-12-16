import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindGarmentShell } from "./bindGarmentShell";
import type { IGarmentShellBinding } from "./IGarmentShellBinding";
import type { IGarmentWearerTopology } from "./IGarmentWearerTopology";
import type { IGarmentWitnessHit } from "./IGarmentWitnessHit";
import { measureGarmentNormals } from "./measureGarmentNormals";
import { prepareGarmentWearerTopology } from "./prepareGarmentWearerTopology";
import { prepareGarmentWitnesses } from "./prepareGarmentWitnesses";

test("a bounded skin ray retains both sides of a tie as the facing sheet moves", (): void => {
  function sheet(z: number): number[] {
    return [-1, -1, z, 1, -1, z, 0, 2, z];
  }
  const base: number[] = sheet(0);
  const layer: number[] = sheet(0.002);
  const rest: number[] = [...base, ...sheet(1)];
  const topology: IGarmentWearerTopology =
    prepareGarmentWearerTopology(rest, [0, 1, 2, 3, 5, 4], undefined);
  const binding: IGarmentShellBinding = bindGarmentShell({
    name: "panel", positions: layer, indices: [0, 1, 2], colors: [],
    sources: [0, 1, 2], partners: [0, 1, 2], blends: [0, 0, 0],
  }, topology);
  const read: ReturnType<typeof prepareGarmentWitnesses> =
    prepareGarmentWitnesses(topology, rest, [0], 0.005);
  // The sample starts at the origin, pointing along +Z. The skin is
  // recorded before the layer even when slightly farther from the origin.
  for (const [gap, owners] of [
    [0.002 + 1e-9, [-1, 0]],
    [0.002 + 2e-9, [0]],
    [0.002 - 2e-9, [-1]],
    [0.002, [-1, 0]],
  ] as const) {
    const skin: number[] = [...base, ...sheet(gap)];
    const hit: IGarmentWitnessHit =
      read(skin, measureGarmentNormals(skin, topology), [binding], [layer])[0]!;
    assert.deepEqual(hit.owners, owners);
    assert.ok(nclose(hit.distance!, Math.min(gap, 0.002), 1e-15));
  }
});
