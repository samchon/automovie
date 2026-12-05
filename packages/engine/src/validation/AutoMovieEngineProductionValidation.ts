import {
  IAutoMovieBeat,
  IAutoMovieBeatEndState,
  IAutoMovieClip,
  IAutoMovieScriptNode,
  IAutoMovieSkeleton,
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieValidation,
  type IAutoMovieCamera,
  type IAutoMovieCameraClearanceReport,
  type IAutoMovieCameraInspection,
  type IAutoMovieConstraintViolation,
  type IAutoMovieContinuityTolerances,
  type IAutoMovieFontSource,
  type IAutoMovieHeightRule,
  type IAutoMovieResolveBeatProps,
  type IAutoMovieResolveShadowProfile,
  type IAutoMovieScene,
  type IAutoMovieSceneEnvironment,
  type IAutoMovieShot,
  type IAutoMovieShotCoverage,
  type IAutoMovieShotPerformance,
  type IAutoMovieValidateFilmContinuity,
  type IAutoMovieValidateSceneEnvironment,
  type IAutoMovieValidateScriptTree,
  type IAutoMovieValidateSpace,
  type IAutoMovieViolationAppendSink,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineBeat } from "../film/AutoMovieEngineBeat";
import { AutoMovieEngineRenderShadow } from "../render/AutoMovieEngineRenderShadow";
import { AutoMovieEngineTypography } from "../typography/AutoMovieEngineTypography";
import { AutoMovieEngineMotionValidation } from "./AutoMovieEngineMotionValidation";
import { AutoMovieEngineValidation } from "./AutoMovieEngineValidation";
import { validateColor } from "../internal/validation-diagnostics/validateColor";
import { AutoMovieEngineViolationCollector } from "./AutoMovieEngineViolationCollector";
import { ALLOWED_PARENTS } from "../internal/production-validation/ALLOWED_PARENTS";
import type { IAuthoredScriptNode } from "../internal/production-validation/IAuthoredScriptNode";
import type { IBeatBoundary } from "../internal/production-validation/IBeatBoundary";
import { appendFlamesArtifact } from "../internal/shot-artifacts/appendFlamesArtifact";
import { appendLightMotionsArtifact } from "../internal/shot-artifacts/appendLightMotionsArtifact";
import { appendPolygonBodyCuesArtifact } from "../internal/shot-artifacts/appendPolygonBodyCuesArtifact";
import { appendPracticalSurfacesArtifact } from "../internal/shot-artifacts/appendPracticalSurfacesArtifact";
import { appendShotMetadataArtifact } from "../internal/shot-artifacts/appendShotMetadataArtifact";
import { appendSurfaceGraphicsArtifact } from "../internal/shot-artifacts/appendSurfaceGraphicsArtifact";
import { compareContinuityBoundary } from "../internal/motion-validation/compareContinuityBoundary";
import { dimension } from "../internal/production-validation/dimension";
import { intervalRange } from "../internal/production-validation/intervalRange";
import { positiveSpacing } from "../internal/production-validation/positiveSpacing";
import { pushViolation } from "../internal/validation-shared/pushViolation";
import { readContinuityTolerances } from "../internal/motion-validation/readContinuityTolerances";
import { representableAxis } from "../internal/production-validation/representableAxis";
import { stagedLightKinds } from "../internal/shot-artifacts/stagedLightKinds";
import { toValidation } from "../internal/validation-shared/toValidation";
import { validateRefinementCycles } from "../internal/production-validation/validateRefinementCycles";
import { validateSurface } from "../internal/production-validation/validateSurface";
import { validateUniqueIds } from "../internal/production-validation/validateUniqueIds";

