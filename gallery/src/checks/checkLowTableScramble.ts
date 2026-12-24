import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanoidBone, IAutoMoviePerformanceReader } from "@automovie/interface";
import assert from "node:assert/strict";

import { prepareGalleryModel } from "../archetypes/prepareGalleryModel";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { prepareBodyPropDistance } from "./prepareBodyPropDistance";

/**
 * Verify that the low table scramble plants the knee and foot on the table
 * before releasing the hands once both feet bear on the table.
 *
 * Scenarios:
 *
 * 1. At `step`, both palms, the left foot and the right knee/lower leg bear on
 *    the table's `front` point.
 * 2. At `handsFree`, both feet bear on the table's `front` point and neither
 *    hand bears.
 * 3. Each part that bears then touches the table in the displayed pose, and
 *    none sinks into it.
 */
export namespace checkLowTableScramble {
  /** The played take the scenario reads. */
  export const READERS: readonly checkSceneTakes.IReader[] = [
    { scene: "low-table-scramble", takes: [0], read },
  ];
}

/** The scramble's bearing parts at `step` and `handsFree` on one played take. */
function read(played: checkSceneTakes.IPlayed): void {
  const label: string = played.take.label;
  const scramble: IAutoMoviePerformanceReader.IAction | undefined = readPerformance
    .actions(played.performance, "ath", false)
    .find(({ program }): boolean => program === "scramble");
  assert(scramble, `${label}: the athlete has no scramble`);
  const duration: number = scramble.interval.end - scramble.interval.start;
  assert(duration > 0, `${label}: invalid scramble duration`);
  const contacts = played.performance.contacts.filter(
    (contact) => contact.performer === "ath" && contact.action === scramble.action,
  );
  const stepTime: number = readPerformance.eventTime(scramble, "step");
  const atStep = contacts.filter(({ start, end }) => start <= stepTime && stepTime < end);
  assert(
    atStep.some(({ part }) => part === "leftFoot") &&
      atStep.some(({ part }) => part === "rightLowerLeg"),
    `${label}: the left foot and right knee bear at step`,
  );
  assert(
    atStep.every(
      ({ support }): boolean =>
        support.kind === "prop" &&
        support.subject === "table" &&
        support.point === "front",
    ),
    `${label}: the step contacts keep the table's material frame`,
  );
  const released: number = readPerformance.eventTime(scramble, "handsFree");
  const bearing = contacts.filter(({ start, end }) => start <= released && released < end);
  assert.deepEqual(
    bearing.map(({ part }) => part).sort((a, b) => a.localeCompare(b)),
    ["leftFoot", "rightFoot"],
    `${label}: both feet bear at the hand release`,
  );
  assert(
    bearing.every(
      ({ support }): boolean =>
        support.kind === "prop" &&
        support.subject === "table" &&
        support.point === "front",
    ),
    `${label}: the feet keep the table's material frame`,
  );

  const table = played.composition.objects?.find(({ subject }): boolean => subject === "table");
  assert(table, `${label}: the scene has no table`);
  const shapes = prepareGalleryModel.solids(SceneArchetype.model(table));
  const placed = readPerformance.prop(played.performance, "table");
  const bones = readPerformance.bones(played.performance, "ath");
  for (const [time, parts] of [
    [stepTime, [LEFT_FOOT, RIGHT_KNEE]],
    [released, [LEFT_FOOT, RIGHT_FOOT]],
  ] as const)
    for (const part of parts) {
      const distance: number = prepareBodyPropDistance(
        played.compiler, played.composition, "ath", (bone: AutoMovieHumanoidBone): boolean => part.includes(bone),
      )(bones(time), { shapes, pose: placed(time) });
      const gap: string = `${label}: the ${part[0]} is ${(distance * 1000).toFixed(1)} mm from the table at ${time} s`;
      assert(distance <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, gap);
      assert(distance >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID, gap);
    }
}

/** The bones whose colliders are a foot or a knee. */
const LEFT_FOOT: readonly AutoMovieHumanoidBone[] = ["leftFoot", "leftToes"];
const RIGHT_FOOT: readonly AutoMovieHumanoidBone[] = ["rightFoot", "rightToes"];
const RIGHT_KNEE: readonly AutoMovieHumanoidBone[] = ["rightLowerLeg"];
