import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTransform,
  type IAutoMovieGeometryPartCompiled,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerParts,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieError,
  IAutoMoviePartPlay,
  IAutoMoviePartScene,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingGroup,
  IAutoMovieStagingRidingSupport,
  IAutoMovieTransform,
} from "@automovie/interface";

import { finding } from "../../diagnostics/finding";
import type { IDatabase } from "../../records/IDatabase";
import { scopedDeclarationKey } from "../../records/scopedDeclarationKey";
import type { IServiceHost } from "../IServiceHost";
import type { IView } from "../IView";
import type { IBuiltAttachments } from "./IBuiltAttachments";
import type { ICreatePartPlayProps } from "./ICreatePartPlayProps";
import type { IPartModelQueries } from "./IPartModelQueries";
import { bindReplacedSpaceCouplings } from "./bindReplacedSpaceCouplings";
import { bindRidingSupports } from "./bindRidingSupports";
import { buildAttachmentRelations } from "./buildAttachmentRelations";
import { collectSpaceControlLimits } from "./collectSpaceControlLimits";
import { compileOpeningWalls } from "./compileOpeningWalls";
import { createPartPlay } from "./createPartPlay";
import { defaultPartSceneTolerance } from "./defaultPartSceneTolerance";
import { evaluateSpaceControlLimits } from "./evaluateSpaceControlLimits";
import { measurePartClearance } from "./measurePartClearance";
import { partKey } from "./partKey";
import { playedOpenings } from "./playedOpenings";
import { prepareReplacementPaths } from "./prepareReplacementPaths";
import { readLayoutControlModels } from "./readLayoutControlModels";
import { resolveOccurrenceScale } from "./resolveOccurrenceScale";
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
  withRidingSupports?: IServiceHost["withPartSceneRidingSupports"],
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
    synthesizedCouplings: 0,
    synthesizedRides: 0,
    ridingSupports: [],
    carrierLinksByBody: new Map(),
  };
  const compiledByBody: Map<string, IAutoMovieGeometryPartCompiled> = new Map();
  const rootLinkByBody: Map<string, string> = new Map();
  const warnings: IAutoMovieError[] = [];
  const members = bodies.some(({ replaces }) => replaces !== undefined)
    ? new Map<IAutoMoviePartSpace.IChildRepeat, ReadonlySet<string>>() : undefined;
  const controlLimits = collectSpaceControlLimits(space, members);
  let layoutModels: ReadonlyMap<string, IAutoMovieGeometryPartCompiled> | undefined;
  const pathOf = prepareReplacementPaths(space);
  const standsFor: ReadonlyMap<string, string> = new Map(
    bodies.flatMap(({ id, replaces }) =>
      replaces === undefined
        ? []
        : [[JSON.stringify(pathOf(replaces)), id] as const],
    ),
  );
  const barePose: boolean =
    !input.statements.length && !input.bindings.length && !input.attachments.length;
  const noClearance: boolean =
    input.clearance === null || input.clearance === undefined;
  const mayPruneBare: boolean = barePose && noClearance && controlLimits.length === 0;
  const stated = request.run<IAutoMovieStaging, string, IAutoMovieStaging | null>(
    shown.rig.type === "reference" && shown.rig.target === "part-model"
      ? { selection: { target: "part-model", id: shown.rig.id } }
      : {},
    (context) => {
      kept.revision = database.seen(context).forest.revision;
      const errors: IAutoMovieCompilerRegistry.IRelative<string>[] = [];
      const told: IAutoMovieCompilerRegistry.IRelative<string>[] = [];
      const known = new Map<string, IAutoMovieGeometryPartCompiled | null>();
      const knownScaledRigs = new Map<string, IAutoMovieRig>();
      const scaledRigByBody = new Map<string, IAutoMovieRig>();
      const knownRigRoots = new Map<string, string | undefined>();
      const rigInputs: Parameters<typeof defaultPartSceneTolerance>[0]["rigs"][number][] = [];
      const needDefaultTolerance: boolean = input.tolerance === undefined;
      const scaleFaults: IAutoMovieCompilerFinding[] = [];
      for (let bodyIndex: number = 0; bodyIndex < bodies.length; ++bodyIndex) {
        const { id, rig, replaces, location } = bodies[bodyIndex]!;
        const replacedInfo =
          replaces === undefined
            ? null
            : resolveOccurrenceScale(space, pathOf(replaces), members);
        const replacedScale: number = replacedInfo?.scale ?? 1;
        if (rig.type === "rig") {
          if (replacedScale !== 1) {
            scaleFaults.push(
              finding(
                "conflict",
                ["bodies", bodyIndex, "replaces"],
                location ? [location] : [],
                replacedScale,
                "A replacement rig matching the scaled occurrence",
                `The body "${id}" replaces an occurrence scaled by ${replacedScale} with a fixed inline rig.`,
                "Reference the part-model so the replacement inherits the occurrence scale, or match the scaled rig.",
              ),
            );
          }
          if (needDefaultTolerance)
            rigInputs.push({
              links: rig.links,
              joints: rig.joints,
              channels: rig.channels,
              couplings: rig.couplings,
            });
          continue;
        }
        if (rig.type === "reference" && rig.target === "rig") {
          if (replacedScale !== 1) {
            scaleFaults.push(
              finding(
                "conflict",
                ["bodies", bodyIndex, "replaces"],
                location ? [location] : [],
                replacedScale,
                "A replacement rig matching the scaled occurrence",
                `The body "${id}" replaces an occurrence scaled by ${replacedScale} with a fixed rig reference "${rig.id}".`,
                "Reference the part-model so the replacement inherits the occurrence scale, or supply a matching scaled rig.",
              ),
            );
          }
          if (needDefaultTolerance) {
            const member = context.member("rig", rig.id, rig.scope);
            rigInputs.push({
              links: member?.field("links")?.value,
              joints: member?.field("joints")?.value,
              channels: member?.field("channels")?.value,
              couplings: member?.field("couplings")?.value,
            });
          }
          continue;
        }
        if (rig.type !== "reference" || rig.target !== "part-model") continue;
        const { id: model, scope } = rig;
        let appliedScale: number = 1;
        if (replacedScale !== 1) {
          if (replacedInfo?.referenceId === model) {
            appliedScale = replacedScale;
          } else {
            const rootUse = context.member("part-model", model, scope)?.field("root")?.value as
              | IAutoMoviePartUse
              | undefined;
            const ownRootScale: number | undefined = rootUse?.scale;
            if (
              ownRootScale !== undefined &&
              Number.isFinite(ownRootScale) &&
              ownRootScale > 0
            ) {
              if (
                Math.abs(ownRootScale - replacedScale) >
                1e-12 * Math.max(1, replacedScale)
              ) {
                scaleFaults.push(
                  finding(
                    "conflict",
                    ["bodies", bodyIndex, "replaces"],
                    location ? [location] : [],
                    ownRootScale,
                    `A replacement model scaled to ${replacedScale}`,
                    `The body "${id}" replaces an occurrence scaled by ${replacedScale}, but part-model "${model}" declares scale ${ownRootScale}.`,
                    "Match the replacement model's scale to the replaced occurrence or reference the base part-model.",
                  ),
                );
              }
            } else {
              appliedScale = replacedScale;
            }
          }
        }
        const baseKey = scopedDeclarationKey(model, scope ?? []);
        const key = appliedScale === 1 ? baseKey : `${baseKey}\0scale:${appliedScale}`;
        const prior = known.get(key);
        if (prior !== undefined) {
          if (prior !== null) compiledByBody.set(id, prior);
          const priorRig = knownScaledRigs.get(key);
          if (priorRig !== undefined) {
            scaledRigByBody.set(id, priorRig);
          }
          continue;
        }
        const compileInput = {
          ...partKey(model, scope),
          ...(appliedScale !== 1
            ? { given: { values: {}, units: {}, scale: appliedScale } }
            : {}),
        };
        const compiled = queries.compile(
          context,
          compileInput,
          appliedScale === 1 ? "omit" : "model",
        );
        known.set(key, compiled.value);
        const fills = appliedScale !== 1 && compiled.value?.scene.outputs?.some(
          ({ to }) =>
            to.type === "fill" &&
            (to.density !== undefined || to.mass !== undefined),
        )
          ? queries.fills(context, compileInput)
          : undefined;
        // Filling already reports the model compilation, before its own measurements.
        const source = fills ?? compiled;
        if (!source.success) errors.push(...source.errors);
        if (source.warnings) told.push(...source.warnings);
        if (compiled.value !== null) {
          compiledByBody.set(id, compiled.value);
          if (appliedScale !== 1) {
            const madeRig = queries.rig(context, compiled.value, fills?.value ?? []);
            if (!madeRig.success) errors.push(...madeRig.errors);
            if (madeRig.warnings) told.push(...madeRig.warnings);
            knownScaledRigs.set(key, madeRig.value);
            scaledRigByBody.set(id, madeRig.value);
          }
        }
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
            replaces === undefined
              ? []
              : [pathOf(replaces)],
          ),
        });
        kept.placed = laid.value;
        if (controlLimits.length && laid.value)
          layoutModels = readLayoutControlModels(context, queries, controlLimits, laid.value.layouts);
        if (!laid.success)
          errors.push(
            ...laid.errors.map((one) => ({ ...one, segments: ["space", ...one.segments] })),
          );
        if (laid.warnings)
          told.push(
            ...laid.warnings.map((one) => ({ ...one, segments: ["space", ...one.segments] })),
          );
      }
      // Resolve rig roots lazily only when bare-mode output pruning actually applies,
      // caching referenced rigs by scoped key so repeated references scan once.
      if (mayPruneBare && kept.placed !== null && kept.placed.openings.length === 0) {
        for (const { id, rig } of bodies) {
          if (id === target) continue;
          if (rig.type === "reference" && rig.target === "part-model") {
            // `partModelRig` always sets `entity: null`, so `modelTree` names the root link `"root"`.
            rootLinkByBody.set(id, "root");
            continue;
          }
          if (rig.type === "rig") {
            const root: string | undefined = rootLinkOfRig(rig.links, rig.joints);
            if (root !== undefined) rootLinkByBody.set(id, root);
            continue;
          }
          if (rig.type === "reference" && rig.target === "rig") {
            const key = scopedDeclarationKey(rig.id, rig.scope ?? []);
            let root: string | undefined;
            if (knownRigRoots.has(key)) root = knownRigRoots.get(key);
            else {
              const member = context.member("rig", rig.id, rig.scope);
              root = rootLinkOfRig(
                member?.field("links")?.value,
                member?.field("joints")?.value,
              );
              knownRigRoots.set(key, root);
            }
            if (root !== undefined) rootLinkByBody.set(id, root);
          }
        }
      }
      const compiled: IAutoMovieGeometryPartCompiled | undefined = compiledByBody.get(target);
      if (kept.placed === null || compiled === undefined) {
        if (compiled === undefined && errors.length === 0)
          errors.push(
            toRelativePartFinding(
              finding(
                "unsupported",
                ["body"],
                [],
                target,
                "A body with a registered part model",
                `The body "${target}" has no part model.`,
                "Let its rig refer to a part model.",
              ) as IAutoMovieCompilerFinding<never>,
            ),
          );
        return { success: false, value: null, errors, warnings: told };
      }

      const faults: IAutoMovieCompilerFinding[] = [...scaleFaults];
      const invalid = validatePartPoseRequest(compiled, input.request);
      if (invalid.length > 0) errors.push(...invalid);
      const standingRaw = standForPlacement(bodies, kept.placed, faults, pathOf);
      const standing: readonly IAutoMovieStagingBody[] =
        scaledRigByBody.size === 0
          ? standingRaw
          : standingRaw.map((body) => {
              const scaledRig = scaledRigByBody.get(body.id);
              return scaledRig === undefined ? body : { ...body, rig: scaledRig };
            });
      const placementFaultCount: number = faults.length;
      const groups = input.statements;
      // Leave the author's names and references intact, including duplicate diagnostics.
      const names = new Set(groups.map(({ id }) => id));
      const internalId = (stem: string): string => {
        let id: string = stem;
        for (let suffix = 1; names.has(id); ++suffix) id = `${stem}_${suffix}`;
        names.add(id);
        return id;
      };
      const start = internalId("__part_scene_start");
      const end = internalId("__part_scene_end");
      const bindings = input.bindings.map(
        (one, i): IAutoMovieStagingGroup => ({
          type: "group",
          id: internalId(`__part_binding_${i}`),
          statements: [],
          bindings: one,
        }),
      );
      const couplingFaults: IAutoMovieCompilerFinding[] = [];
      const spaceCouplings = bindReplacedSpaceCouplings({
        layouts: kept.placed.layouts,
        standsFor,
        compiledByBody,
        explicitBindings: input.bindings,
        startId: start,
        internalId,
        faults: couplingFaults,
      });
      kept.synthesizedCouplings = spaceCouplings.length;
      if (couplingFaults.length > 0) {
        errors.push(
          ...couplingFaults.map((one) =>
            toRelativePartFinding(one as IAutoMovieCompilerFinding<never>),
          ),
        );
      }
      kept.attached = buildAttachmentRelations(
        input.attachments,
        compiledByBody,
        faults,
        internalId,
        standing,
      );
      const riding = bindRidingSupports({
        bodies: standing,
        placed: kept.placed,
        pathOf,
        standsFor,
        compiledByBody,
        internalId,
      });
      kept.synthesizedRides = riding.supports.length;
      kept.ridingSupports = riding.supports;
      kept.carrierLinksByBody = riding.carrierLinksByBody;
      if (riding.metadataById.size > 0) {
        const mergedMeta = new Map(kept.attached.metadataById);
        for (const [k, v] of riding.metadataById) mergedMeta.set(k, v);
        kept.attached = {
          ...kept.attached,
          metadataById: mergedMeta,
        };
      }
      const structuralFaultCount: number = faults.length;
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
      const tolerance =
        input.tolerance ??
        defaultPartSceneTolerance({
          partModels: known.values(),
          rigs: rigInputs,
          space: kept.placed,
        });
      if (tolerance === null)
        faults.push(
          finding(
            "missing",
            ["tolerance"],
            [],
            null,
            "An explicit tolerance or a positive local characteristic extent on a staged body or space feature",
            "No staged body or space feature has a positive local extent to derive a default distance tolerance.",
            "Supply an explicit tolerance or give at least one staged body or space feature positive local geometry.",
          ),
        );
      errors.push(
        ...faults.map((one) =>
          toRelativePartFinding(one as IAutoMovieCompilerFinding<never>),
        ),
      );
      // Structural faults (missing replacement, invalid attachment, missing tolerance)
      // preclude a valid staging; non-fatal space/model/request errors still build the
      // staging so downstream inspection can receive drawable motion alongside errors.
      if (structuralFaultCount > 0 || placementFaultCount > 0 || tolerance === null)
        return { success: false, value: null, errors, warnings: told };
      const staging: IAutoMovieStaging = {
        type: "staging",
        id: `__part_scene_${space.id}_${target}`,
        tolerance,
        gravity: input.gravity ?? { x: 0, y: -9.81, z: 0 },
        clearance: input.clearance ?? null,
        end: { type: "instant", id: end },
        bodies: standing,
        statements: [
          ...(spaceCouplings.length > 0
            ? [{ type: "instant" as const, id: start, at: { type: "second" as const, second: 0 } }]
            : []),
          {
            type: "instant",
            id: end,
            at: { type: "second", second: seconds },
          },
          ...groups,
          ...bindings,
          ...spaceCouplings,
          ...kept.attached.relations,
        ],
      };
      return errors.length > 0
        ? { success: false, value: staging, errors, warnings: told }
        : { success: true, value: staging, warnings: told };
    },
  );
  if (stated.warnings) warnings.push(...stated.warnings);
  if (stated.value === null) return failed(stated.success ? [] : stated.errors);

  const view: IView = request as IView;
  const placed: IAutoMovieGeometryPartSpaceCompiled = kept.placed!;
  const walls = compileOpeningWalls(view, placed.openings, placed.layouts, space);
  warnings.push(...walls.warnings);
  // A solved motion can miss a key, a binding, a meeting of ports or a requested clearance.
  // Only the report checks these demands against what played. A bare pose with no clearance
  // has none; without openings, request full outputs for `target` and root-only, zero-channel
  // world frames for other bodies so `play.world(body, second)` stays accurate while
  // skipping non-target joint coordinates.
  const reportFree: boolean =
    !input.statements.length &&
    !input.bindings.length &&
    kept.synthesizedCouplings === 0 &&
    kept.synthesizedRides === 0 &&
    !kept.attached.relations.length &&
    noClearance;
  const bareOutputs =
    reportFree && placed.openings.length === 0 && controlLimits.length === 0
      ? stated.value.bodies.map((body) => {
          if (body.id === target) return { body: target };
          const carrierLinks = kept.carrierLinksByBody.get(body.id);
          if (carrierLinks !== undefined && carrierLinks.size > 0) {
            const rootLink: string | undefined = rootLinkByBody.get(body.id);
            const links = new Set(carrierLinks);
            if (rootLink !== undefined) links.add(rootLink);
            return { body: body.id, links: [...links], channels: [] as const };
          }
          const rootLink: string | undefined = rootLinkByBody.get(body.id);
          return {
            body: body.id,
            ...(rootLink !== undefined ? { links: [rootLink] } : {}),
            channels: [] as const,
          };
        })
      : undefined;
  const runStaging = () =>
    reportFree
      ? view.staging.motion({
          staging: stated.value!,
          ...(bareOutputs !== undefined ? { demand: { outputs: bareOutputs } } : {}),
        })
      : view.staging.compile({ staging: stated.value! });
  const scopedRides = standsFor.size > 0 || kept.ridingSupports.length > 0;
  const { attachmentPairs } = kept.attached;
  const moved =
    (scopedRides || attachmentPairs) && withRidingSupports !== undefined
      ? withRidingSupports(stated.value, {
          ...(scopedRides && { ridingSupports: kept.ridingSupports }),
          ...(attachmentPairs && { attachmentPairs }),
        }, runStaging)
      : runStaging();
  if (moved.warnings) warnings.push(...moved.warnings);
  const motion =
    moved.value === null
      ? null
      : "motion" in moved.value
        ? moved.value.motion
        : moved.value;
  const limitErrors: readonly IAutoMovieError[] =
    motion === null || controlLimits.length === 0
      ? []
      : evaluateSpaceControlLimits({
          limits: controlLimits,
          layoutModels,
          seconds,
          motion,
          placed,
          standsFor,
          compiledByBody,
        });
  const errors: readonly IAutoMovieError[] = dedupeErrors([
    ...(stated.success ? [] : stated.errors),
    ...walls.errors,
    ...(moved.success ? [] : moved.errors),
    ...limitErrors,
  ]);
  const uniqueWarnings: readonly IAutoMovieError[] = dedupeErrors(warnings);
  if (motion === null) return failed(errors);
  // A missed demand or prior partial error still has drawable motion, but cannot certify a live play.
  if (!stated.success || !moved.success || errors.length > 0) return failed(errors, motion);
  let clearance: IAutoMoviePartPlay["clearance"] | undefined;
  const ridingPlaces = prepareRidingPlaces(placed, standsFor, compiledByBody, motion);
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
      ...(ridingPlaces.length > 0 ? { ridingPlaces } : {}),
      checkClearance: (asked, bodyIndexById) =>
        (clearance ??= measurePartClearance(motion, playedOpenings(placed, standsFor, walls.fixed), bodyIndexById))(asked),
    }),
    ...(uniqueWarnings.length > 0 ? { warnings: uniqueWarnings } : {}),
  };

  function failed(
    found: readonly IAutoMovieError[],
    motion?: IAutoMovieStagedMotion,
  ): IAutoMovieCompilerParts.IPlayFailure {
    const uniqueErrors: readonly IAutoMovieError[] = dedupeErrors(found);
    const dedupedWarnings: readonly IAutoMovieError[] = dedupeErrors(warnings);
    return {
      success: false,
      value: null,
      errors: uniqueErrors,
      ...(motion && { motion }),
      ...(dedupedWarnings.length > 0 ? { warnings: dedupedWarnings } : {}),
    };
  }
}

