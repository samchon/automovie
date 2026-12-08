import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { HumanAimReader } from "./HumanAimReader";
import { heading } from "./prepare-human-aim-target/heading";
import { preparePersonAim } from "./prepare-human-aim-target/preparePersonAim";
import { preparePointAim } from "./prepare-human-aim-target/preparePointAim";
import { preparePropAim } from "./prepare-human-aim-target/preparePropAim";
import { prepareSelfAim } from "./prepare-human-aim-target/prepareSelfAim";

/*
 * A target's world point and outward normal at a film second: a person's
 * region, the performer's own, a prop's point, a point of the world or of the
 * performer's frame, or the virtual opponent of no target.
 */
/**
 * A target's world point and outward normal at a film second. Another
 * performer's region is read one reaction time earlier; a target naming the
 * aiming performer uses their supplied own-body frame instead.
 * Parameter target: The target.
 * Parameter meetings: The instant each partner of the aiming action's own
 * parallel group is read no later than, the end of their placed actions
 * when the action was placed, for a partner whose part still waited, so the
 * aim reads the same pose whenever it is asked.
 * Parameter own: The aiming person: their body for `point` targets in the
 * performer frame and `none`, their body and bones for `self`, and their
 * subject for a `person` that names them (read as `self`).
 * Returns: The reader of the aim at a film second on the aiming person's
 * posture then.
 */
export function prepareHumanAimTarget(
  self: IHumanPerformanceState,
  target: IAutoMovieMotionTarget,
  own: IAutoMovieMotionHumanPerformanceAim.IOwn,
  meetings?: readonly (number | undefined)[],
): HumanAimReader {
  switch (target.kind) {
    case "person":
      return preparePersonAim(self, target, own, meetings);
    case "self":
      return prepareSelfAim(own, target.region);
    case "prop":
      return preparePropAim(self, target, own);
    case "point":
      return preparePointAim(target, own);
    case "none": {
      const { line, range } = target;
      const y: number =
        line === "low"
          ? own.heights.low
          : line === "high"
            ? own.heights.high
            : own.heights.middle;
      return (
        _: number,
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionHumanPerformanceAim.IResult => {
        const forward: IAutoMovieVector3 = heading(posture.yaw);
        return {
          point: AutoMovieEngineVector3.add(
            { x: posture.root.x, y, z: posture.root.z },
            AutoMovieEngineVector3.scale(forward, range ?? own.range),
          ),
          normal: AutoMovieEngineVector3.scale(forward, -1),
        };
      };
    }
  }
}
