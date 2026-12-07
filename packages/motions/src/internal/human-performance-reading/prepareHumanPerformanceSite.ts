import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  findHumanProp,
} from "../action-placement";
import { prepareHumanPropSite } from "../object-articulation/prepareHumanPropSite";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { readStagedHangHold } from "../suspension-exercise/readStagedHangHold";
import {
  prepareHumanPerformanceProp,
} from "./prepareHumanPerformanceProp";

/**
 * A named point of a prop as a world frame at a film second: where the prop
 * itself places a part it moves (`IAutoMovieMotionHumanProp.point`, a pedal on
 * its crank, a stirrup on a trotting horse), with the performance's
 * articulation state at that second composed on it, its rotation the part's
 * own or else the prop's; otherwise the prop's displayed frame composed with
 * the point's own frame on the externally posed material (the same state
 * composed on it), the driven articulation, or the rest model. A contact planted on a moving part is held in that part's
 * frame. A point the prop names without a frame keeps the prop's own rotation.
 * Parameter self: The performance.
 * Parameter subject: The prop.
 * Parameter id: The point's name.
 * Returns: At film seconds, the point's world frame, metres.
 * When the prop or its point is unknown.
 */
export function prepareHumanPerformanceSite(
  self: IHumanPerformanceState,
  subject: string,
  id: string,
): (t: number) => IAutoMovieRigidTransform {
  const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, subject);
  if (state === undefined)
    return (): never => {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "support",
      value: subject,
      reason: `no prop ${subject} is in the performance`,
      fix: "name a prop of the performance",
    });
  };
  const frame: IAutoMovieMotionHumanPropReader["frame"] =
    prepareHumanPerformanceProp(self, subject);
  const staged: ReturnType<typeof readStagedHangHold> = readStagedHangHold(
    subject,
    id,
  );
  if (staged === undefined) return prepareHumanPropSite(state, frame, id);

  const base: ReturnType<typeof prepareHumanPropSite> =
    prepareHumanPropSite(state, frame, staged.of.site);
  const { transform, axes } = staged;
  return prepareHumanPropSite(
    state,
    frame,
    id,
    (t): IAutoMovieRigidTransform => {
      const here: IAutoMovieRigidTransform = base(t);
      return axes === "world"
        ? {
            position: AutoMovieEngineVector3.add(
              here.position,
              transform.position,
            ),
            rotation: AutoMovieEngineQuaternion.normalize(
              AutoMovieEngineQuaternion.multiply(
                here.rotation,
                transform.rotation,
              ),
            ),
          }
        : AutoMovieEngineRigidTransform.prepareCompose(here)(transform);
    },
  );
}
