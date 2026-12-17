import type { IAutoMovieMotionError } from "@automovie/interface";

import type { IMotionStrokeTransport } from "./IMotionStrokeTransport";
import type { IMotionTracedTransport } from "./IMotionTracedTransport";

/**
 * Lower the two transports around a traced contact. Only the approach may
 * consume the trace. Withdrawal consumes the approach's admitted output.
 */
export function compileStrokeTransport(
  start: string = "strokeStart",
  end: string = "strokeEnd",
): (stroke: IMotionTracedTransport) => IMotionStrokeTransport {
  return (stroke: IMotionTracedTransport): IMotionStrokeTransport => {
    const { side, traced, phases }: IMotionTracedTransport = stroke;
    const strokeStart: number = phases.time(start);
    const strokeEnd: number = phases.time(end);
    const approach: ReturnType<IMotionTracedTransport["transport"]> = stroke.transport(
      {
        part: traced,
        stretches: true,
        side,
        span: {
          start: phases.time("start"),
          ready: strokeStart,
          relax: strokeStart,
          end: strokeStart,
        },
      },
    );
    const approachWarnings: readonly IAutoMovieMotionError[] = [
      ...stroke.warnings,
      ...(approach.warnings ?? []),
    ];
    if (!approach.success)
      return { strokeStart, strokeEnd, approach, approachWarnings };
    const withdrawal: ReturnType<IMotionTracedTransport["transport"]> = stroke.transport(
      {
        part: approach.value,
        stretches: true,
        side,
        span: {
          start: strokeEnd,
          ready: strokeEnd,
          relax: strokeEnd,
          end: phases.end,
        },
      },
    );
    return { strokeStart, strokeEnd, approachWarnings, withdrawal };
  };
}
