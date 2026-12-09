import {
  AutoMovieArchetypeBird,
  AutoMovieArchetypeFish,
  AutoMovieArchetypeSnake,
} from "@automovie/archetypes";
import { AutoMovieEngineEntity } from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionBird } from "../../entity/AutoMovieMotionBird";
import { AutoMovieMotionFish } from "../../entity/AutoMovieMotionFish";
import { AutoMovieMotionSnake } from "../../entity/AutoMovieMotionSnake";

/**
 * Pin that the bird flight law drives the stock bird archetype's own hinges.
 *
 * The entity is the archetype's model as the engine lowers it, with no rig of
 * the test's own. A bounding flap binds both shoulders and both wrist folds:
 * the law admits the rig, the shoulders swing the authored stroke, the posed
 * wrists fall at the stroke's bottom, and the hands tuck in the bound's pause.
 */
test("the bird flight law flaps and bounds the stock bird archetype on its own hinges", (): void => {
  const bird = AutoMovieArchetypeBird.create();
  const entity: IAutoMovieEntity = AutoMovieEngineEntity.fromModel(bird);
  // Pennycuick (1990): a 0.647 m pigeon wing pair spans 0.064 m^2; the area
  // scales with the drawn span squared at the same shape.
  const span: number = bird.dimensions.span;
  const result: AutoMovieMotionBird.IFlightResult<string> = AutoMovieMotionBird.flight({
    entity,
    wings: {
      mode: "flapBound",
      mass: bird.dimensions.mass,
      span,
      area: 0.064 * (span / 0.647) ** 2,
      frequency: 2,
      amplitude: 80,
      duty: 0.5,
      shoulders: { left: "leftShoulder", right: "rightShoulder" },
      folds: {
        left: { link: "leftWrist", folded: 60 },
        right: { link: "rightWrist", folded: 60 },
      },
    },
    course: {
      start: { time: 10, position: { x: 0, y: 3, z: 0 }, heading: 0, climb: 0, speed: 4 },
      legs: [{ type: "climb", length: 5.5, angle: 0, speed: 4 }],
      acceleration: 2,
      deceleration: 2,
    },
  });
  if (!result.success) assert.fail(`${result.axis}: ${result.fix}`);
  const plan: IAutoMovieMotionEntityPlan<string> = result.value;

  // A 2 Hz stroke from 10 s bottoms a quarter second later, each shoulder
  // half the 80 degree amplitude down.
  const bottom: IAutoMovieMotionPose<string> = plan.pose(10.25);
  for (const side of ["left", "right"] as const)
    assert.ok(
      Math.abs((bottom.travels[`${side}Shoulder`] ?? 0) + 40) <= 1e-9,
      `${side} shoulder at the bottom: ${bottom.travels[`${side}Shoulder`]}`,
    );
  const prepared = AutoMovieEngineEntity.prepare(entity);
  const root = bottom.root;
  const rest = prepared.pose({ root, links: {}, travels: {} }).links;
  const low = prepared.pose(bottom).links;
  for (const side of ["left", "right"] as const)
    assert.ok(
      low[`${side}Wrist`]!.position.y < rest[`${side}Wrist`]!.position.y - 0.03,
      `${side} wrist falls at the bottom`,
    );
  // In the bound's pause the hands are tucked on their folds.
  const pause: IAutoMovieMotionPose<string> = plan.pose(10.75);
  for (const side of ["left", "right"] as const)
    assert.ok(
      Math.abs((pause.travels[`${side}Wrist`] ?? 0) - 60) <= 1e-9,
      `${side} wrist tucked in the pause: ${pause.travels[`${side}Wrist`]}`,
    );
});

/**
 * Pin that the serpentine law prepares on the stock snake archetype's links.
 *
 * The links are the lowered rig's chain, head to tail: the head's link to the
 * first hinge, then each hinge to the next, then the last to the tail tip. The
 * law admits them and gives a frame to every link. Driving the hinges from
 * those frames waits on a binder the chain laws lack (dossier, #5028).
 */
test("the serpentine law prepares its wave on the stock snake archetype's own links", (): void => {
  const snake = AutoMovieArchetypeSnake.create();
  const entity: IAutoMovieEntity = AutoMovieEngineEntity.fromModel(snake);
  const links: number[] = chainLinks(
    entity,
    AutoMovieArchetypeSnake.SEGMENTS,
    snake.dimensions.length,
  );
  assert.equal(links.length, AutoMovieArchetypeSnake.SEGMENTS);
  const wave = AutoMovieMotionSnake.serpentine({
    links,
    wavelength: snake.dimensions.length / 1.5,
    frequency: 1,
    winding: 40,
  });
  if (!wave.success) assert.fail(JSON.stringify(wave));
  assert.equal(wave.value.at(0.3).length, AutoMovieArchetypeSnake.SEGMENTS);
});

/**
 * Pin that the body-and-tail law prepares on the stock fish archetype's links.
 *
 * The links are the lowered rig's chain, the last running to the caudal fin's
 * tip. A subcarangiform envelope, zero at the head and growing toward the
 * tail, admits on them and gives a frame to every link.
 */
test("the body-and-tail law prepares its wave on the stock fish archetype's own links", (): void => {
  const fish = AutoMovieArchetypeFish.create();
  const length: number = fish.dimensions.length;
  const links: number[] = chainLinks(
    AutoMovieEngineEntity.fromModel(fish),
    AutoMovieArchetypeFish.SEGMENTS,
    length,
  );
  assert.equal(links.length, AutoMovieArchetypeFish.SEGMENTS);
  const wave = AutoMovieMotionFish.bodyTail({
    links,
    wavelength: length,
    frequency: 3,
    amplitude: (distance: number): number => 0.1 * length * (distance / length) ** 2,
  });
  if (!wave.success) assert.fail(JSON.stringify(wave));
  assert.equal(wave.value.at(0.1).length, AutoMovieArchetypeFish.SEGMENTS);
});

/**
 * A chain body's link lengths, head to tail, from its lowered rig at rest: the
 * head's link to the first hinge, each hinge to the next, the last to the tail
 * tip `length` behind the snout.
 *
 * @param entity The lowered archetype.
 * @param count Its links.
 * @param length Snout to tail tip, metres.
 * @returns The links' lengths.
 */
function chainLinks(entity: IAutoMovieEntity, count: number, length: number): number[] {
  const rest = AutoMovieEngineEntity.prepare(entity).pose({
    root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    links: {},
    travels: {},
  }).links;
  const joints: number[] = [
    0,
    ...Array.from({ length: count - 1 }, (_, i): number => rest[`segment${i + 1}`]!.position.z),
    -length,
  ];
  return joints.slice(1).map((z: number, i: number): number => joints[i]! - z);
}
