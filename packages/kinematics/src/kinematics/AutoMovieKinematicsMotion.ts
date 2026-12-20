import { AutoMovieHumanPhysicalStandingPose } from "@automovie/human";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionMoved,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import { AutoMoviePhysicsInspection } from "@automovie/physics";

import { installAudit } from "../internal/audit/installAudit";
import { judgeCondition } from "../internal/audit/judgeCondition";
import { prepareClip } from "../internal/clip/prepareClip";
import { presentation } from "../internal/effect-runtime/presentation";
import { pinStance } from "../internal/motion-planting/pinStance";
import { frame } from "../internal/performance/frame";
import { installPerformance } from "../internal/performance/installPerformance";
import { registerPhaseClock } from "../internal/performance/registerPhaseClock";
import { garment } from "../internal/playback/garment";
import { installRecording } from "../internal/playback/installRecording";
import { installSimulation } from "../internal/playback/installSimulation";
import { installProgram } from "../internal/program/installProgram";
import { constraintResult } from "../internal/rig/constraintResult";
import { prepareExpression } from "../internal/rig/prepareExpression";
import { preparePlayback } from "../internal/rig/preparePlayback";
import { prepareRig } from "../internal/rig/prepareRig";
import { validatePose } from "../internal/rig/validatePose";
import { visemeChannels } from "../internal/rig/visemeChannels";
import { prepareScene } from "../internal/scene-graph/resolve/prepareScene";

function movements(
  source: IAutoMoviePerformanceReader.ISource | readonly IAutoMovieMotionMoved[],
): source is readonly IAutoMovieMotionMoved[] {
  return Array.isArray(source);
}

/** Motion queries and film-clock readers over one compiler snapshot. */
export namespace AutoMovieKinematicsMotion {
  /** Register shared data queries once, then bind each request outside tracked execution. */
  export function install(
    registry: IAutoMovieCompilerRegistry,
  ): (request: IAutoMovieCompilerRequest) => Motion {
    const clock = registerPhaseClock(registry);
    const bindProgram = installProgram(registry, clock);
    const bindPerformance = installPerformance(registry, clock);
    const bindSimulation = installSimulation(registry);
    return (request) => {
      const { diagnostic, ...performance } = bindPerformance(request);
      const { simulate, simulation } = bindSimulation(request);
      return {
        inspection: { ...AutoMoviePhysicsInspection, simulation },
        frame,
        validatePose,
        prepareRig,
        preparePlayback,
        prepareScene,
        pinStance,
        garment,
        ...presentation,
        visemes: (input) => constraintResult("$input.visemes", () => visemeChannels(input)),
        expression: (input) => constraintResult("$input.expression",
          () => prepareExpression(input)(input.expression, input.visemes).weights),
        fitStanding: AutoMovieHumanPhysicalStandingPose.fit,
        prepareClip,
        simulate,
        ...bindProgram(request),
        ...performance,
        prepare: diagnostic,
        ...installRecording(request, performance.prepare),
        ...installAudit(performance),
        judge(source, condition) {
          if (movements(source)) return judgeCondition(null, source.flatMap((row) => row.bodies), condition);
          const reader = performance.prepare(source);
          return reader.success ? judgeCondition(reader.value, [], condition) : reader;
        },
      };
    };
  }
}
