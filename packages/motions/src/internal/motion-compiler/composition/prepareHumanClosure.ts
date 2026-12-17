import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartHandClose,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { defaultsNumber } from "../../defaults/defaultsNumber";
import { handClose } from "../../hand/handClose";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { humanOperandPath } from "./humanOperandPath";

/** Consume the aperture only after the reaching posture and its support have been admitted. */
export function prepareHumanClosure<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  input: IAutoMovieMotionHumanPartHandClose<Instant>,
  index: number,
  group?: number,
): ReturnType<typeof handClose<Instant>> {
  const approach: typeof input.approach = input.approach;
  const props: typeof input.props = input.props;
  if (approach !== undefined && props.open !== undefined)
    return refuseHumanMotion({
      kind: "parameter", axis: `${humanOperandPath(index, group)}.approach`,
      value: approach.start, reason: "two opening paths precede the same closure",
      fix: "supply an aperture or an opening preset, never both",
    }, context.offset);
  const peak: ReturnType<typeof defaultsNumber> | undefined = approach === undefined
    ? undefined
    : defaultsNumber(context, { key: "grip.preshapePeak" });
  const result: ReturnType<typeof handClose<Instant>> = handClose(
    context,
    { ...props, phases },
    approach === undefined
      ? undefined
      : {
          start: phases.time(approach.start),
          peakRatio: peak!.value,
          joints: approach.joints,
        },
  );
  if (!result.success) return result;
  const omit: boolean = input.events === "none";
  if (peak === undefined && !omit) return result;
  return { ...result, value: {
    ...result.value,
    ...(omit && { events: [] }),
    ...(peak !== undefined && { defaults: [...result.value.defaults, peak.use] }),
  } };
}
