import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMoviePerformanceReader,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanHandFrame } from "@automovie/motions";
import assert from "node:assert/strict";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SCENES } from "../scenes/SCENES";
import { SceneTake } from "../scenes/SceneTake";
import type { IScene } from "../scenes/structures/IScene";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";

/** Where and when one athlete's displayed right palm arrives at the low five. */
interface IArrival {
  /** The `meet` event's film second. */
  time: number;

  /** The palm's world point at that second, metres. */
  point: IAutoMovieVector3;
}

/** How far above its final rest the thumbs-up hand rises, metres. */
const RAISED: number = 0.15;

/** A planted sole's height bound above the floor, metres. */
const PLANTED: number = 0.005;

/**
 * Verify that the staged low five meets and the next two celebration beats
 * remain reachable on every published take. Master's Victory Lap celebrates
 * with a fist bump; this scene keeps the original low five.
 *
 * Scenarios:
 *
 * 1. Both palms arrive together at no more than the 10-mm site bound.
 * 2. The runner-up begins the thumbs-up after the meeting and its raised hand
 *    stays over two planted feet. The third athlete reaches the firm press.
 * 3. A runner-up moved 1.2 m away misses the low five, an error beside what
 *    can be drawn of the lap.
 *
 * Scenarios 1 and 2 read each take, seed and body alike, as its job plays it;
 * the probe plays scenario 3.
 */
export namespace checkVictoryLap {
  /** The played takes scenarios 1 and 2 read: every published take. */
  export const READERS: readonly checkSceneTakes.IReader[] = [
    { scene: "victory-lap-low-five", takes: [0, 1, 2, 3], read },
  ];

  /** Scenario 3. */
  export function probe(): void {
    const scene: IScene = SCENES.find(
      (item: IScene): boolean => item.id === "victory-lap-low-five",
    )!;
    const impossible: IPlaygroundComposition = SceneTake.apply(
      scene.composition!,
      scene.takes[0]!,
    );
    // The runner-up stands at the winner's right, -X, so this moves her away.
    impossible.performers.find(
      (person: IPlaygroundComposition.IPerformer): boolean =>
        person.subject === "w2",
    )!.x -= 1.2;
    const missed = PlaygroundPerformance.prepare(impossible);
    assert(!missed.success);
    assert(missed.value !== null, "both runners are drawn without the hands that miss");
    assert(missed.errors.some((error) => error.domain === "compiler" && error.location?.act === "lowFive"));
  }
}

/** The low five and the next two beats on one played take. */
function read(played: checkSceneTakes.IPlayed): void {
  const label: string = played.take.label;
  const { composition, performance, compiler } = played;
  const winner: IArrival = arrival(compiler, composition, performance, "w1");
  const runnerUp: IArrival = arrival(compiler, composition, performance, "w2");
  assert(Math.abs(winner.time - runnerUp.time) <= 1e-7, label);
  assert(
    AutoMovieGeometryVector3.distance(winner.point, runnerUp.point) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    label,
  );

  const thumbs = readPerformance.actions(performance, "w2", false).find(
    (segment) => segment.program === "gestureThumbsUp",
  )!;
  assert(thumbs.entry > runnerUp.time, label);
  const w2Bones = readPerformance.bones(performance, "w2");
  const pose: IAutoMovieResolvedBones = w2Bones(
    (readPerformance.eventTime(thumbs, "stroke") +
      readPerformance.eventTime(thumbs, "strokeLeave")) / 2,
  );
  const home: IAutoMovieResolvedBones = w2Bones(performance.interval.end);
  assert(
    pose[AutoMovieGeometryBoneIndex.rightHand]!.worldPosition.y >
      home[AutoMovieGeometryBoneIndex.rightHand]!.worldPosition.y + RAISED,
    label,
  );
  const w2Body = readPerformance.bodyOf(composition, "w2");
  for (const side of ["left", "right"] as const)
    assert(
      readPerformance.prepareBoneFootSockets(compiler, w2Body, side, "w2")(pose).some(
        (socket: Pick<IAutoMovieMotionHumanFoot.ISocket, "point">): boolean =>
          Math.abs(socket.point.y) <= PLANTED,
      ),
      label,
    );
  assert.equal(readPerformance.actions(performance, "w3", false).at(-1)!.program, "firmPress");
  readPerformance.bones(performance, "w3")(performance.interval.end);
}

/** Read one athlete's displayed right palm at the low five's meeting. */
function arrival(
  compiler: AutoMovieCompiler,
  composition: IPlaygroundComposition,
  performance: IAutoMoviePerformanceReader,
  subject: string,
): IArrival {
  const lowFive = readPerformance.actions(performance, subject, false).find(
    (segment) => segment.program === "lowFive",
  )!;
  const time: number = readPerformance.eventTime(lowFive, "meet");
  const body = readPerformance.bodyOf(composition, subject);
  const palm = readPerformance.prepareBoneSite(
    compiler,
    body,
    AutoMovieMotionHumanHandFrame.site("right", "palm"),
    subject,
  );
  return {
    time,
    point: palm.at(readPerformance.bones(performance, subject)(time)).point,
  };
}
