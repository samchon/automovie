import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGuard,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_GUARD_LEVEL_TOLERANCE } from "./HUMAN_GUARD_LEVEL_TOLERANCE";

/** Read the leading foot and stance alignment from the entry ankles. */
export function readHumanGuardStance(
  context: {
    entry: {
      posture: Pick<IAutoMovieMotionHumanActionContext["entry"]["posture"], "yaw">;
      feet: Record<AutoMovieHumanSide, Pick<IAutoMovieMotionHumanActionContext["entry"]["feet"]["left"], "ankle">>;
    };
  },
): IAutoMovieMotionHumanGuard.IStance {
  const heading: IAutoMovieVector3 = AutoMovieEngineVector3.fromHeading(
    context.entry.posture.yaw,
  );
  const apart: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    context.entry.feet.right.ankle,
    context.entry.feet.left.ankle,
  );
  const ahead: number = AutoMovieEngineVector3.dot(apart, heading);
  const level: boolean = Math.abs(ahead) <= HUMAN_GUARD_LEVEL_TOLERANCE;
  const lead: AutoMovieHumanSide = !level && ahead > 0 ? "right" : "left";
  const span: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    { x: apart.x, y: 0, z: apart.z },
    lead === "right" ? 1 : -1,
  );
  const length: number = AutoMovieEngineVector3.length(span);
  return {
    lead,
    rear: lead === "left" ? "right" : "left",
    line: level || length === 0
      ? heading
      : AutoMovieEngineVector3.scale(span, 1 / length),
    length,
  };
}
