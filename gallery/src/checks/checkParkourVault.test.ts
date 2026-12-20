import { prepareGalleryModel } from "../archetypes/prepareGalleryModel";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import { AutoMovieMotionHumanPosture, AutoMovieMotionHumanVerdicts } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { SceneTake } from "../scenes/SceneTake";
import { SCENES_PLANNED } from "../scenes/data/SCENES_PLANNED";

/**
 * The parkour runner on the exchanged body vaults the low table: every
 * transfer key of the step vault meets its goals, through the reach that
 * carries the through foot over the top.
 */
test("the parkour runner on the other body vaults the low table", (): void => {
  const scene = SCENES_PLANNED.find(({ id }) => id === "parkour")!;
  assert.ok(scene.composition);
  const cast = SceneTake.apply(scene.composition, scene.takes[2]!);
  const ren = cast.performers.find(({ subject }) => subject === "ren")!;
  assert.equal(ren.body, "f2");
  const built = PlaygroundPerformance.prepare({
    ...cast,
    performers: [{ ...ren, actions: ren.actions.slice(0, 1) }],
  });
  assert.ok(built.success, built.success ? undefined : JSON.stringify(built.errors));
  const [vault] = built.value.performance.segments("ren");
  assert.ok(vault);
  assert.ok(
    vault.motion.events.some(({ name }) => name === "lift2Via2"),
    "the vault reaches the through foot over the top",
  );
  const { body } = vault.context;
  const { performance, models } = built.value;
  const bones = performance.bones("ren");
  const table = performance.prop("vault");
  const surfaces = prepareGalleryModel.solids(models.get("vault")!);
  const place = AutoMovieMotionHumanPosture.prepareColliderPlacement(body);
  const tangles = AutoMovieMotionHumanVerdicts.prepareTangle(body);
  const gaps = new Map(body.colliders.segments.flatMap(({ shapes }) =>
    shapes.map((shape) => [
      shape,
      surfaces.map((part) => AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(shape, part)),
    ] as const),
  ));
  // Read the contact between the 60 Hz stations first, then traverse the
  // crossing backwards. An endpoint-only check missed the hand at 2.425 s.
  for (const time of [
    2.425,
    ...Array.from({ length: Math.ceil(vault.motion.end * 120) + 1 },
      (_, i) => Math.max(0, vault.motion.end - i / 120)),
  ]) {
    const posed = bones(time);
    const fixture = table(time);
    for (const { a, b, depth } of tangles(posed))
      assert.ok(depth <= AutoMovieCoreFilmTolerance.SELF, `${a} crosses ${b} at ${time}`);
    for (const segment of place(posed))
      for (const shape of segment.shapes)
        for (const distance of gaps.get(shape)!)
          assert.ok(distance(segment.pose, fixture) >= -AutoMovieCoreFilmTolerance.RIGID,
            `${segment.bone} crosses the table at ${time}`);
  }
});
