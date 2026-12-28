import type {
  IAutoMovieGeometryPartCompiled,
  IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerParts,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieError,
  IAutoMoviePartPlay,
  IAutoMoviePartScene,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { finding } from "../../diagnostics/finding";
import type { IDatabase } from "../../records/IDatabase";
import { scopedDeclarationKey } from "../../records/scopedDeclarationKey";
import type { IView } from "../IView";
import type { IBuiltAttachments } from "./IBuiltAttachments";
import type { IPartModelQueries } from "./IPartModelQueries";
import { buildAttachmentRelations } from "./buildAttachmentRelations";
import { compileOpeningWalls } from "./compileOpeningWalls";
import { createPartPlay } from "./createPartPlay";
import { measurePartClearance } from "./measurePartClearance";
import { playedOpenings } from "./playedOpenings";
import { standForPlacement } from "./standForPlacement";
import { toRelativePartFinding } from "./toRelativePartFinding";
import { validatePartPoseRequest } from "./validatePartPoseRequest";

/**
 * Compile a scene and prepare its playback: a space, the bodies that move in it or stand for its
 * parts, the couplings of the space, timed attachments and groups that drive public controls.
 */
export function stagePartScene(
  request: IAutoMovieCompilerRequest,
  database: IDatabase,
  queries: IPartModelQueries,
  input: IAutoMoviePartScene,
): IAutoMovieCompilerParts.PlayResult {
  const { bodies, body: target, seconds, space } = input;
  const shown: IAutoMovieStagingBody | undefined = bodies.find(({ id }) => id === target);
  const refused: readonly IAutoMovieError[] = [
    ...(seconds > 0 && seconds !== Infinity
      ? []
      : [
          finding(
            "range",
            ["seconds"],
            [],
            seconds,
            "A positive playback duration in seconds",
            `The playback cannot last ${seconds} s.`,
            "Specify a positive duration in seconds.",
          ),
        ]),
    ...(shown !== undefined
      ? []
      : [
          finding(
            "reference",
            ["body"],
            [],
            target,
            "The id of one of the bodies",
            `The body "${target}" is not listed in bodies.`,
            "Select a body that is listed.",
          ),
        ]),
  ];
  if (shown === undefined || refused.length > 0)
    return { success: false, value: null, errors: refused };

  // The answer of a request is a copy, and the records that a body and its reader share are kept here.
  const kept: IKept = {
    revision: 0,
    placed: null,
    attached: { relations: [], metadataById: new Map() },
  };
  const compiledByBody: Map<string, IAutoMovieGeometryPartCompiled> = new Map();
  const rootLinkByBody: Map<string, string> = new Map();
  const warnings: IAutoMovieError[] = [];
  const stated = request.run<IAutoMovieStaging, string, null>(
    shown.rig.type === "reference" && shown.rig.target === "part-model"
      ? { selection: { target: "part-model", id: shown.rig.id } }
      : {},
    (context) => {
      kept.revision = database.seen(context).forest.revision;
      const errors: IAutoMovieCompilerRegistry.IRelative<string>[] = [];
      const told: IAutoMovieCompilerRegistry.IRelative<string>[] = [];
      const known = new Map<string, IAutoMovieGeometryPartCompiled | null>();
      for (const { id, rig } of bodies) {
        if (rig.type === "rig") {
          const root: string | undefined = rootLinkOfRig(rig.links, rig.joints);
          if (root !== undefined) rootLinkByBody.set(id, root);
          continue;
        }
        if (rig.type === "reference" && rig.target === "rig") {
          const member = context.member("rig", rig.id, rig.scope);
          const root: string | undefined = rootLinkOfRig(
            member?.field("links")?.value,
            member?.field("joints")?.value,
          );
          if (root !== undefined) rootLinkByBody.set(id, root);
          continue;
        }
        if (rig.type !== "reference" || rig.target !== "part-model") continue;
        // `partModelRig` always sets `entity: null`, so `modelTree` names the root link `"root"`.
        rootLinkByBody.set(id, "root");
        const { id: model, scope } = rig;
        const key = scopedDeclarationKey(model, scope ?? []);
        const prior = known.get(key);
        if (prior !== undefined) {
          if (prior !== null) compiledByBody.set(id, prior);
          continue;
        }
        const compiled = queries.compile(context, {
          id: model,
          ...(scope === undefined ? {} : { scope }),
        }, "omit");
        known.set(key, compiled.value);
        if (compiled.value !== null) compiledByBody.set(id, compiled.value);
        // What is wrong with a model is told once, however many bodies have it.
        if (!compiled.success) errors.push(...compiled.errors);
        if (compiled.warnings) told.push(...compiled.warnings);
      }
      const emptySpace: boolean =
        space.places.length === 0 &&
        space.layout === undefined &&
        (space.openings === undefined || space.openings.length === 0) &&
        (space.children === undefined || space.children.length === 0) &&
        (space.ways === undefined || space.ways.length === 0) &&
        bodies.every(({ replaces }) => replaces === undefined);
      if (emptySpace) {
        kept.placed = {
          id: space.id,
          occurrences: [],
          openings: [],
          openingsByPath: {},
          layouts: [],
          staticParts: [],
          replacedPaths: [],
        };
      } else {
        const laid = queries.space(context, {
          space,
          replaced: bodies.flatMap(({ replaces }) =>
            replaces === undefined ? [] : [replaces.path],
          ),
        });
        kept.placed = laid.value;
        if (!laid.success)
          errors.push(
            ...laid.errors.map((one) => ({ ...one, segments: ["space", ...one.segments] })),
          );
        if (laid.warnings)
          told.push(
            ...laid.warnings.map((one) => ({ ...one, segments: ["space", ...one.segments] })),
          );
      }
      const compiled: IAutoMovieGeometryPartCompiled | undefined = compiledByBody.get(target);
      if (errors.length > 0 || kept.placed === null)
        return { success: false, value: null, errors, warnings: told };

      const faults: IAutoMovieCompilerFinding[] = [];
      if (compiled === undefined)
        faults.push(
          finding(
            "unsupported",
            ["body"],
            [],
            target,
            "A body with a registered part model",
            `The body "${target}" has no part model.`,
            "Let its rig refer to a part model.",
          ),
        );
      else {
        const invalid = validatePartPoseRequest(compiled, input.request);
        if (invalid.length > 0) errors.push(...invalid);
      }
      const standing = standForPlacement(bodies, kept.placed, faults);
      const groups = input.statements;
      // Leave the author's names and references intact, including duplicate diagnostics.
      const names = new Set(groups.map(({ id }) => id));
      const internalId = (stem: string): string => {
        let id: string = stem;
        for (let suffix = 1; names.has(id); ++suffix) id = `${stem}_${suffix}`;
        names.add(id);
        return id;
      };
      const end = internalId("__part_scene_end");
      const bindings = input.bindings.map(
        (one, i): IAutoMovieStagingGroup => ({
          type: "group",
          id: internalId(`__part_binding_${i}`),
          statements: [],
          bindings: one,
        }),
      );
      kept.attached = buildAttachmentRelations(input.attachments, compiledByBody, faults, internalId);
      if (kept.placed.staticParts.length > 0 || kept.placed.layouts.length > 0)
        for (const [i, { id, simulates = [] }] of bodies.entries())
          if (simulates.length > 0)
            told.push({
              ...toRelativePartFinding(
                finding(
                  "unsupported",
                  ["bodies", i, "simulates"],
                  [],
                  simulates.join(", "),
                  "Simulated parts that meet the bodies of the scene",
                  `The simulated parts of "${id}" do not meet what rests in the space.`,
                  "Let a body stand for each thing that they should touch.",
                ),
              ),
              severity: "warning",
            });
      errors.push(
        ...faults.map((one) =>
          toRelativePartFinding(one as IAutoMovieCompilerFinding<never>),
        ),
      );
      if (errors.length > 0)
        return { success: false, value: null, errors, warnings: told };
      return {
        success: true,
        value: {
          type: "staging",
          id: `__part_scene_${space.id}_${target}`,
          tolerance: input.tolerance ?? { distance: 0.001, angle: 0.1, time: 0.001 },
          gravity: input.gravity ?? { x: 0, y: -9.81, z: 0 },
          clearance: input.clearance ?? null,
          end: { type: "instant", id: end },
          bodies: standing,
          statements: [
            {
              type: "instant",
              id: end,
              at: { type: "second", second: seconds },
            },
            ...groups,
            ...bindings,
            ...kept.attached.relations,
          ],
        },
        warnings: told,
      };
    },
  );
  if (stated.warnings) warnings.push(...stated.warnings);
  if (!stated.success) return failed(stated.errors);

  const view: IView = request as IView;
  const placed: IAutoMovieGeometryPartSpaceCompiled = kept.placed!;
  const walls = compileOpeningWalls(view, placed.openings, placed.layouts);
  warnings.push(...walls.warnings);
  // A solved motion can miss a key, a binding or a meeting of ports. Only the
  // report checks these demands against what played. A bare pose has none; without
  // openings or clearance, request full outputs for `target` and root-only, zero-channel
  // world frames for other bodies so `play.world(body, second)` stays accurate while
  // skipping non-target joint coordinates.
  const barePose: boolean =
    !input.statements.length && !input.bindings.length && !kept.attached.relations.length;
  const bareOutputs =
    barePose && placed.openings.length === 0 && (input.clearance === null || input.clearance === undefined)
      ? stated.value.bodies.map((body) => {
          if (body.id === target) return { body: target };
          const rootLink: string | undefined = rootLinkByBody.get(body.id);
          return {
            body: body.id,
            ...(rootLink !== undefined ? { links: [rootLink] } : {}),
            channels: [] as const,
          };
        })
      : undefined;
  const moved = barePose
    ? view.staging.motion({
        staging: stated.value,
        ...(bareOutputs !== undefined ? { demand: { outputs: bareOutputs } } : {}),
      })
    : view.staging.compile({ staging: stated.value });
  if (moved.warnings) warnings.push(...moved.warnings);
  const errors: readonly IAutoMovieError[] = [
    ...walls.errors,
    ...(moved.success ? [] : moved.errors),
  ];
  if (moved.value === null) return failed(errors);
  const motion = "motion" in moved.value ? moved.value.motion : moved.value;
  // A missed demand still has a motion, but its relations cannot certify a live play.
  if (!moved.success || errors.length > 0) return failed(errors, motion);
  // Snapshot `path -> bodyId` replacement bindings now so mutating caller-owned
  // `bodies` before the first `clearance()` call cannot alter the retained play.
  const standsFor: ReadonlyMap<string, string> = new Map(
    bodies.flatMap(({ id, replaces }) =>
      replaces === undefined ? [] : [[JSON.stringify(replaces.path), id] as const],
    ),
  );
  let clearance: IAutoMoviePartPlay["clearance"] | undefined;
  return {
    success: true,
    value: createPartPlay({
      revision: kept.revision,
      duration: seconds,
      motion,
      targetBody: target,
      targetCompiled: compiledByBody.get(target)!,
      request: input.request,
      attachmentMetadata: kept.attached.metadataById,
      checkClearance: (asked, bodyIndexById) =>
        (clearance ??= measurePartClearance(motion, playedOpenings(placed, standsFor, walls.fixed), bodyIndexById))(asked),
    }),
    ...(warnings.length > 0 ? { warnings } : {}),
  };

  function failed(
    errors: readonly IAutoMovieError[],
    motion?: IAutoMovieStagedMotion,
  ): IAutoMovieCompilerParts.IPlayFailure {
    return {
      success: false,
      value: null,
      errors,
      ...(motion && { motion }),
      ...(warnings.length > 0 ? { warnings } : {}),
    };
  }
}

/** Resolve a rig's actual root link id (the link not referenced as any joint's child). */
function rootLinkOfRig(
  links: readonly { readonly id: string }[] | undefined,
  joints: readonly { readonly child: string }[] | undefined,
): string | undefined {
  if (!links || links.length === 0) return undefined;
  if (!joints || joints.length === 0) return links[0]!.id;
  const children: Set<string> = new Set(joints.map(({ child }) => child));
  return links.find(({ id }) => !children.has(id))?.id;
}

/** Records of the snapshot that the playback goes on to use. */
interface IKept {
  revision: number;
  placed: IAutoMovieGeometryPartSpaceCompiled | null;
  attached: IBuiltAttachments;
}
