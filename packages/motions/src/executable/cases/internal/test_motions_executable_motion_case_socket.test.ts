import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { prepareMotionCaseSocket } from "./prepareMotionCaseSocket";
import { humanFixture } from "../../../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { resolvedBones } from "../../../../../../tooling/test-runner/src/support/motions/resolvedBones";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * `motionCaseSocket` places a body socket on its bone as the performance shows
 * the subject at a second.
 *
 * The average man's right grip socket, its bone shown at (1, 2, 3) unturned.
 *
 * Scenarios:
 *
 * 1. The socket lands at (1, 2, 3) plus its bone-local point, the subject and the
 *    second asked of the performance.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines reading a declared body socket through the requested subject's displayed bone frame and time.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the socket helper with a stored grip socket and a controlled playback bone reader.
 * @evidence contracts/development/testing.md#independent-expectations The controlled bone at (1, 2, 3) is unrotated, so the result is its position plus the authored local offset. The observed query retains subject and second.
 */
export async function test_motions_executable_motion_case_socket(): Promise<void> {
  const surfaces: IAutoMovieHumanoidSurfaces.ISurfaces = (
    await humanFixture("m-average")
  ).surfaces;
  const grip: IAutoMovieHumanoidSurfaces.IFrame = surfaces.sockets.gripRight;
  const asked: [string, number][] = [];
  const shown: IAutoMovieResolvedBones = resolvedBones([
    [grip.bone, { x: 1, y: 2, z: 3 }],
  ]);
  function bones(subject: string): (time: number) => IAutoMovieResolvedBones {
    return (time: number): IAutoMovieResolvedBones => {
      asked.push([subject, time]);
      return shown;
    };
  }
  const socket: (time: number) => IAutoMovieVector3 = prepareMotionCaseSocket(
    { surfaces },
    { bones },
    "b",
    "gripRight",
  );
  TestValidator.predicate(
    "the socket on its shown bone",
    vclose(
      socket(0.5),
      { x: 1 + grip.point.x, y: 2 + grip.point.y, z: 3 + grip.point.z },
      1e-12,
    ),
  );
  TestValidator.equals("asked of the performance", asked, [["b", 0.5]]);
}
