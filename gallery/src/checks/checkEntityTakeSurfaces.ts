import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import type { IPlaygroundWaterLaw } from "../playground/structures/IPlaygroundWaterLaw";
import type { ITake } from "../takes/structures/ITake";

/** Check that the displayed surface laws animate and survive the baked value. */
export function checkEntityTakeSurfaces(
  motion: Pick<IPlaygroundComposition.IEntityMotion, "water" | "cloth">,
  take: ITake,
  baked: ITake,
): void {
  // Keep failure messages independent of the size of the sampled meshes.
  assert.ok(
    isDeepStrictEqual(baked.water, take.water),
    "the baked water differs from the sampled water",
  );
  assert.ok(
    isDeepStrictEqual(baked.cloth, take.cloth),
    "the baked cloth differs from the sampled cloth",
  );
  assert.deepEqual(
    baked.water?.map(({ subject }) => subject) ?? [],
    motion.water?.map(({ subject }) => subject) ?? [],
    "every declared water sheet is displayed",
  );
  assert.equal(
    baked.cloth?.subject,
    motion.cloth?.subject,
    "the declared cloth panel is displayed",
  );
  for (const [index, law] of (motion.water ?? []).entries())
    assertWaterMotion(law, baked.water![index]!, baked.track.frames);
  if (motion.cloth === undefined) return;
  assert.ok(baked.cloth, "the cloth surface survives the baked take");
  const frames: ITake.ICloth["frames"] = baked.cloth.frames;
  assert.equal(
    frames.length,
    baked.track.frames,
    "every frame samples the cloth panel",
  );
  const initial: readonly number[] = frames[0]!.mesh.positions;
  assert.ok(initial.length > 0, "the first cloth frame has a mesh");
  assert.ok(
    !isDeepStrictEqual(initial, frames.at(-1)!.mesh.positions),
    "the cloth holds its rest mesh throughout the exchange",
  );
  if (motion.cloth.name === "AutoMovieMotionCloth.capsuleExchange") return;
  const map = baked.cloth.topology.physicalVertices;
  assert.ok(map && baked.cloth.finish, "the garment lost its sewn topology or finish");
  assert.equal(map.vertices.length * 3, initial.length);
  assert.ok(map.sources.length < map.vertices.length, "the side seams need separate panel vertices");
  const aliases: Map<number, number> = new Map();
  for (const [draw, source] of map.vertices.entries()) {
    assert.ok(source !== null && map.sources[source]?.domain === motion.cloth.subject);
    const first = aliases.get(source);
    if (first === undefined) aliases.set(source, draw);
    else for (const { mesh } of frames)
      for (let axis = 0; axis < 3; axis++)
        assert.equal(mesh.positions[3 * draw + axis], mesh.positions[3 * first + axis], "a seam opened");
  }
  const final = frames.at(-1)!.mesh.positions;
  if (motion.cloth.name === "AutoMovieMotionGarmentPose.carry") {
    const lift = motion.cloth.lift;
    // Roundoff in the world-metre translation of this metre-scale cut.
    assert.ok(initial.every((value, i) =>
      Math.abs(final[i]! - value - (i % 3 === 1 ? lift : 0)) < 1e-12,
    ), "the lift must carry the whole cut without stretching it");
  } else {
    assert.ok(initial.some((value, i) => i % 3 === 2 && final[i]! < value),
      "the bending cuff must move backward");
    assert.ok(initial.every((value, i) => initial[i - i % 3]! >= 0 || final[i] === value),
      "the opposite leg must stay in place");
  }
}

/** A wave or wake changes the surface. A fountain changes the spray. */
function assertWaterMotion(law: IPlaygroundWaterLaw, water: ITake.IWater, frames: number): void {
  const { surfaces, spray } = water;
  const first: readonly number[] | undefined = surfaces[0]?.mesh.positions;
  assert.ok(first?.length, `${law.subject} has a water mesh`);
  if (law.name === "AutoMovieMotionWave.spray") {
    assert.ok(spray, `${law.subject} has spray samples`);
    assert.equal(spray.length, frames, "every frame samples the spray clock");
    const initial: string = JSON.stringify(spray[0]?.particles ?? []);
    assert.ok(
      spray.slice(1).some((sample): boolean => JSON.stringify(sample?.particles ?? []) !== initial),
      `${law.subject} holds its initial spray throughout the take`,
    );
    return;
  }
  assert.equal(surfaces.length, frames, "every frame samples the water surface");
  assert.ok(
    surfaces.slice(1).some(({ mesh }): boolean =>
      mesh.positions.some((value, index): boolean => value !== first[index]),
    ),
    `${law.subject} holds its initial surface throughout the take`,
  );
}
