import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { retimeHumanPart } from "../../prepared-motion-travel/retimeHumanPart";
import type { IMotionDelayedStroke } from "./IMotionDelayedStroke";
import { compileMotionEntry } from "./compileMotionEntry";

/**
 * Enter both clocks in order. The source enters under its own gesture,
 * while the destination carries the contacts through the delay and hold.
 * A refused source cannot demand the placement pass or its timing fields.
 */
export function compileDelayedStroke(): (
  context: IAutoMovieMotionHumanActionContext,
  request: IMotionDelayedStroke,
) => { base: IAutoMovieMotionHumanPreparedPart; placed: ReturnType<typeof retimeHumanPart> } {
  const entry: ReturnType<typeof compileMotionEntry> = compileMotionEntry({});
  return (
    context: IAutoMovieMotionHumanActionContext,
    request: IMotionDelayedStroke,
  ): { base: IAutoMovieMotionHumanPreparedPart; placed: ReturnType<typeof retimeHumanPart> } => {
    const base: IAutoMovieMotionHumanPreparedPart = entry(
      context,
      request.phases,
    );
    const stroke: IMotionDelayedStroke["stroke"] = request.stroke;
    const entered: IAutoMovieMotionHumanPreparedPart = entry(
      request.strokeContext,
      stroke.phases,
    );
    const bound: ReturnType<typeof stroke.bind> = stroke.bind(stroke.phases, [
      entered,
    ]);
    if (!bound.success) return { base, placed: bound };
    const warnings: NonNullable<typeof bound.warnings> = [
      ...(bound.warnings ?? []),
    ];
    const placed: ReturnType<typeof retimeHumanPart> = retimeHumanPart(
      {
        ...bound.value.part,
        contacts: [],
        ...(base.ends === undefined ? {} : { ends: base.ends }),
      },
      {
        offset: request.delay,
        scale: 1,
        sourceEnd: stroke.phases.end,
        targetEnd: request.phases.end,
      },
    );
    return { base, placed: withContactWarnings(placed, { warnings }) };
  };
}
