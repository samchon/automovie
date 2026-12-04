import type {
  IAutoMovieMotionHumanActionContext,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
  IAutoMovieMotionHumanFrame,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import { BALLET_POSITIONS_HEEL } from "./BALLET_POSITIONS_HEEL";
import { BALLET_POSITIONS_SECOND } from "./BALLET_POSITIONS_SECOND";
import { BALLET_POSITIONS_FOURTH } from "./BALLET_POSITIONS_FOURTH";
import { BALLET_POSITIONS_WIDTH } from "./BALLET_POSITIONS_WIDTH";

/**
 * The feet in a position.
 * Parameter context: The action's context, read for the entry stance.
 * Parameter position: One to five.
 * Parameter turnout: Each foot's turn out, degrees.
 * Parameter front: The working foot, in front in third, fourth and fifth.
 * Returns: Each foot's flat placement.
 */
export function balletPositionsFeet(
  context: Pick<IAutoMovieMotionHumanActionContext, FeetContext>,
  position: number,
  turnout: number,
  front: AutoMovieHumanSide,
): Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> {
  const body: IAutoMovieMotionHumanBody = context.body;
  const yaw: number = context.entry.posture.yaw;
  const heels: Record<AutoMovieHumanSide, IAutoMovieVector3> = relations(
    position,
    turnout,
    front,
    body.measure.footLength,
  ); // Centre the pair on the entry's feet.
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    heels.left,
    heels.right,
  )(0.5);
  const floor: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    prepareHumanFootPoint(body, "left", "heel")()(context.entry.feet.left),
    prepareHumanFootPoint(body, "right", "heel")()(context.entry.feet.right),
  )(0.5);
  const frame: IAutoMovieMotionHumanFrame.IFloor =
    AutoMovieMotionHumanFrame.floor(floor, yaw);
  const pivots: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanFootPivotPlacement>
  > = {
    left: prepareHumanFootPivotPlacement(body, "left", {
      type: "socket",
      socket: "heel",
    }),
    right: prepareHumanFootPivotPlacement(body, "right", {
      type: "socket",
      socket: "heel",
    }),
  };
  function placed(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    return pivots[side](
      frame.point(AutoMovieEngineVector3.subtract(heels[side], centre)),
      yaw + out(side, turnout),
      0,
    );
  }
  return { left: placed("left"), right: placed("right") };
}

/**
 * A foot's turn from the heading, degrees: outward, so positive for the left
 * foot.
 */
function out(side: AutoMovieHumanSide, turnout: number): number {
  return side === "left" ? turnout : -turnout;
}

/**
 * The heels' points in the dancer's floor frame (x to the left, z ahead),
 * foot lengths scaled to metres.
 */
function relations(
  position: number,
  turnout: number,
  front: AutoMovieHumanSide,
  fl: number,
): Record<AutoMovieHumanSide, IAutoMovieVector3> {
  if (position === 1 || position === 2) {
    const half: number = ((position === 1 ? BALLET_POSITIONS_HEEL : BALLET_POSITIONS_SECOND) * fl) / 2;
    return { left: { x: half, y: 0, z: 0 }, right: { x: -half, y: 0, z: 0 } };
  }
  const back: AutoMovieHumanSide = front === "left" ? "right" : "left";
  const angle: number = (out(back, turnout) * Math.PI) / 180;
  const rear: IAutoMovieVector3 = {
    x: ((back === "left" ? 1 : -1) * BALLET_POSITIONS_HEEL * fl) / 2,
    y: 0,
    z: 0,
  };
  const reach: number = (position === 3 ? 0.5 : 1) * fl;
  const ahead: number = (position === 4 ? BALLET_POSITIONS_FOURTH : BALLET_POSITIONS_WIDTH) * fl;
  const lead: IAutoMovieVector3 = {
    x: rear.x + Math.sin(angle) * reach,
    y: 0,
    z: rear.z + Math.cos(angle) * reach + ahead,
  };
  return front === "left"
    ? { left: lead, right: rear }
    : { left: rear, right: lead };
}

/**
 * The alternatives of `FeetContext`'s site.
 */
type FeetContext = "body" | "entry";
