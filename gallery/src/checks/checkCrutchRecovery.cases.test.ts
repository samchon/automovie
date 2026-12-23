import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryPhysics,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { prepareGalleryModel } from "../archetypes/prepareGalleryModel";
import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { SceneTake } from "../scenes/SceneTake";
import { SCENES_ASSISTANCE } from "../scenes/data/SCENES_ASSISTANCE";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import { readPerformance } from "../takes/package/readPerformance";
import { requireSceneResult } from "./requireSceneResult";
import { sceneAffordanceFrame } from "./sceneAffordanceFrame";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

test("the walker threads the cuff and keeps the palm on the moving crutch", () => {
  const scene = SCENES_ASSISTANCE.find(({ id }) => id === "walking-with-crutch")!;
  assert.ok(scene.composition);
  const cast = SceneTake.apply(scene.composition, scene.takes[0]!);
  const { performance } = requireSceneResult(
    PlaygroundPerformance.prepare(cast, undefined, undefined, false, {
      keypoints: ["walker"],
      shapes: ["walker"],
      mass: ["walker"],
    }),
  );
  const model = SceneArchetype.model(cast.objects!.find(({ subject }) => subject === "aid")!);
  const action = readPerformance.actions(performance, "walker", false).find(
    ({ program }) => program === "aidWalk",
  )!;
  const duration = action.interval.end - action.interval.start;
  const propContact = performance.contacts.find(
    (contact) => contact.performer === "walker" && contact.action === action.action && contact.support.kind === "prop",
  )!;
  const start = (propContact.start - action.interval.start) / duration;
  const body = readPerformance.bodyOf(cast, "walker");
  const pose = readPerformance.prop(performance, "aid");
  const bones = readPerformance.bones(performance, "walker");
  const segmentsOf = readPerformance.colliderSegments(compiler, body, "walker");
  const place = readPerformance.prepareColliderPlacement(compiler, body, "walker", segmentsOf);
  const at = sceneAffordanceFrame.prepare(performance, model, "aid");
  const palm = readPerformance.prepareBoneSite(compiler, body, "palmRight", "walker");
  const parts = prepareGalleryModel.solids(model);
  const handle = parts.find(({ id }) => id === "handle")!;
  const bar = AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(handle);
  const active = /^right(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/;
  const armBones = segmentsOf.map(({ bone }) => bone).filter((bone) => active.test(bone));
  const shares = [
    1,
    ...Array.from({ length: 129 }, (_, i) => start * i / 128),
    ...Array.from({ length: 257 }, (_, i) => 1 - (1 - start) * i / 256),
  ];
  const sampleInstants = shares.map((share) => action.interval.start + duration * share);
  const depths = readPerformance.penetration(compiler, performance, {
    subject: "walker",
    bones: armBones,
    prop: "aid",
    shape: handle,
    interval: action.interval,
    rate: { numerator: 120, denominator: 1 },
    instants: sampleInstants,
  });
  assert.ok(
    depths.self <= AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
    `right arm self penetration reaches ${depths.self} m`,
  );
  const gaps = new Map(segmentsOf.filter(({ bone }) => active.test(bone)).map(
    ({ bone, shapes }) => [
      bone,
      shapes.map((shape) => parts.map((part) => AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(shape, part))),
    ] as const,
  ));
  for (const [index, share] of shares.entries()) {
    const t = sampleInstants[index]!;
    const b = bones(t);
    const frame = pose(t);
    const segments = place(b).filter(({ bone }) => active.test(bone));
    assert.ok(segments.length > 0);
    for (const segment of segments) {
      const readers = gaps.get(segment.bone);
      assert.ok(readers, `missing distance readers for ${segment.bone}`);
      for (const [shapeIndex] of segment.shapes.entries())
        for (const read of readers[shapeIndex]!)
          assert.ok(read(segment.pose, frame) >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
            `${segment.bone} penetrates the crutch at ${t}`);
    }
    if (share < start) continue;
    const actual = palm.at(b).point;
    assert.ok(Math.abs(bar(frame)(actual, actual)) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
    // The planted crutch turns about world Y. Its horizontal opening
    // must contain the arm section even when no collider touches the ring.
    const cuff = at(t)("cuff");
    const c = cuff.pose.translation;
    const w = b[AutoMovieGeometryBoneIndex.rightHand]!.worldPosition;
    const e = b[AutoMovieGeometryBoneIndex.rightLowerArm]!.worldPosition;
    assert.ok(w.y < c.y && c.y < e.y);
    const u = (c.y - w.y) / (e.y - w.y);
    assert.ok(Math.hypot(w.x + u * (e.x - w.x) - c.x, w.z + u * (e.z - w.z) - c.z) <= cuff.site.radius!);
  }
});
