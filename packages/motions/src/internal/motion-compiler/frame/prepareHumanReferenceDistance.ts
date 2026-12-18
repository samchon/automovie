import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieResult,
} from "@automovie/interface";

import { withStageWarnings } from "../diagnostics/withStageWarnings";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";

/** Read the distance between two prepared frame origins at the same second. */
export function prepareHumanReferenceDistance(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanFrame.IDistanceProps, "from" | "to">,
): (t: number) => IAutoMovieResult<number, IAutoMovieMotionError, null> {
  type IDistance = IAutoMovieResult<number, IAutoMovieMotionError, null>;
  const from: ReturnType<typeof prepareReferenceFrameAt> = prepareReferenceFrameAt(
    context,
    { target: props.from },
  );
  const to: ReturnType<typeof prepareReferenceFrameAt> = prepareReferenceFrameAt(
    context,
    { target: props.to },
  );
  return (t: number): IDistance => {
    const first: ReturnType<typeof from> = from(t);
    const last: ReturnType<typeof to> = to(t);
    if (!first.success || !last.success)
      return withStageWarnings<IDistance>({
        success: false, value: null,
        errors: [...(first.success ? [] : first.errors), ...(last.success ? [] : last.errors)],
      }, first, last);
    return withStageWarnings(
      {
        ...last,
        value: AutoMovieCoreVector3.distance(
          first.value.position,
          last.value.position,
        ),
      },
      first,
    );
  };
}