/** Validate scripts, shots, spaces, environments and camera inspection. */
export namespace AutoMovieEngineProductionValidation {
  /**
   * Resolve end/opening states in playback order and compare adjacent beat
   * boundaries for advisory discontinuity.
   */
  export function validateFilmContinuity(
    props: IAutoMovieValidateFilmContinuity.IProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const tolerances: IAutoMovieContinuityTolerances | null =
      readContinuityTolerances(
        props.positionTolerance,
        props.facingToleranceDeg,
        "$input",
        collector,
      );
    if (tolerances === null || props.beats.length < 2)
      return collector.toValidation();

    const snapshots: IBeatBoundary[] = props.beats.map(
      (
        beat: IAutoMovieResolveBeatProps,
      ): { end: IAutoMovieBeatEndState; opening: IAutoMovieBeatEndState } => ({
        end: AutoMovieEngineBeat.resolveBeatEnd(beat),
        opening: AutoMovieEngineBeat.resolveBeatOpening(beat),
      }),
    );
    for (let i: number = 1; i < snapshots.length; ++i)
      compareContinuityBoundary(
        snapshots[i - 1]!.end,
        snapshots[i]!.opening,
        `$input.beats[${i}]`,
        tolerances,
        collector,
      );
    return collector.toValidation();
  }

