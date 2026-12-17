import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAerial } from "../../templates/locomotion/airborne/AutoMovieMotionHumanAerial";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { prepareCanopyDescent } from "./prepareCanopyDescent";

/**
 * Stage free-fall, canopy inflation and descent to the touchdown instant.
 */
export function aerialCanopyDescent(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanAerial.ICanopyDescent>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const entry: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["airborne"],
  );
  if (!entry.success) return entry;
  const { canopy, keys }: AutoMovieMotionHumanAerial.ICanopyDescent = context.params;
  return prepareCanopyDescent(
    context,
    { props: context.params, canopy, keys, entry },
    {},
  );
}
