import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { prepareGalleryModel } from "../archetypes/prepareGalleryModel";
import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import type { IScene } from "../scenes/structures/IScene";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { sceneAffordanceFrame } from "./sceneAffordanceFrame";

/** The left hand's bones, whose colliders support the camera. */
const LEFT_HAND: RegExp = /^left(Hand|Thumb|Index|Middle|Ring|Little)/;

/**
 * Verify the two-handed steady camera during the original Tourists photograph
 * on the two published body combinations.
 *
 * Scenarios, at the left hand's support window's start, middle and end:
 *
 * 1. The camera's screen is at the photographer's nose bridge.
 * 2. A left-hand collider touches the camera's shell.
 * 3. Nothing tangles with the head deeper than the bound.
 *
 * Each body combination's take is read as its job plays it.
 */
export namespace checkTourists {
  /** The played takes it reads: the two published body combinations. */
  export const READERS: readonly checkSceneTakes.IReader[] = [
    { scene: "tourists", takes: [0, 2], read },
  ];
}

/** The camera's support window on one played take. */
function read(played: checkSceneTakes.IPlayed): void {
  const take: IScene.ITake = played.take;
  const input: IPlaygroundComposition = played.composition;
  const performance: IAutoMoviePerformanceReader = played.performance;
  const { compiler } = played;
  const photo = readPerformance.actions(performance, "ivy", false).find(
    ({ program }) => program === "photograph",
  )!;
  const support = performance.contacts.find(
    ({ performer, action, part, support }) =>
      performer === "ivy" &&
      action === photo.action &&
      part === "leftHand" &&
      support.kind === "prop" &&
      support.subject === "camera",
  )!;
  assert(support.end > support.start, take.label);
  const camera: SceneArchetype.Model = SceneArchetype.model(
    input.objects!.find(
      ({ subject }: IPlaygroundComposition.IObject): boolean =>
        subject === "camera",
    )!,
  );
  const shell: IAutoMoviePhysicalShape[] = prepareGalleryModel.solids(camera);
  const body = readPerformance.bodyOf(input, "ivy");
  const nose = readPerformance.prepareBoneSite(compiler, body, "noseBridge", "ivy");
  const segments = readPerformance.colliderSegments(compiler, body, "ivy");
  const place = readPerformance.prepareColliderPlacement(compiler, body, "ivy", segments);
  type Distance = ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapePairDistance>;
  const probes: Map<IAutoMoviePhysicalShape, Distance[]> = new Map();
  for (const segment of segments) {
    if (!LEFT_HAND.test(segment.bone)) continue;
    for (const shape of segment.shapes)
      if (!probes.has(shape))
        probes.set(shape, shell.map((part) =>
          AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(shape, part),
        ));
  }
  const sampleInstants = [
    support.start,
    (support.start + support.end) / 2,
    support.end,
  ];
  const shaped = PlaygroundPerformance.prepare(input, undefined, undefined, false, {
    performers: ["ivy"],
    keypoints: ["ivy"],
    shapes: ["ivy"],
    mass: ["ivy"],
  }, compiler);
  assert.ok(shaped.success, shaped.success ? undefined : JSON.stringify(shaped.errors));
  const headDepths = readPerformance.penetration(compiler, shaped.value.performance, {
    subject: "ivy",
    bones: ["head"],
    prop: "camera",
    shape: shell[0]!,
    interval: { start: support.start, end: support.end },
    rate: { numerator: 24, denominator: 1 },
    instants: sampleInstants,
  });
  assert(headDepths.self <= AutoMovieGeometryFilmToleranceOperations.FILM_SELF, `${take.label} head self penetration ${headDepths.self} m`);

  const bonesAt = readPerformance.bones(performance, "ivy");
  const propAt = readPerformance.prop(performance, "camera");
  const cameraAt = sceneAffordanceFrame.prepare(performance, camera, "camera");
  for (const at of sampleInstants) {
    const frame: IAutoMovieRigidTransform = propAt(at);
    const screen: IAutoMovieVector3 = cameraAt(at)("screen").pose.translation;
    const bones: IAutoMovieResolvedBones = bonesAt(at);
    assert(
      AutoMovieGeometryVector3.distance(nose.at(bones).point, screen) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      take.label + " screen at the eye",
    );
    const left: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      place(bones).filter(
        ({ bone }: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
          LEFT_HAND.test(bone),
      );
    assert(left.length > 0);
    let gap: number = Infinity;
    for (const { pose, shapes } of left)
      for (const shape of shapes) {
        const distances: Distance[] | undefined = probes.get(shape);
        assert(distances, take.label + " left-hand collider");
        for (const distance of distances) gap = Math.min(gap, distance(pose, frame));
      }
    assert(gap <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, take.label + " left hand on camera");
  }
}
