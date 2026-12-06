import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import type { prepareRefitHumanPosture } from "../../body-kinematics/prepareRefitHumanPosture";
import type { preparePosedHumanFrame } from "../../frame-composition/preparePosedHumanFrame";
import type { CarryAdmission } from "./CarryAdmission";
import type { Evaluate } from "./Evaluate";
import type { IDisplayOverlay } from "./IDisplayOverlay";
import type { IEvaluationSource } from "./IEvaluationSource";

/**
 * What an action's display is built from.
 */
export interface IDisplay {
  /** The person and action facts its evaluations read. */
  source: IEvaluationSource;

  /** Whether the person holds anything. */
  holding: boolean;

  /** The body it is fitted on. */
  body: IAutoMovieMotionHumanBody;

  /** The already placed source tracks. */
  base: IAutoMovieMotionHumanPreparedPart;

  /** The layers that follow the overlays. */
  layers: readonly IAutoMovieMotionHumanPreparedPart[];

  /** The film second its span ends. */
  end: number;

  /** The overlays its span meets, in placement order. */
  overlays: readonly IDisplayOverlay[];

  /** The individual limb fits prepared for the body. */
  single: ReturnType<typeof prepareRefitHumanPosture>["single"];

  /** The carried hand and its anchor checked on the displayed pose. */
  admitCarry: CarryAdmission;

  /** The unoverlaid evaluation shared with the action's own display. */
  evaluate: Evaluate;

  /** A leaf's posture in this display body's frame. */
  posed: ReturnType<typeof preparePosedHumanFrame>;

  /** The launching hands' inherited joints before any track writes them. */
  beneath: IAutoMovieMotionHumanPosture | undefined;
}