  /**
   * Validate the screenplay refinement tree against its script's flat beats,
   * the structural gate a script with a `tree` must pass before commit.
   *
   * Checks, all `error` severity:
   *
   * - Node ids are non-empty and unique.
   * - Exactly one root (`parent: null`) exists and it is the `intent`: the tree
   *   refines one film-level thought; a rootless forest or a second root is two
   *   films in one script.
   * - Every `parent` resolves, the refinement axis is acyclic, and each child's
   *   kind may refine its parent's kind ({@link ALLOWED_PARENTS}); a beat is
   *   always a leaf.
   * - `temporal` and every `interactsWith` entry resolve to an existing node and
   *   never to the node itself.
   * - Beat-kind nodes join the flat `beats` 1:1: every beat node names a real
   *   beat id, no two nodes claim one beat, and every beat is claimed: a tree
   *   that forgets a beat silently drops authored structure.
   * - Dialogue anchors are finite and `>= 0` when non-null.
   * - Intent logline and theme are nonblank and exactly match the flat script
   *   header, so screenplay rendering cannot silently replace authored
   *   metadata.
   * - Group rationales are nonblank prose, rather than empty bracketed headings.
   *
   * The cross-edge semantics (feedback propagation up the refinement chain) are
   * consumed later; this validator only guarantees the graph is well-formed.
   */
  export function validateScriptTree(
    props: IAutoMovieValidateScriptTree.IProps,
  ): IAutoMovieValidation {
    const path: string = "$input.tree";
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const { tree, beats }: typeof props = props;

    const byId: Map<string, IAuthoredScriptNode> = new Map();
    tree.forEach((node: IAutoMovieScriptNode, i: number): void => {
      const np: string = `${path}[${i}]`;
      const existing: IAuthoredScriptNode | undefined = byId.get(node.id);
      if (existing !== undefined) {
        out.push(
          "type",
          `${np}.id`,
          `node id "${node.id}" is duplicated; first declared at ${path}[${existing.index}].id`,
          node.id,
        );
        return;
      }
      byId.set(node.id, { node, index: i });
    });

    const roots: IAuthoredScriptNode[] = tree.flatMap(
      (node: IAutoMovieScriptNode, index: number): IAuthoredScriptNode[] =>
        node.parent === null ? [{ node, index }] : [],
    );
    if (roots.length !== 1)
      out.push(
        "type",
        path,
        `the refinement tree needs exactly one root (parent: null), but found ${roots.length}`,
        roots.map((entry: IAuthoredScriptNode): string => entry.node.id),
      );
    for (const { node: root, index } of roots)
      if (root.kind !== "intent")
        out.push(
          "type",
          `${path}[${index}].kind`,
          `the root must be the "intent" the tree refines, but "${root.id}" is a "${root.kind}"`,
          root.kind,
        );

    tree.forEach((node: IAutoMovieScriptNode, i: number): void => {
      const np: string = `${path}[${i}]`;
      if (node.kind === "intent") {
        for (const field of ["logline", "theme"] as const) {
          out.nonEmpty(
            `${np}.payload.${field}`,
            node.payload[field],
            `intent ${field}`,
          );
          if (node.payload[field] !== props[field])
            out.push(
              "type",
              `${np}.payload.${field}`,
              `intent ${field} must exactly match the script's flat ${field}`,
              node.payload[field],
            );
        }
      } else if (node.kind === "group")
        out.nonEmpty(
          `${np}.payload.rationale`,
          node.payload.rationale,
          "group rationale",
        );
      if (node.parent !== null) {
        const parent: IAuthoredScriptNode | undefined = byId.get(node.parent);
        if (parent === undefined) {
          out.push(
            "type",
            `${np}.parent`,
            `parent "${node.parent}" is not a node of this tree`,
            node.parent,
          );
        } else if (node.kind === "intent") {
          out.push(
            "type",
            `${np}.parent`,
            `an "intent" is the root thought and cannot refine another node`,
            node.parent,
          );
        } else if (!ALLOWED_PARENTS[node.kind].includes(parent.node.kind)) {
          out.push(
            "type",
            `${np}.parent`,
            `a "${node.kind}" cannot refine a "${parent.node.kind}" (allowed: ${ALLOWED_PARENTS[node.kind].join(", ")})`,
            node.parent,
          );
        }
      }

      if (node.temporal !== null) {
        if (node.temporal === node.id)
          out.push(
            "type",
            `${np}.temporal`,
            "a node cannot temporally follow itself",
            node.temporal,
          );
        else if (!byId.has(node.temporal))
          out.push(
            "type",
            `${np}.temporal`,
            `temporal predecessor "${node.temporal}" is not a node of this tree`,
            node.temporal,
          );
      }
      node.interactsWith.forEach((other: string, j: number): void => {
        if (other === node.id)
          out.push(
            "type",
            `${np}.interactsWith[${j}]`,
            "a node cannot interact with itself",
            other,
          );
        else if (!byId.has(other))
          out.push(
            "type",
            `${np}.interactsWith[${j}]`,
            `interaction target "${other}" is not a node of this tree`,
            other,
          );
      });
    });

    validateRefinementCycles(byId, out, path);

    const beatIds: Set<string> = new Set(
      beats.map((beat: IAutoMovieBeat): string => beat.id),
    );
    const claimed: Map<string, number> = new Map();
    tree.forEach((node: IAutoMovieScriptNode, i: number): void => {
      if (node.kind !== "beat") return;
      const np: string = `${path}[${i}].payload`;
      if (!beatIds.has(node.payload.beat)) {
        out.push(
          "type",
          `${np}.beat`,
          `beat node "${node.id}" refines beat "${node.payload.beat}", which is not in the script's beats`,
          node.payload.beat,
        );
      } else {
        const first: number | undefined = claimed.get(node.payload.beat);
        if (first !== undefined)
          out.push(
            "type",
            `${np}.beat`,
            `beat "${node.payload.beat}" is already refined by ${path}[${first}]; each beat joins exactly one node`,
            node.payload.beat,
          );
        else claimed.set(node.payload.beat, i);
      }
      node.payload.dialogue.forEach(
        (line: (typeof node.payload.dialogue)[number], j: number): void => {
          if (line.anchor !== null && line.anchor < 0)
            out.push(
              "range",
              `${np}.dialogue[${j}].anchor`,
              `dialogue anchor must be >= 0 or null, but was ${line.anchor}`,
              line.anchor,
            );
        },
      );
    });
    beats.forEach((beat: IAutoMovieBeat, i: number): void => {
      if (!claimed.has(beat.id))
        out.push(
          "type",
          path,
          `beat "${beat.id}" ($input.beats[${i}]) has no beat node; a tree must refine every beat`,
          beat.id,
        );
    });

    return out.toValidation();
  }

