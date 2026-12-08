import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import type { IHumanStandFeet } from "./IHumanStandFeet";
import type { IHumanStandFoot } from "./IHumanStandFoot";
import { prepareFoot } from "./prepareFoot";
import { preparePlaceStandFoot } from "./preparePlaceStandFoot";

/**
 * A quiet stance's feet from the displayed entry, flattened by rolling about the
 * displayed bearing socket, as data (`placeStandFoot` reads them at a ratio).
 * Parameter body: The body.
 * Returns: The feet of a displayed state at a quiet heading, degrees.
 */
export function prepareStandFeet(
  body: IAutoMovieMotionHumanBody,
): (entry: IAutoMovieMotionHumanEntryState, yaw: number) => IHumanStandFeet {
  const leftFoot: ReturnType<typeof prepareFoot> = prepareFoot(body, "left");
  const rightFoot: ReturnType<typeof prepareFoot> = prepareFoot(body, "right");
  const placeLeft: ReturnType<typeof preparePlaceStandFoot> =
    preparePlaceStandFoot(body, "left");
  const placeRight: ReturnType<typeof preparePlaceStandFoot> =
    preparePlaceStandFoot(body, "right");
  return (entry, yaw) => {
    const wantsLeft: boolean = entry.feet.left.planted;
    const wantsRight: boolean = entry.feet.right.planted;
    let leftToes: number | undefined;
    let rightToes: number | undefined;
    if (wantsLeft || wantsRight)
      for (const joint of entry.pose.joints) {
        if (wantsLeft && joint.bone === "leftToes")
          leftToes ??= joint.flexion ?? 0;
        else if (wantsRight && joint.bone === "rightToes")
          rightToes ??= joint.flexion ?? 0;
        if (
          (!wantsLeft || leftToes !== undefined) &&
          (!wantsRight || rightToes !== undefined)
        )
          break;
      }
    const leftSockets: readonly IAutoMovieMotionHumanFoot.ISocket[] = entry.feet
      .left.planted
      ? leftFoot.sockets(entry.pose)
      : [];
    const rightSockets: readonly IAutoMovieMotionHumanFoot.ISocket[] = entry
      .feet.right.planted
      ? rightFoot.sockets(entry.pose)
      : [];
    const heights: readonly number[] = [...leftSockets, ...rightSockets].map(
      (s: IAutoMovieMotionHumanFoot.ISocket): number => s.point.y,
    );
    const floor: number =
      entry.feet.left.planted || entry.feet.right.planted
        ? Math.min(...heights)
        : 0;
    const left: IHumanStandFoot = entry.feet.left.planted
      ? leftFoot.planted(entry, leftSockets, leftToes ?? 0)
      : leftFoot.placed(entry, yaw, floor);
    const right: IHumanStandFoot = entry.feet.right.planted
      ? rightFoot.planted(entry, rightSockets, rightToes ?? 0)
      : rightFoot.placed(entry, yaw, floor);
    return {
      yaw,
      left,
      right,
      flat: {
        left: placeLeft(left)(1).ankle,
        right: placeRight(right)(1).ankle,
      },
    };
  };
}
