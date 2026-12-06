import type { IAutoMovieMotionHumanPreparedContact } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { prepareReadHumanSupports } from "./prepareReadHumanSupports";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { preparedMotion } from "../../../../../test/src/features/internal/prepared/preparedMotion";
import { vclose } from "../../../../../test/src/features/internal/vclose";

/**
 * The prepared support reader returns the contacts open as an action is left
 * at a film second. Interior windows release at their end share. A contact
 * that reaches the last share remains open. Grips and strikes do not count.
 * Each bearing contact retains its support frame, region, socket and load.
 *
 * A plan from 2 s lasting 4 s: the left foot planted over shares 0 to 0.5, the
 * right foot from 0.25 to 1, the right hand gripping and the left hand striking
 * throughout.
 *
 * Scenarios:
 *
 * 1. Before any action, both feet on the ground.
 * 2. At 3 s, share 0.25: both feet, not the grip or the strike.
 * 3. Before 4 s both feet bear. At 4 s the left foot's window releases.
 * 4. At 5 s, share 0.75: the right foot alone.
 * 5. At 1 s and 9 s the share is held at 0 and 1: the left foot, then the right.
 * 6. The left foot keeps the named stirrup, sole region, ball socket and zero
 *    load. The right foot keeps its explicit foot-local offset and leaves its
 *    other optional fields unassigned.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names default feet, half-open interior shares and a retained terminal share, grip and strike exclusion, and retained contact metadata.
 * @evidence contracts/development/testing.md#behavioral-verification Binds support readers with no prior action and with prepared contacts, then checks membership, the stirrup, foot offset, region, socket and load.
 * @evidence contracts/development/testing.md#independent-expectations At film second 3, the right foot begins bearing at share 0.25. At second 4 the left foot releases at share 0.5. Seconds 1 and 9 clamp to shares 0 and 1.
 */
export function test_motions_perform_segment_entry_supports(): void {
  // 1. No action.
  TestValidator.equals(
    "both feet on the ground before any action",
    prepareReadHumanSupports(undefined)(0),
    [
      { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
      { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
    ],
  );

  // 2 to 5. The windows open at a share.
  const supports = prepareReadHumanSupports({
    offset: 2,
    motion: {
      ...preparedMotion.of([]),
      end: 4,
      contacts: [
        {
          ...window("leftFoot", "plant", 0, 0.5),
          support: { kind: "prop", subject: "horse", point: "leftStirrup" },
          region: "soleLeft",
          socket: "ball",
          load: 0,
        },
        {
          ...window("rightFoot", "plant", 0.25, 1),
          socket: { x: 0, y: -1 / 16, z: 1 / 8 },
        },
        window("rightHand", "grip", 0, 1),
        window("leftHand", "strike", 0, 1),
      ],
    },
  });
  function parts(seconds: number): string[] {
    return supports(seconds).map(({ part }): string => part);
  }
  TestValidator.equals(
    "the open windows at each share",
    [parts(3), parts(3.999), parts(4), parts(5), parts(1), parts(9)],
    [
      ["leftFoot", "rightFoot"],
      ["leftFoot", "rightFoot"],
      ["rightFoot"],
      ["rightFoot"],
      ["leftFoot"],
      ["rightFoot"],
    ],
  );

  const [left, right] = supports(3);
  TestValidator.predicate(
    "entry retains the material frame and the optional contact metadata",
    left !== undefined &&
      left.support.kind === "prop" &&
      left.support.subject === "horse" &&
      left.support.point === "leftStirrup" &&
      left.region === "soleLeft" &&
      left.socket === "ball" &&
      left.load !== undefined &&
      nclose(left.load, 0, 0) &&
      right !== undefined &&
      right.region === undefined &&
      right.load === undefined &&
      right.socket !== undefined &&
      right.socket !== "heel" &&
      right.socket !== "ball" &&
      right.socket !== "toe" &&
      right.socket.type === undefined &&
      vclose(right.socket, { x: 0, y: -1 / 16, z: 1 / 8 }, 0),
  );
}

/** A contact window over shares of the plan. */
function window(
  part: IAutoMovieMotionHumanPreparedContact["part"],
  kind: IAutoMovieMotionHumanPreparedContact["kind"],
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedContact {
  return { part, kind, start, end, support: { kind: "ground" } };
}
