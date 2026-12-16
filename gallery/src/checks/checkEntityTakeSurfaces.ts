import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";

import { BakedGarment } from "../baked/BakedGarment";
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
    baked.garment?.subject ?? baked.cloth?.subject,
    motion.cloth?.subject,
    "the declared cloth panel is displayed",
  );
  for (const [index, law] of (motion.water ?? []).entries())
    assertWaterMotion(law, baked.water![index]!, baked.track.frames);
  assert.ok(isDeepStrictEqual(baked.garment, take.garment), "the sewn history changed during baking");
  if (motion.cloth === undefined) return;
  if (motion.cloth.name !== "AutoMovieMotionCloth.capsuleExchange") {
    assert.ok(baked.garment && !baked.cloth);
    return checkCut(baked.garment, motion.cloth, baked);
  }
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
}

/** Measure the posed cut independently of the fitter and its miter construction. */
function checkCut(
  cut: ITake.IGarment,
  law: IPlaygroundComposition.ITrouserLift | IPlaygroundComposition.ITrouserBend,
  take: ITake,
): void {
  assert.equal(cut.duration, take.duration);
  const { particles, masses } = cut.topology;
  assert.ok(particles.length > masses.length, "the side seams require separate panel charts");
  const read = BakedGarment.prepare(cut);
  const positions = BakedGarment.positions(cut);
  const initial = cut.start;
  if (cut.motion.type === "bend") {
    const { knee, ring } = cut.motion;
    assert.ok(ring.length >= 3);
    for (const id of ring) {
      assert.equal(initial[3 * id + 1], knee, "knee stations must lie on the same section");
      assert.ok(initial[3 * id]! > 0, "the supported knee belongs to the left leg");
    }
  }
  const times = new Set(Array.from({ length: take.track.frames }, (_, i) =>
    Math.min(i / take.track.fps, take.duration)));
  times.add(take.duration / 2);
  times.add(0.617 * take.duration);
  let previous = 0;
  for (const t of [...times].sort((a, b) => a - b)) {
    const { mesh } = read(t).surface;
    const physical = positions(t);
    assert.deepEqual(mesh.physicalVertices?.vertices, particles);
    for (const [index, source] of mesh.physicalVertices!.sources.entries()) {
      assert.equal(source.domain, law.subject);
      assert.equal(source.id, index);
    }
    assert.equal(mesh.positions.length, 3 * particles.length);
    for (const [draw, particle] of particles.entries())
      for (let axis = 0; axis < 3; ++axis)
        assert.equal(mesh.positions[3 * draw + axis], physical[3 * particle + axis], "a seam opened");
    if (law.name === "AutoMovieMotionGarmentPose.prepare") {
      assert.equal(cut.motion.type, "bend");
      const u = t / take.duration;
      const share = u ** 3 * (10 + u * (6 * u - 15));
      const angle = checkBend(initial, physical, cut.motion.knee, law.bend * Math.PI / 180 * share);
      assert.ok(angle >= previous, "the cuff reversed within a flexion");
      previous = angle;
    }
  }
  const final = positions(take.duration);
  assert.ok(!isDeepStrictEqual(initial, final), "the garment must move");
  if (law.name === "AutoMovieMotionGarmentPose.carry") {
    assert.equal(cut.motion.type, "lift");
    assert.ok(initial.every((value, i) =>
      Math.abs(final[i]! - value - (i % 3 === 1 ? law.lift : 0)) < 1e-12,
    ), "the lift must carry the whole cut without stretching it");
    return;
  }
}

function checkBend(initial: number[], final: number[], knee: number, expected: number): number {
  let cuff = 0;
  let measured = 0;
  for (let i = 0; i < initial.length; i += 3) {
    const x = initial[i]!;
    const y = initial[i + 1]!;
    const z = initial[i + 2]!;
    assert.equal(final[i], x, "the bend must preserve the transverse position");
    if (x <= 0 || y > knee) {
      assert.equal(final[i + 1], y, "the waist, seat, thigh and opposite leg must stay fixed");
      assert.equal(final[i + 2], z);
    } else if (y < knee) {
      ++cuff;
      const dy = y - knee;
      const fy = final[i + 1]! - knee;
      const fz = final[i + 2]!;
      // Signed turn about the transverse knee axis, measured on every cuff point.
      const turn = Math.atan2(dy * fz - z * fy, dy * fy + z * fz);
      // Subtracting metre-scale coordinates on a 0.38 m lever, then two
      // products and a sum for each argument of atan2, in binary64.
      measured = turn;
      assert.ok(Math.abs(turn - expected) < 32 * Number.EPSILON, "incorrect cuff angle");
      assert.ok(Math.abs(Math.hypot(dy, z) - Math.hypot(fy, fz)) < 16 * Number.EPSILON);
    } else {
      assert.equal(final[i + 2], z);
      // The miter lies in the bisector plane of thigh and shin.
      const plane = (final[i + 1]! - knee) * Math.cos(expected / 2) + z * Math.sin(expected / 2);
      assert.ok(Math.abs(plane) < 16 * Number.EPSILON, "incorrect knee miter");
    }
  }
  assert.ok(cuff >= 3, "the bending leg needs a complete cuff");
  return measured;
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
