import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryPhysics,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { prepareGalleryModel } from "../archetypes/prepareGalleryModel";
import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { SceneTake } from "../scenes/SceneTake";
import { SCENES_PLANNED } from "../scenes/data/SCENES_PLANNED";
import { readPerformance } from "../takes/package/readPerformance";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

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
  const built = PlaygroundPerformance.prepare(
    {
      ...cast,
      performers: [{ ...ren, actions: ren.actions.slice(0, 1) }],
    },
    undefined,
    undefined,
    false,
    { keypoints: ["ren"], shapes: ["ren"], mass: ["ren"] },
  );
  assert.ok(built.success, built.success ? undefined : JSON.stringify(built.errors));
  const [vault] = readPerformance.actions(built.value.performance, "ren", false);
  assert.ok(vault);
  assert.ok(
    vault.events.some(({ name }) => name === "throughLanded") ||
      vault.instants.some(({ name }) => name === "throughLanded"),
    "the vault reaches the through foot over the top",
  );
  const { performance, models } = built.value;
  const bones = readPerformance.bones(performance, "ren");
  const table = readPerformance.prop(performance, "vault");
  const surfaces = prepareGalleryModel.solids(models.get("vault")!);
  const segments = readPerformance.colliderSegments(compiler, ren.body, "ren");
  const place = readPerformance.prepareColliderPlacement(compiler, ren.body, "ren", segments);
  const vaultEnd = vault.interval.end;
  const times = [
    2.425,
    ...Array.from({ length: Math.ceil(vaultEnd * 120) + 1 },
      (_, i) => Math.max(0, vaultEnd - i / 120)),
  ];
  const depths = readPerformance.penetration(compiler, performance, {
    subject: "ren",
    bones: segments.map(({ bone }) => bone),
    prop: "vault",
    shape: surfaces[0]!,
    interval: vault.interval,
    rate: { numerator: 120, denominator: 1 },
    instants: times,
  });
  assert.ok(
    depths.self <= AutoMovieGeometryFilmToleranceOperations.FILM_SELF,
    `ren self penetration reaches ${depths.self} m`,
  );
  const gaps = new Map(segments.flatMap(({ shapes }) =>
    shapes.map((shape) => [
      shape,
      surfaces.map((part) => AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(shape, part)),
    ] as const),
  ));
  // Read the contact between the 60 Hz stations first, then traverse the
  // crossing backwards. An endpoint-only check missed the hand at 2.425 s.
  for (const time of times) {
    const posed = bones(time);
    const fixture = table(time);
    for (const segment of place(posed))
      for (const shape of segment.shapes)
        for (const distance of gaps.get(shape)!)
          assert.ok(distance(segment.pose, fixture) >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
            `${segment.bone} crosses the table at ${time}`);
  }
});
