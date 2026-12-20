import type { IAutoMoviePerformanceReader } from "@automovie/interface";
import { strict as assert } from "node:assert";

import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";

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
  assert(
    Number.isFinite(duration) && duration > 0,
    `${label}: invalid scramble duration`,
  );
  const contacts = played.performance.contacts.filter(
    (contact) => contact.performer === "ath" && contact.action === scramble.action,
  );
  const stepTime: number = readPerformance.eventTime(scramble, "step");
  const atStep = contacts.filter(({ start, end }) => start <= stepTime && stepTime < end);
  assert(
    atStep.some(({ part }) => part === "leftFoot") &&
      atStep.some(({ part }) => part === "rightLowerLeg" || part === "rightKnee"),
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
    bearing.map(({ part }) => part).sort(),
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
}
