import {
  AutoMovieGeometryModel,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieError,
  IAutoMoviePartPerformance,
  IAutoMoviePartPlay,
  IAutoMovieResult,
  IAutoMovieStaging,
} from "@automovie/interface";

import { finding } from "../../diagnostics/finding";
import type { IDatabase } from "../../records/IDatabase";
import type { IView } from "../IView";
import type { IPartModelQueries } from "./IPartModelQueries";
import { createPartPlay } from "./createPartPlay";
import { nameStagedControls } from "./nameStagedControls";
import { toRelativePartFinding } from "./toRelativePartFinding";

/**
 * Compile and prepare a fixed-root `IAutoMoviePartPlay` handle over registered part models.
 *
 * Resolves every referenced `"part-model"`, validates requested ports and controls,
 * rewrites public control names into internal rig coordinates, compiles the staging via
 * the session's `staging.motion` query on the same snapshot, and prepares a zero-solve
 * playback reader.
 */
export function stagePartPerformance(
  request: IAutoMovieCompilerRequest,
  database: IDatabase,
  queries: IPartModelQueries,
  input: IAutoMoviePartPerformance,
): IAutoMovieResult<IAutoMoviePartPlay, IAutoMovieError, null> {
  if (input.seconds > 0 && input.seconds !== Infinity) {
    // Positive finite duration.
  } else {
    return {
      success: false,
      value: null,
      errors: [
        finding(
          "range",
          ["seconds"],
          [],
          input.seconds,
          "A positive playback duration in seconds",
          `Playback duration must be positive; received ${input.seconds} s.`,
          "Specify a positive duration in seconds.",
        ),
      ],
    };
  }

  if (!Object.hasOwn(input.bodies, input.body)) {
    return {
      success: false,
      value: null,
      errors: [
        finding(
          "reference",
          ["body"],
          [],
          input.body,
          "A body id listed in input.bodies",
          `Requested playback body "${input.body}" is not listed in bodies.`,
          "Select a body id present in input.bodies.",
        ),
      ],
    };
  }

  const targetModelId: string = input.bodies[input.body]!;
  let revision: number = 0;
  const compiledByBody: Map<string, IAutoMovieGeometryPartCompiled> = new Map();
  const warnings: IAutoMovieError[] = [];

  const preparedInput = request.run<
    {
      readonly staging: IAutoMovieStaging;
      readonly targetCompiled: IAutoMovieGeometryPartCompiled;
    },
    string,
    null
  >({ selection: { target: "part-model", id: targetModelId } }, (context) => {
    revision = database.seen(context).forest.revision;
    const errors: IAutoMovieCompilerFinding[] = [];

    for (const [bodyId, modelId] of Object.entries(input.bodies)) {
      const compiled = queries.compile(context, { id: modelId });
      if (compiled.warnings) warnings.push(...compiled.warnings);
      if (!compiled.success || compiled.value === null) {
        return {
          success: false,
          value: null,
          errors: compiled.success
            ? [
                {
                  domain: "compiler",
                  producer: "partModel.stage",
                  kind: "missing",
                  severity: "error",
                  path: "",
                  segments: ["bodies", bodyId],
                  sources: [],
                  iterations: [],
                  value: modelId,
                  expected: "A compiled part-model",
                  reason: `Part-model "${modelId}" for body "${bodyId}" produced no compiled structure.`,
                  fix: "Repair the referenced part-model before staging.",
                },
              ]
            : compiled.errors,
        };
      }
      compiledByBody.set(bodyId, compiled.value);
    }

    const targetCompiled: IAutoMovieGeometryPartCompiled =
      compiledByBody.get(input.body)!;

    // Validate requested ports and controls before compiling staging.
    const validated = AutoMovieGeometryModel.preparePart(
      targetCompiled,
      input.request,
    );
    if (!validated.success) {
      return {
        success: false,
        value: null,
        errors: validated.errors.map(toRelativePartFinding),
      };
    }

    const named = nameStagedControls(
      input.statements,
      compiledByBody,
      errors,
      ["statements"],
    );
    if (errors.length > 0) {
      return {
        success: false,
        value: null,
        errors: errors.map((e) =>
          toRelativePartFinding(e as IAutoMovieCompilerFinding<never>),
        ),
      };
    }

    const staging: IAutoMovieStaging = {
      type: "staging",
      id: `__part_stage_${input.body}`,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "__part_stage_end" },
      bodies: Object.entries(input.bodies).map(([bodyId, modelId]) => ({
        id: bodyId,
        rig: { type: "reference", target: "part-model", id: modelId },
        fixed: true,
        start: {
          in: { type: "world" },
          place: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      })),
      statements: [
        {
          type: "instant",
          id: "__part_stage_end",
          at: { type: "second", second: input.seconds },
        },
        ...named,
      ],
    };
    return { success: true, value: { staging, targetCompiled } };
  });

  if (!preparedInput.success) {
    return {
      success: false,
      value: null,
      errors: preparedInput.errors,
      ...(warnings.length > 0 ? { warnings } : {}),
    };
  }

  const view: IView = request as IView;
  const compiledMotion = view.staging.motion({
    staging: preparedInput.value.staging,
  });
  if (compiledMotion.warnings) warnings.push(...compiledMotion.warnings);
  if (!compiledMotion.success || compiledMotion.value === null) {
    return {
      success: false,
      value: null,
      errors: compiledMotion.success
        ? [
            finding(
              "missing",
              [],
              [],
              input.body,
              "A compiled staged motion",
              "Staging produced no compiled motion.",
              "Repair the staging statements or part-models.",
            ),
          ]
        : compiledMotion.errors,
      ...(warnings.length > 0 ? { warnings } : {}),
    };
  }

  const play: IAutoMoviePartPlay = createPartPlay({
    revision,
    duration: input.seconds,
    motion: compiledMotion.value,
    targetBody: input.body,
    targetCompiled: preparedInput.value.targetCompiled,
    request: input.request,
  });

  return {
    success: true,
    value: play,
    ...(warnings.length > 0 ? { warnings } : {}),
  };
}
