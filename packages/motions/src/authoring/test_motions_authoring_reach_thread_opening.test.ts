import type {
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

export function test_motions_authoring_reach_thread_opening(): void {
  const first: readonly IAutoMovieVector3[] = [
    { x: -0.1, y: -0.06, z: 0 },
    { x: -0.02, y: -0.06, z: 0 },
    { x: 0.1, y: -0.06, z: 0 },
    { x: 0.1, y: 0.06, z: 0 },
    { x: -0.1, y: 0.06, z: 0 },
  ];
  const deformed: readonly IAutoMovieVector3[] = [
    { x: 1.8, y: 3, z: 4.025 },
    { x: 1.9, y: 3, z: 4.025 },
    { x: 2.2, y: 3, z: 4.025 },
    { x: 2.2, y: 3, z: 3.975 },
    { x: 1.8, y: 3, z: 3.975 },
  ];
  const tolerance: number = 1e-12;
  const cases: readonly IOpeningCase[] = [
    {
      rim: deformed,
      centre: { x: 2, y: 3, z: 4 },
      normal: { x: 0, y: 1, z: 0 },
      clearance: 0.025,
    },
    {
      rim: first,
      centre: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
      clearance: 0.06,
    },
    {
      rim: [...deformed].reverse(),
      centre: { x: 2, y: 3, z: 4 },
      normal: { x: 0, y: -1, z: 0 },
      clearance: 0.025,
    },
  ];
  for (const { rim, centre, normal, clearance } of cases) {
    const opening: IAutoMovieMotionHumanReach.IThreadOpening =
      AutoMovieMotionHumanReach.measureThreadOpening(rim);
    assert.ok(vclose(opening.centre, centre, tolerance));
    assert.ok(vclose(opening.normal, normal, tolerance));
    assert.ok(nclose(opening.clearance, clearance, tolerance));
  }

  const collapsed: readonly IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 0.1, y: 0, z: 0 },
    { x: 0.2, y: 0, z: 0 },
  ];
  const folded: readonly IAutoMovieVector3[] = [
    { ...first[0]!, z: 0.05 },
    ...first.slice(1),
  ];
  const crossing: readonly IAutoMovieVector3[] = [
    { x: -0.06, y: -0.03, z: 0 },
    { x: 0.06, y: 0.03, z: 0 },
    { x: -0.06, y: 0.03, z: 0 },
    { x: 0.03, y: -0.03, z: 0 },
  ];
  for (const rim of [collapsed, folded, crossing])
    assert.throws(
      () => AutoMovieMotionHumanReach.measureThreadOpening(rim),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.axis === "opening",
    );
}

interface IOpeningCase extends IAutoMovieMotionHumanReach.IThreadOpening {
  rim: readonly IAutoMovieVector3[];
}
