import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPartCustodyShare,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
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
import { compileTabletopMove } from "./compileTabletopMove";

/** One stop-to-stop course for both grips, using the displayed prop at entry. */
export function prepareTabletopMove(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrying.ISlide | AutoMovieMotionHumanCarrying.IVertical>,
  direction: "slide" | "lift" | "lower",
): ReturnType<typeof compileTabletopMove> {
  const params: typeof context.params = context.params;
  const entry: ReturnType<typeof AutoMovieMotionHumanEntry.base> =
    AutoMovieMotionHumanEntry.base(context, ["standing", "seated"]);
  if (!entry.success) return entry;
  const timing: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"travel", "arrive">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "travel", length: params.seconds, fixed: true, event: false },
      ],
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
      "height",
      params.height,
      direction === "lift"
        ? {
            kind: "range",
            minimum: origin.position.y,
            maximum: null,
            open: "minimum",
            unit: "m",
          }
        : {
            kind: "range",
            minimum: null,
            maximum: origin.position.y,
            open: "maximum",
            unit: "m",
          },
    );
    if (!height.success) return withContactWarnings(height, timing, pose);
  }
  const share: IAutoMovieMotionHumanPartCustodyShare<Instant> = {
    type: "custodyShare",
    get props(): IAutoMovieMotionHumanPartCustodyShare<Instant>["props"] {
      const release: Pick<IAutoMovieMotionHumanCustody.IHolder<Instant>, "end"> =
        direction === "lower" ? { end: "arrive" } : {};
      return {
        prop: params.prop,
        frame: WORLD,
        holders: [
          { side: "left", site: params.leftSite, ...release },
          { side: "right", site: params.rightSite, ...release },
        ],
        path: [
          { time: "start", pose: origin },
          {
            time: "arrive",
            pose: {
              rotation: origin.rotation,
              position: "to" in params
                ? { x: params.to.x, y: origin.position.y, z: params.to.z }
                : { ...origin.position, y: params.height },
            },
          },
        ],
      };
    },
  };
  return withContactWarnings(
    compileTabletopMove(context, {
      clocks: [timing.value],
      operands: [share],
      ...(direction === "lower" ? {} : { interrupts: INTERRUPTS }),
    }),
    timing,
    pose,
  );
}
