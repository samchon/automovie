import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { expectHumanBase } from "../entry-support/expectHumanBase";
import { prepareBasePump } from "../prepared-tracks/prepareBasePump";

/**
 * Pump from a moving swing seat using its published turning instants.
 */
export function basePump<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IPump<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  expectHumanBase(context, "seated");
  return prepareBasePump(
    context,
    props,
    AutoMovieMotionHumanBase.entered(context, props),
  );
}
