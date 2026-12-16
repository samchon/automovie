import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanIntercept,
} from "../../primitives/human/authoring/reach/AutoMovieMotionHumanIntercept";
import type {
  AutoMovieMotionHumanCourt,
} from "../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import type { PrepareHumanBase } from "../part-composition/PrepareHumanBase";
import { prepareHumanBaseWithPart } from "../part-composition/prepareHumanBaseWithPart";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { CATCH_ACCEPTS } from "./prepare-court-stage-catch/CATCH_ACCEPTS";
import { CATCH_INTERRUPTS } from "./prepare-court-stage-catch/CATCH_INTERRUPTS";
import {
  PAIRED_CATCH_INTERRUPTS,
} from "./prepare-court-stage-catch/PAIRED_CATCH_INTERRUPTS";
import { prepareCatchOverlay } from "./prepare-court-stage-catch/prepareCatchOverlay";

/** Prepare the launch reception with the requested hand or both palms. */
export function prepareCourtStageCatch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCourt.IStageCatch>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const params: AutoMovieMotionHumanCourt.IStageCatch = context.params;
  const paired: boolean = params.hands !== undefined;
  const received: ReturnType<typeof AutoMovieMotionHumanIntercept.preparePaired> | ReturnType<typeof AutoMovieMotionHumanIntercept.prepareSingle> = params.hands !== undefined
    ? AutoMovieMotionHumanIntercept.preparePaired(context, params)
    : AutoMovieMotionHumanIntercept.prepareSingle(context, {
        ...params,
        anticipation: 0.1,
        recovery: 1.15,
      });
  if (received.value === null) return noHumanMotionValue(received);
  const { phases, base }: typeof received.value = received.value;
  const part: IAutoMovieMotionHumanAuthoring.IPartOutcome = received.success
    ? received.value.part
    : {
        success: false,
        value: "part" in received.value ? received.value.part : null,
        errors: received.errors,
      };
  const prepare: PrepareHumanBase = context.carrier === undefined
    ? prepareHumanBaseWithPart
    : prepareCatchOverlay;
  return withContactWarnings(
    prepare(context, {
      clocks: [phases],
      parts: [base, part],
      family: "catchObject",
      ...(received.success ? {
        decisive: "contact",
        interrupts: paired ? PAIRED_CATCH_INTERRUPTS : CATCH_INTERRUPTS,
        accepts: CATCH_ACCEPTS,
      } : {}),
    }),
    received,
  );
}
