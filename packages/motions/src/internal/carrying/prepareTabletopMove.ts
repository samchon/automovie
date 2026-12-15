import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanCarrying } from "../../templates/interaction/carrying/AutoMovieMotionHumanCarrying";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { INTERRUPTS } from "./INTERRUPTS";
import type { Instant } from "./Instant";
import { WORLD } from "./WORLD";

/** One stop-to-stop course for both grips, using the displayed prop at entry. */
export function prepareTabletopMove(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrying.ISlide | AutoMovieMotionHumanCarrying.IVertical>,
  direction: "slide" | "lift" | "lower",
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const params: typeof context.params = context.params;
  const entry: ReturnType<typeof AutoMovieMotionHumanEntry.base> =
    AutoMovieMotionHumanEntry.base(context, ["standing", "seated"]);
  if (!entry.success) return entry;
  const timing: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"travel", "arrive">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{ name: "travel", length: params.seconds, fixed: true, event: false }],
      names: { end: "arrive" },
    });
  if (!timing.success) return timing;
  const pose: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> =
    AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "root", entity: params.prop },
    })(0);
  if (!pose.success) return withContactWarnings(pose, timing);
  const origin: IAutoMovieRigidTransform = pose.value;
  if ("height" in params) {
    const height: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      "height", params.height,
      direction === "lift"
        ? { kind: "range", minimum: origin.position.y, maximum: null, open: "minimum", unit: "m" }
        : { kind: "range", minimum: null, maximum: origin.position.y, open: "maximum", unit: "m" },
    );
    if (!height.success) return withContactWarnings(height, timing, pose);
  }
  const arrival: IAutoMovieRigidTransform = {
    rotation: origin.rotation,
    position: "to" in params
      ? { x: params.to.x, y: origin.position.y, z: params.to.z }
      : { ...origin.position, y: params.height },
  };
  const phases: IAutoMovieMotionHumanPhases<Instant> = timing.value;
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(context, { phases });
  const release: Pick<IAutoMovieMotionHumanCustody.IHolder<Instant>, "end"> =
    direction === "lower" ? { end: "arrive" } : {};
  return withContactWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base,
    decisive: "arrive",
    ...(direction === "lower" ? {} : { interrupts: INTERRUPTS }),
    parts: [
      AutoMovieMotionHumanCustody.share<Instant>(
        AutoMovieMotionHumanAuthoring.over(context, [base]),
        {
          phases,
          prop: params.prop,
          frame: WORLD,
          holders: [
            { side: "left", site: params.leftSite, ...release },
            { side: "right", site: params.rightSite, ...release },
          ],
          path: [{ time: "start", pose: origin }, { time: "arrive", pose: arrival }],
        },
      ),
    ],
  }), timing, pose);
}
