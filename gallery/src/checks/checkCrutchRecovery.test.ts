import { prepareGalleryModel } from "../archetypes/prepareGalleryModel";
import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryPhysics } from "@automovie/geometry";
import { AutoMovieMotionHumanPosture, AutoMovieMotionHumanVerdicts } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { SceneTake } from "../scenes/SceneTake";
import { SCENES_ASSISTANCE } from "../scenes/data/SCENES_ASSISTANCE";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import { requireSceneResult } from "./requireSceneResult";
import { sceneAffordanceFrame } from "./sceneAffordanceFrame";

test("the walker threads the cuff and keeps the palm on the moving crutch", () => {
  const scene = SCENES_ASSISTANCE.find(({ id }) => id === "walking-with-crutch")!;
  assert.ok(scene.composition);
  const cast = SceneTake.apply(scene.composition, scene.takes[0]!);
  const { performance } = requireSceneResult(PlaygroundPerformance.prepare(cast));
  const model = SceneArchetype.model(cast.objects!.find(({ subject }) => subject === "aid")!);
  const action = performance.segments("walker").find(({ name }) => name === "aidWalk")!;
  const start = action.motion.contacts.find(({ support }) => support.kind === "prop")!.start;
  const { body } = action.context;
  const pose = performance.prop("aid");
  const bones = performance.bones("walker");
  const place = AutoMovieMotionHumanPosture.prepareColliderPlacement(body);
  const tangles = AutoMovieMotionHumanVerdicts.prepareTangle(body);
  const at = sceneAffordanceFrame.prepare(performance, model, "aid");
  const palm = body.surfaces.regions.palmRight;
  const point = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(palm);
  const parts = prepareGalleryModel.solids(model);
  const bar = AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(parts.find(({ id }) => id === "handle")!);
  const active = /^right(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/;
  const gaps = new Map(body.colliders.segments.filter(({ bone }) => active.test(bone)).flatMap(
    ({ shapes }) => shapes.map((shape) => [
      shape, parts.map((part) => AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(shape, part)),
    ] as const),
  ));
  for (const share of [
    1,
    ...Array.from({ length: 129 }, (_, i) => start * i / 128),
    ...Array.from({ length: 257 }, (_, i) => 1 - (1 - start) * i / 256),
  ]) {
    const t = action.offset + action.motion.end * share;
    const b = bones(t);
    for (const { a, b: other, depth } of tangles(b))
      if (/Arm|Hand|Thumb|Index|Middle|Ring|Little/.test(a + other))
        assert.ok(depth <= AutoMovieCoreFilmTolerance.RIGID, `${a} crosses ${other} at ${t}`);
    const frame = pose(t);
    const segments = place(b).filter(({ bone }) => active.test(bone));
    assert.ok(segments.length > 0);
    for (const segment of segments)
      for (const shape of segment.shapes)
        for (const read of gaps.get(shape)!)
          assert.ok(read(segment.pose, frame) >= -AutoMovieCoreFilmTolerance.RIGID,
            `${segment.bone} penetrates the crutch at ${t}`);
    if (share < start) continue;
    const actual = point(b[AutoMovieGeometryBoneIndex[palm.bone]]!);
    assert.ok(Math.abs(bar(frame)(actual, actual)) <= AutoMovieCoreFilmTolerance.SITE);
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