  /**
   * Admit shot/scene/camera references, performances, motion clips, polygon
   * body cue, practical surface track, flame cue, surface graphic track and
   * font source staged-node references, a bound flame's light clip, a feed
   * camera other than the shot's own, metadata and delivered-camera clearance
   * correspondence.
   *
   * A replay host can pass its staged skeleton resolver to check polygon cue
   * pivots and branch overlap on the same rig it will draw. Without a resolver,
   * cue checks cover staged node ids, duplicate targets and fields.
   */
  export function validateShotArtifact(
    shot: IAutoMovieShot,
    scene: IAutoMovieScene,
    motionIds: ReadonlySet<string> | null,
    skeleton?: (subject: string) => IAutoMovieSkeleton | null,
  ): IAutoMovieValidation {
    const collector: AutoMovieEngineViolationCollector =
      new AutoMovieEngineViolationCollector();
    const violations: IAutoMovieConstraintViolation[] = collector.items;
    if (shot.scene !== scene.id)
      pushViolation(
        violations,
        "type",
        "$input.scene",
        `shot scene "${shot.scene}" must match scene "${scene.id}"`,
        shot.scene,
      );
    const cameraIds: Set<string> = new Set(
      scene.cameras.map((camera: IAutoMovieCamera): string => camera.id),
    );
    if (!cameraIds.has(shot.camera))
      pushViolation(
        violations,
        "type",
        "$input.camera",
        `shot camera "${shot.camera}" must reference a scene camera`,
        shot.camera,
      );
    AutoMovieEngineValidation.validateRange(
      shot.duration,
      "$input.duration",
      0,
      Infinity,
      "shot duration",
      violations,
      false,
    );

    const nodeIds: Set<string> = new Set(
      scene.nodes.map((node: { id: string }): string => node.id),
    );
    AutoMovieEngineValidation.validateUniqueBy(
      shot.performances.map(
        (
          performance: IAutoMovieShotPerformance,
          index: number,
        ): { id: string; path: string } => ({
          id: performance.node,
          path: `$input.performances[${index}].node`,
        }),
      ),
      "shot performance node",
      violations,
    );
    shot.performances.forEach(
      (performance: IAutoMovieShotPerformance, i: number): void => {
        const path: string = `$input.performances[${i}]`;
        if (!nodeIds.has(performance.node))
          pushViolation(
            violations,
            "type",
            `${path}.node`,
            `performance node "${performance.node}" must reference a scene node`,
            performance.node,
          );
        AutoMovieEngineValidation.validateRange(
          performance.startOffset,
          `${path}.startOffset`,
          0,
          shot.duration,
          "performance startOffset",
          violations,
        );
        if (
          performance.motion !== null &&
          motionIds !== null &&
          !motionIds.has(performance.motion)
        )
          pushViolation(
            violations,
            "type",
            `${path}.motion`,
            `performance motion "${performance.motion}" must reference a compiled motion`,
            performance.motion,
          );
      },
    );

    if (shot.cameraMotion !== null)
      AutoMovieEngineMotionValidation.validateClipArtifact(shot.cameraMotion, "$input.cameraMotion", violations);
    validateUniqueIds(
      shot.objectMotions,
      "$input.objectMotions",
      "object motion clip id",
      violations,
    );
    shot.objectMotions.forEach((clip: IAutoMovieClip, i: number): void =>
      AutoMovieEngineMotionValidation.validateClipArtifact(
        clip,
        `$input.objectMotions[${i}]`,
        violations,
      ),
    );
    appendLightMotionsArtifact(
      shot.lightMotions,
      "$input.lightMotions",
      stagedLightKinds(scene),
      violations,
    );

    appendPolygonBodyCuesArtifact(
      shot.polygonBodyCues,
      scene.nodes,
      shot.duration,
      collector,
      skeleton,
    );
    appendPracticalSurfacesArtifact(
      shot.practicalSurfaces,
      scene.nodes,
      shot.duration,
      violations,
    );
    // A bound flame names its binding, which the compiled shot carries as the
    // light clip of the same id.
    appendFlamesArtifact(shot.flames, scene.nodes, shot.duration, collector, {
      lights: new Set(
        (shot.lightMotions ?? []).map((clip: IAutoMovieClip): string => clip.id),
      ),
    });
    AutoMovieEngineTypography.validateFontSources(
      shot.fonts,
      "$input.fonts",
      collector,
    );
    appendSurfaceGraphicsArtifact(
      shot.surfaceGraphics,
      scene.nodes,
      shot.duration,
      collector,
      undefined,
      new Set(
        (shot.fonts ?? []).map(
          (source: IAutoMovieFontSource): string => source.id,
        ),
      ),
      { ids: cameraIds, shot: shot.camera },
    );
    appendShotMetadataArtifact(shot, "$input", cameraIds, violations);
    const deliveredCameras: Set<string> = new Set([
      shot.camera,
      ...(shot.coverage ?? []).map(
        (take: IAutoMovieShotCoverage): string => take.camera,
      ),
    ]);
    const clearanceCameras: Set<string> = new Set(
      scene.cameras
        .filter(
          (camera: IAutoMovieCamera): boolean =>
            deliveredCameras.has(camera.id) && camera.clearance !== undefined,
        )
        .map((camera: IAutoMovieCamera): string => camera.id),
    );
    if (clearanceCameras.size > 0 && shot.cameraClearance === undefined)
      pushViolation(
        violations,
        "type",
        "$input.cameraClearance",
        "every delivered camera with a physical envelope must carry one accepted clearance report",
        shot.cameraClearance,
      );
    const reportedCameras: Set<string> = new Set(
      (shot.cameraClearance ?? []).map(
        (report: IAutoMovieCameraClearanceReport): string => report.camera,
      ),
    );
    for (const camera of clearanceCameras)
      if (!reportedCameras.has(camera))
        pushViolation(
          violations,
          "type",
          "$input.cameraClearance",
          `delivered camera "${camera}" declares a physical envelope but has no accepted clearance report`,
          shot.cameraClearance,
        );
    for (const camera of reportedCameras)
      if (!clearanceCameras.has(camera))
        pushViolation(
          violations,
          "type",
          "$input.cameraClearance",
          `clearance report camera "${camera}" must be a delivered camera that declares a physical envelope`,
          camera,
        );

    return toValidation(violations);
  }

