import {
  AutoMovieGeometryModel,
  AutoMovieGeometryTransform,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieError,
  IAutoMoviePartFrame,
  IAutoMoviePartPlay,
  IAutoMoviePartScene,
  IAutoMoviePartSpace,
  IAutoMovieResult,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieTransform,
} from "@automovie/interface";

import { finding } from "../../diagnostics/finding";
import type { IDatabase } from "../../records/IDatabase";
import type { IView } from "../IView";
import type { IBuiltAttachments } from "./IBuiltAttachments";
import type { IPartModelQueries } from "./IPartModelQueries";
import { buildAttachmentRelations } from "./buildAttachmentRelations";
import { createPartPlay } from "./createPartPlay";
import { nameStagedControls } from "./nameStagedControls";
import { toRelativePartFinding } from "./toRelativePartFinding";

/**
 * Compile and prepare a scene `IAutoMoviePartPlay` handle combining a composed space,
 * fixed or free staged bodies, timed port attachments and exposed-control staging groups.
 */
export function stagePartScene(
  request: IAutoMovieCompilerRequest,
  database: IDatabase,
  queries: IPartModelQueries,
  input: IAutoMoviePartScene,
): IAutoMovieResult<IAutoMoviePartPlay, IAutoMovieError, null> {
  if (input.seconds > 0 && input.seconds !== Infinity) {
    // Positive finite playback duration.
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
          `Scene duration must be positive; received ${input.seconds} s.`,
          "Specify a positive duration in seconds.",
        ),
      ],
    };
  }

  const targetBodyDecl: IAutoMovieStagingBody | undefined = input.bodies.find(
    (b) => b.id === input.body,
  );
  if (targetBodyDecl === undefined) {
    return {
      success: false,
      value: null,
      errors: [
        finding(
          "reference",
          ["body"],
          [],
          input.body,
          "A staged body id listed in input.bodies",
          `Requested scene playback body "${input.body}" is not listed in bodies.`,
          "Select a body id present in input.bodies.",
        ),
      ],
    };
  }

  const placementFrames: Map<string, IAutoMovieTransform> = new Map();
  collectSpacePlacements(
    input.space,
    [],
    AutoMovieGeometryTransform.identity(),
    placementFrames,
  );

  let revision: number = 0;
  const compiledByBody: Map<string, IAutoMovieGeometryPartCompiled> = new Map();
  const warnings: IAutoMovieError[] = [];
  let builtAttachments: IBuiltAttachments = {
    relations: [],
    metadataById: new Map(),
  };

  const targetRefId: string | undefined =
    targetBodyDecl.rig.type === "reference" &&
    targetBodyDecl.rig.target === "part-model"
      ? targetBodyDecl.rig.id
      : undefined;

  const site: IAutoMovieCompilerRequest.ISite =
    targetRefId !== undefined
      ? { selection: { target: "part-model", id: targetRefId } }
      : {};

  const preparedInput = request.run<
    {
      readonly staging: IAutoMovieStaging;
      readonly targetCompiled: IAutoMovieGeometryPartCompiled;
    },
    string,
    null
  >(site, (context) => {
    revision = database.seen(context).forest.revision;
    const errors: IAutoMovieCompilerFinding[] = [];

    for (let i: number = 0; i < input.bodies.length; ++i) {
      const bodyDecl: IAutoMovieStagingBody = input.bodies[i]!;
      if (
        bodyDecl.rig.type === "reference" &&
        bodyDecl.rig.target === "part-model"
      ) {
        const compiled = queries.compile(context, {
          id: bodyDecl.rig.id,
          ...(bodyDecl.rig.scope === undefined
            ? {}
            : { scope: bodyDecl.rig.scope }),
        });
        if (compiled.warnings) warnings.push(...compiled.warnings);
        if (!compiled.success || compiled.value === null) {
          return {
            success: false,
            value: null,
            errors: compiled.success
              ? [
                  {
                    domain: "compiler",
                    producer: "partModel.scene",
                    kind: "missing",
                    severity: "error",
                    path: "",
                    segments: ["bodies", i, "rig"],
                    sources: [],
                    iterations: [],
                    value: bodyDecl.rig.id,
                    expected: "A compiled part-model",
                    reason: `Part-model "${bodyDecl.rig.id}" for body "${bodyDecl.id}" produced no compiled structure.`,
                    fix: "Repair the referenced part-model before staging the scene.",
                  },
                ]
              : compiled.errors,
          };
        }
        compiledByBody.set(bodyDecl.id, compiled.value);
      }
    }

    const targetCompiled: IAutoMovieGeometryPartCompiled | undefined =
      compiledByBody.get(input.body);
    if (targetCompiled === undefined) {
      return {
        success: false,
        value: null,
        errors: [
          {
            domain: "compiler",
            producer: "partModel.scene",
            kind: "unsupported",
            severity: "error",
            path: "",
            segments: ["body"],
            sources: [],
            iterations: [],
            value: input.body,
            expected: "A body backed by a registered part-model",
            reason: `Target body "${input.body}" does not reference a part-model.`,
            fix: "Reference a registered part-model on the target body.",
          },
        ],
      };
    }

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

    const resolvedBodies: IAutoMovieStagingBody[] = input.bodies.map(
      (stated, i): IAutoMovieStagingBody => {
        const start = nameStagedControls(
          stated.start,
          compiledByBody,
          errors,
          ["bodies", i, "start"],
          stated.id,
        );
        const bodyDecl: IAutoMovieStagingBody =
          start === stated.start || start === undefined
            ? stated
            : { ...stated, start };
        if (bodyDecl.replaces !== undefined) {
          const pathKey: string = JSON.stringify(bodyDecl.replaces.path);
          const placedFrame: IAutoMovieTransform | undefined =
            placementFrames.get(pathKey);
          if (placedFrame === undefined) {
            errors.push(
              finding(
                "reference",
                ["bodies", i, "replaces", "path"],
                bodyDecl.location ? [bodyDecl.location] : [],
                bodyDecl.replaces.path.join("/"),
                "A placed occurrence path in the root or nested space",
                `Body "${bodyDecl.id}" replaces unknown space occurrence "${bodyDecl.replaces.path.join("/")}".`,
                "Match replaces.path to an existing placement path in space.",
              ),
            );
            return bodyDecl;
          }
          if (bodyDecl.start === undefined) {
            return {
              ...bodyDecl,
              start: {
                in: { type: "world" },
                place: {
                  position: placedFrame.translation,
                  rotation: placedFrame.rotation,
                },
              },
            };
          }
        }
        return bodyDecl;
      },
    );

    const named = nameStagedControls(
      input.statements,
      compiledByBody,
      errors,
      ["statements"],
    );
    builtAttachments = buildAttachmentRelations(
      input.attachments,
      compiledByBody,
      errors,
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
      id: `__part_scene_${input.space.id}_${input.body}`,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "__part_scene_end" },
      bodies: resolvedBodies,
      statements: [
        {
          type: "instant",
          id: "__part_scene_end",
          at: { type: "second", second: input.seconds },
        },
        ...named,
        ...builtAttachments.relations,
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
              "A compiled staged scene motion",
              "Scene staging produced no compiled motion.",
              "Repair the scene bodies, attachments or statements.",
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
    attachmentMetadata: builtAttachments.metadataById,
  });

  return {
    success: true,
    value: play,
    ...(warnings.length > 0 ? { warnings } : {}),
  };
}

function collectSpacePlacements(
  space: IAutoMoviePartSpace,
  prefix: readonly string[],
  parentFrame: IAutoMovieTransform,
  out: Map<string, IAutoMovieTransform>,
): void {
  for (const place of space.places) {
    const worldFrame: IAutoMovieTransform = AutoMovieGeometryTransform.compose(
      parentFrame,
      toTransform(place.frame),
    );
    out.set(JSON.stringify([...prefix, place.name]), worldFrame);
  }
  for (const child of space.children ?? []) {
    const childFrame: IAutoMovieTransform = AutoMovieGeometryTransform.compose(
      parentFrame,
      toTransform(child.frame),
    );
    collectSpacePlacements(
      child.space,
      [...prefix, child.name],
      childFrame,
      out,
    );
  }
}

function toTransform(frame: IAutoMoviePartFrame): IAutoMovieTransform {
  return {
    translation: { x: frame.xyz[0], y: frame.xyz[1], z: frame.xyz[2] },
    rotation: {
      x: frame.xyzw[0],
      y: frame.xyzw[1],
      z: frame.xyzw[2],
      w: frame.xyzw[3],
    },
    scale: { x: 1, y: 1, z: 1 },
  };
}
