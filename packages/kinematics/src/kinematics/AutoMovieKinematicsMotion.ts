import {
  AutoMovieGeometryExpressionChannelsOperations as Channels,
  AutoMovieGeometryRigOperations as Rig,
} from "@automovie/geometry";
import { AutoMovieHumanPhysicalStandingPose } from "@automovie/human";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionMoved,
  IAutoMoviePerformanceReader,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";
import {
  AutoMoviePhysicsPhysicalAirOperations as Air,
  AutoMoviePhysicsInspection,
} from "@automovie/physics";

import { installAudit } from "../internal/audit/installAudit";
import { judgeCondition } from "../internal/audit/judgeCondition";
import { prepareClip } from "../internal/clip/prepareClip";
import { prepareClothExchange } from "../internal/cloth-exchange/prepareClothExchange";
import { presentation } from "../internal/effect-runtime/presentation";
import { prepareGarmentInspection } from "../internal/garment-inspection/prepareGarmentInspection";
import { sliceGarments } from "../internal/garment-inspection/sliceGarments";
import { pinStance } from "../internal/motion-planting/pinStance";
import { prepareEntityDraw } from "../internal/movement/prepareEntityDraw";
import { frame } from "../internal/performance/frame";
import { installPerformance } from "../internal/performance/installPerformance";
import { registerPhaseClock } from "../internal/performance/registerPhaseClock";
import { garment } from "../internal/playback/garment";
import { installGarmentLevels } from "../internal/playback/installGarmentLevels";
import { installRecording } from "../internal/playback/installRecording";
import { installReplay } from "../internal/playback/installReplay";
import { installSimulation } from "../internal/playback/installSimulation";
import { installProgram } from "../internal/program/installProgram";
import { ballistic } from "../internal/projectile-flight/ballistic";
import { harmonicRelease } from "../internal/projectile-flight/harmonicRelease";
import { constraintResult } from "../internal/rig/constraintResult";
import { preparePlayback } from "../internal/rig/preparePlayback";
import { prepareRig } from "../internal/rig/prepareRig";
import { prepareScene } from "../internal/scene-graph/resolve/prepareScene";
import { certifyTrackClearance } from "../internal/track-clearance/certifyTrackClearance";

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
    const solveMaterial = installReplay(registry);
    const bindPerformance = installPerformance(registry, clock, solveMaterial);
    const bindGarmentLevels = installGarmentLevels(registry, solveMaterial);
    const bindSimulation = installSimulation(registry);
    return (request) => {
      const {
        prepare, diagnostic, performers, branch, diagnose, stepOver, ...read
      } = bindPerformance(request);
      const { simulate, simulation } = bindSimulation(request);
      const { record, replay, ...simulated } = installRecording(
        request,
        prepare,
      );
      const { boundWindow, ...audited } = installAudit({ prepare, performers });
      const author: Motion["author"] = {
        prepare: diagnostic,
        branch,
        ...bindProgram(request),
        pinStance,
        fitStanding: AutoMovieHumanPhysicalStandingPose.fit,
        expression: (input) => constraintResult("$input.expression",
          () => Rig.prepareExpression(input, Channels.HUMAN_FACE_SHAPES)(input.expression, input.visemes, input.voiceEffort).weights),
        visemes: (input) => constraintResult("$input.visemes", () => Rig.visemeChannels(input, Channels.HUMAN_FACE_SHAPES)),
      };
      const query: Motion["query"] = {
        ...read,
        frame,
        boundWindow,
        record,
        replay,
        prepareRig,
        preparePlayback,
        prepareScene,
        prepareClip,
        prepareEntityDraw,
      };
      const audit: Motion["audit"] = {
        ...audited,
        inspection: { ...AutoMoviePhysicsInspection, simulation },
        diagnose,
        stepOver,
        validatePose: Rig.validatePose,
        certifyTrackClearance,
        judge(source, condition) {
          if (movements(source))
            return judgeCondition(null, source.flatMap((
            row,
          ) => row.bodies), condition);
          const reader = prepare(source);
          return reader.success
            ? judgeCondition(reader.value, [], condition)
            : reader;
        },
      };
      const physics: Motion["physics"] = {
        ...presentation,
        ...simulated,
        simulate,
        ballistic,
        harmonicRelease,
        freeFallTime: (drop) =>
          constraintResult("$input.drop", () => Air.freeFallTime(drop)),
        garment,
        prepareClothExchange,
        prepareGarmentInspection,
        sliceGarments,
        prepareGarmentLevels: bindGarmentLevels(request, prepare),
      };
      return { author, query, audit, physics };
    };
  }
}