  /**
   * Admit environment image/background, intensity, exposure and shadow policy.
   *
   * A declared image requires a null flat background. Color delegates to
   * validateColor's linear RGBA and matching sRGB label contract. Intensity is
   * nonnegative, exposure positive, and rotation finite degrees.
   *
   * Supplying admitted light traits also checks the supported shadow profile,
   * retaining its original scene-light paths on refusal. It collects all
   * independent faults without changing input or requiring a renderer.
   */
  export function validateSceneEnvironment(
    props: IAutoMovieValidateSceneEnvironment.IProps,
  ): IAutoMovieValidation {
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const value: IAutoMovieSceneEnvironment = props.environment;
    if (value.image !== null && value.background !== null)
      out.push(
        "type",
        "$input.background",
        "environment background must be null when an image supplies the background",
        value.background,
      );
    if (value.background !== null)
      validateColor(value.background, "$input.background", out);
    intervalRange(
      value.intensity,
      0,
      false,
      "$input.intensity",
      "intensity",
      out,
    );
    intervalRange(value.exposure, 0, true, "$input.exposure", "exposure", out);
    if (props.lights !== undefined) {
      const profile: IAutoMovieResolveShadowProfile.IResult =
        AutoMovieEngineRenderShadow.resolveAutoMovieShadowProfile({
          lights: props.lights,
          shadows: value.shadows,
        });
      if (!profile.success) out.items.push(...profile.violations);
    }
    return out.toValidation();
  }

  /**
   * Admit unique surface ids and resolving walkable ids, XZ footprint rings
   * with strictly interior disjoint holes, one ground rule and optional opaque
   * color.
   */
  export function validateSpace(
    props: IAutoMovieValidateSpace.IProps,
  ): IAutoMovieValidation {
    const path: string = "$input";
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const { space }: { space: IAutoMovieSpace } = props;

    const ids: Set<string> = new Set<string>();
    space.surfaces.forEach((surface: IAutoMovieSurface, i: number): void => {
      const sp: string = `${path}.surfaces[${i}]`;
      if (ids.has(surface.id))
        collector.push(
          "type",
          `${sp}.id`,
          `surface id "${surface.id}" must be unique within the space`,
          surface.id,
        );
      ids.add(surface.id);
      validateSurface(surface, sp, collector);
    });

    const walked: Set<string> = new Set<string>();
    space.walkable.forEach((id: string, i: number): void => {
      const wp: string = `${path}.walkable[${i}]`;
      if (!ids.has(id))
        collector.push(
          "type",
          wp,
          `walkable id "${id}" does not resolve to any surface of this space`,
          id,
        );
      if (walked.has(id))
        collector.push("type", wp, `walkable id "${id}" is duplicated`, id);
      walked.add(id);
    });

    return collector.toValidation();
  }