function dedupeErrors(list: readonly IAutoMovieError[]): readonly IAutoMovieError[] {
  if (list.length <= 1) return list;
  const seen: Set<string> = new Set();
  const out: IAutoMovieError[] = [];
  for (const error of list) {
    let key: string;
    try {
      key = JSON.stringify(error);
    } catch {
      out.push(error);
      continue;
    }
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(error);
  }
  return out;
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
  synthesizedCouplings: number;
  synthesizedRides: number;
  ridingSupports: readonly IAutoMovieStagingRidingSupport[];
  carrierLinksByBody: ReadonlyMap<string, ReadonlySet<string>>;
}

function prepareRidingPlaces(
  placed: IAutoMovieGeometryPartSpaceCompiled,
  standsFor: ReadonlyMap<string, string>,
  compiledByBody: ReadonlyMap<string, IAutoMovieGeometryPartCompiled>,
  motion: IAutoMovieStagedMotion,
): readonly ICreatePartPlayProps.IRidingPlace[] {
  const rides = placed.ridingPlaces;
  if (!rides || rides.length === 0) return [];
  const occByKey = new Map<string, IAutoMovieGeometryPartSpaceCompiled.IOccurrence>();
  for (const occ of placed.occurrences) occByKey.set(JSON.stringify(occ.path), occ);
  const motionBodyById = new Map<string, IAutoMovieStagedMotion["bodies"][number]>();
  for (const b of motion.bodies) motionBodyById.set(b.id, b);

  // Playback exposes the same escaped occurrence names as the environment rig.
  const placeId = (path: readonly string[]): string =>
    path.map((name) => name.replaceAll("%", "%25").replaceAll("/", "%2F")).join("/");
  const restWorldByPlaceId = new Map<string, IAutoMovieRigidTransform>();
  const out: ICreatePartPlayProps.IRidingPlace[] = [];
  for (const ride of rides) {
    const id = placeId(ride.path);
    const parent = ride.parentPath !== null ? placeId(ride.parentPath) : null;
    const carrierOcc = occByKey.get(JSON.stringify(ride.part));
    const carrierPortSpec =
      ride.port !== null && carrierOcc && Object.hasOwn(carrierOcc.compiled.ports, ride.port)
        ? carrierOcc.compiled.ports[ride.port]!
        : undefined;
    const carrierRestTransform: IAutoMovieTransform = carrierOcc
      ? carrierPortSpec !== undefined
        ? AutoMovieGeometryTransform.compose(carrierOcc.worldFrame, carrierPortSpec.restFrame)
        : carrierOcc.worldFrame
      : { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
    const carrierRestWorld: IAutoMovieRigidTransform = {
      position: carrierRestTransform.translation,
      rotation: carrierRestTransform.rotation,
    };
    const placeRestWorld: IAutoMovieRigidTransform =
      AutoMovieGeometryRigidTransform.prepareCompose(carrierRestWorld)(ride.restOffset);
    restWorldByPlaceId.set(id, placeRestWorld);

    const parentRestWorld = parent !== null ? restWorldByPlaceId.get(parent) : undefined;
    const staticCarrierFrame: IAutoMovieRigidTransform =
      parentRestWorld !== undefined
        ? AutoMovieGeometryRigidTransform.prepareRelative(parentRestWorld)(carrierRestWorld)
        : carrierRestWorld;

    const carrierBody = standsFor.get(JSON.stringify(ride.part)) ?? null;
    let carrierLinkIndex = -1;
    let carrierPortLocal: IAutoMovieTransform | null = null;
    if (carrierBody !== null) {
      const compiled = compiledByBody.get(carrierBody);
      const stagedBody = motionBodyById.get(carrierBody);
      const port =
        ride.port !== null && compiled && Object.hasOwn(compiled.ports, ride.port)
          ? compiled.ports[ride.port]!
          : undefined;
      if (port !== undefined) {
        carrierPortLocal = port.frame;
        if (stagedBody) {
          const idx = stagedBody.rig.links.findIndex((l) => l.id === port.link);
          carrierLinkIndex = idx >= 0 ? idx : 0;
        } else {
          carrierLinkIndex = 0;
        }
      } else {
        carrierLinkIndex = 0;
      }
    }

    out.push({
      id,
      parent,
      part: ride.part,
      port: ride.port,
      restOffset: ride.restOffset,
      carrierBody,
      carrierLinkIndex,
      carrierPortLocal,
      staticCarrierFrame,
    });
  }
  return out;
}
