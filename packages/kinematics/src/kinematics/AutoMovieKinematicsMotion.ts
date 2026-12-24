import {
  AutoMovieGeometryExpressionChannelsOperations as Channels,
  AutoMovieGeometryRigOperations as Rig,
} from "@automovie/geometry";
import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";
import { AutoMoviePhysicsInspection } from "@automovie/physics";

import { presentation } from "../internal/effect-runtime/presentation";
import { prepareGarmentInspection } from "../internal/garment-inspection/prepareGarmentInspection";
import { sliceGarments } from "../internal/garment-inspection/sliceGarments";
import { garment } from "../internal/playback/garment";
import { constraintResult } from "../internal/rig/constraintResult";
import { prepareRig } from "../internal/rig/prepareRig";

/** What a picture needs beside the played motion of a staging. */
export namespace AutoMovieKinematicsMotion {
  /** Bind the family. It reads no declaration, so every request gets the same operations. */
  export function install(): () => Motion {
    const family: Motion = {
      author: {
        expression: (input) => constraintResult("$input.expression",
          () => Rig.prepareExpression(input, Channels.HUMAN_FACE_SHAPES)(input.expression, input.visemes, input.voiceEffort).weights),
        visemes: (input) => constraintResult("$input.visemes", () => Rig.visemeChannels(input, Channels.HUMAN_FACE_SHAPES)),
      },
      query: { prepareRig },
      audit: { inspection: AutoMoviePhysicsInspection },
      physics: { ...presentation, garment, prepareGarmentInspection, sliceGarments },
    };
    return () => family;
  }
}