  /**
   * Record unsupported numeric values in a surface height rule.
   *
   * Constant and plane coefficients must be finite. A heightfield uses finite
   * origins, positive finite spacings and at least two knots per axis. Counts
   * must be safe integers. Each axis must advance through distinct finite
   * coordinates, and the row-major sample array must be dense and finite.
   *
   * @param rule The height rule with its world-space lengths in metres.
   * @param path Prefix of the fields reported as range violations.
   * @param collector Recipient of the violations.
   */
  export function validateSurfaceHeightRule(
    rule: IAutoMovieHeightRule,
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    if (rule.kind === "constant" || rule.kind === "plane") return;

    const xSpacing: boolean = positiveSpacing(
      rule.spacingX,
      `${path}.spacingX`,
      collector,
    );
    const zSpacing: boolean = positiveSpacing(
      rule.spacingZ,
      `${path}.spacingZ`,
      collector,
    );
    const columns: boolean = dimension(
      rule.columns,
      `${path}.columns`,
      collector,
    );
    const rows: boolean = dimension(rule.rows, `${path}.rows`, collector);
    if (!columns || !rows) return;

    const count: number = rule.columns * rule.rows;
    if (rule.samples.length !== count) {
      collector.push(
        "range",
        `${path}.samples`,
        `a heightfield of ${rule.columns} by ${rule.rows} needs exactly ${count} row-major samples, but had ${rule.samples.length}`,
        rule.samples.length,
      );
      return;
    }

    if (xSpacing)
      representableAxis(
        rule.originX,
        rule.spacingX,
        rule.columns,
        `${path}.spacingX`,
        collector,
      );
    if (zSpacing)
      representableAxis(
        rule.originZ,
        rule.spacingZ,
        rule.rows,
        `${path}.spacingZ`,
        collector,
      );
  }

  /**
   * Classify delivery framing and the available occlusion evidence.
   *
   * An excluded projection has no occlusion grade. Pixel measurements use
   * nonnegative safe integer counts, with visible at most isolated. Zero
   * isolated pixels reports an absent target footprint. A finite limit in [0,
   * 1] grades the measured ratio. Valid sparse ray counts supply evidence when
   * pixel counts are unavailable or invalid.
   *
   * @param input Framing result, optional counts and optional occlusion limit.
   * @returns The framing and status of the strongest available observation.
   */
  export function classifyAutoMovieCameraInspection(
    input: IAutoMovieCameraInspection,
  ): IAutoMovieCameraInspection.IResult {
    const { framing, pixels, witnesses, maxOcclusionRatio } = input;
    if (
      framing === "outside" ||
      framing === "before-near" ||
      framing === "past-far"
    )
      return { framing, occlusion: { status: "not-applicable" } };

    if (
      pixels !== undefined &&
      pixels.visible >= 0 &&
      pixels.visible <= pixels.isolated
    ) {
      if (pixels.isolated === 0)
        return { framing, occlusion: { status: "no-target-pixels" } };
      const ratio: number = (pixels.isolated - pixels.visible) / pixels.isolated;
      const status: "measured" | "within-limit" | "above-limit" =
        maxOcclusionRatio === undefined ||
        maxOcclusionRatio < 0 ||
        maxOcclusionRatio > 1
          ? "measured"
          : ratio > maxOcclusionRatio
            ? "above-limit"
            : "within-limit";
      return { framing, occlusion: { status, pixels, ratio } };
    }

    return {
      framing,
      occlusion:
        witnesses !== undefined &&
        witnesses.blocked >= 0 &&
        witnesses.clear >= 0 &&
        (witnesses.blocked > 0 || witnesses.clear > 0)
          ? { status: "witnesses", samples: witnesses }
          : { status: "unmeasured" },
    };
  }
}
