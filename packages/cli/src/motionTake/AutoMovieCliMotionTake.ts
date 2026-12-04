import {
  AutoMovieEngineEditorial,
  AutoMovieEngineMotionTake,
  AutoMovieEnginePlayback,
} from "@automovie/engine";
import type {
  IAutoMovieCut,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeAnchor,
  IAutoMoviePose,
} from "@automovie/interface";
import { realpath } from "node:fs/promises";

import type { IAutoMovieCliMotionTakeSource } from "./IAutoMovieCliMotionTakeSource";
import { readMotionTakeArtifact } from "../internal/motionTake/readMotionTakeArtifact";
import { readMotionTakeSource } from "../internal/motionTake/readMotionTakeSource";
import { replayMotionTake } from "../internal/motionTake/replayMotionTake";
import { resolveMotionTakePath } from "../internal/motionTake/resolveMotionTakePath";
import { verifyMotionTakeEditPrefix } from "../internal/motionTake/verifyMotionTakeEditPrefix";
import { writeMotionTakeArtifact } from "../internal/motionTake/writeMotionTakeArtifact";

/** Save, reopen and branch reproducible Human motion takes in a production. */
export namespace AutoMovieCliMotionTake {
  /** Files, root and optional creation mode for a single take operation. */
  export interface IOpenInput {
    /** Production root used to resolve the source, packages and artifact. */
    root: string;
    /** Production-relative trusted module exporting `createMotionTakeSource`. */
    source: string;
    /** Production-relative path of the artifact to read or publish. */
    artifact: string;
    /** Omit to reopen. Creation requires an unused artifact destination. */
    create?:
      | ({ mode: "save" } & Parameters<
          typeof AutoMovieEngineMotionTake.resolveMotionTakeAnchor
        >[2])
      | { mode: "branch" };
  }

  /** The reusable reads a replay needs from the production's motion runtime. */
  export interface IPerformance {
    /** Total source seconds. */
    readonly end: number;
    /** People included in the prepared take. */
    readonly performers: readonly IAutoMovieMotionHumanPerformer[];
    /** Sample a named person at exact source seconds. */
    pose(subject: string): (t: number) => IAutoMoviePose;
    /** Return the named person's admitted actions in source order. */
    segments(subject: string): readonly IAutoMovieMotionHumanSegment[];
  }

  /** Prepared original and optional branch, reusable for source-time reads. */
  export interface IReplay {
    /** The original performance compiled from the selected shot. */
    source: IPerformance;
    /** The alternative with its admitted continuation, when a branch exists. */
    branch?: IPerformance;
    /** Source seconds at which the branch starts. */
    branchStart?: number;
    /** Return the prepared performance for a source time and edit occurrence. */
    performanceAt: (seconds: number, entry?: number) => IPerformance;
  }

  /** An admitted artifact and the prepared runtime selected by its anchor. */
  export interface IOpenResult {
    /** The admitted take, including its input provenance. */
    take: IAutoMovieMotionTake;
    /** The runtime compiled from the trusted source. */
    replay: IReplay;
  }

  /**
   * Resolve the authored edit, verify provenance on reopen and prepare replay.
   * Save and branch publish a complete artifact after all admission succeeds.
   * Open only trusted source modules. They execute as ordinary production
   * code.
   *
   * @param props Production root, source and artifact paths, and creation mode.
   * @returns The admitted take and the prepared Human performance reader.
   * @throws On unavailable inputs, changed provenance or unsupported motion.
   */
  export async function open(
    props: AutoMovieCliMotionTake.IOpenInput,
  ): Promise<AutoMovieCliMotionTake.IOpenResult> {
    /*
     * Save, reopen or branch one installed production's supported Human take. Omit
     * `create` to reopen and sample the same runtime at any source second. Only
     * explicitly selected trusted source modules may supply owner inputs.
     *
     * @evidence contracts/development/common.md#meaningful-documentation Names the three operations and explains the runtime and source trust boundary.
     * @evidence contracts/development/implementation.md#principled-implementation Independently admits the authoring inputs, checks current identities and cut placement, builds a Human runtime and publishes only an admitted artifact. Imports no executable path taken from JSON and never replaces the parent or another take.
     * @evidence contracts/development/implementation.md#efficient-algorithms Selects and verifies the artifact and parent, derives the current anchor and then delegates replay and publication. Prepares only the selected current cut and any branch parent, then opens only the selected Human shot. Returns the prepared owner for any number of exact source-time reads without reopening the artifact. Owner performance lifetime transfers to the caller; no filesystem handles remain open.
     */
    const root: string = await realpath(props.root);
    const saved: IAutoMovieMotionTake | undefined =
      props.create === undefined
        ? (await readMotionTakeArtifact(root, props.artifact)).take
        : undefined;
    const { recipe, provenance } = await readMotionTakeSource(
      root,
      props.source,
      saved,
    );
    if (
      props.create &&
      (props.create.mode === "branch") !== (recipe.branch !== undefined)
    )
      throw new Error(
        "take-provenance: select the matching original or branch source module",
      );

    let parent: IAutoMovieCliMotionTakeSource | undefined;
    let parentCut: ReturnType<typeof resolveAnchor> | undefined;
    let lineage: IAutoMovieMotionTake["parent"];
    if (recipe.branch) {
      const original: Awaited<ReturnType<typeof readMotionTakeArtifact>> =
        await readMotionTakeArtifact(root, recipe.branch.artifact);
      if (original.take.parent !== undefined)
        throw new Error("take-provenance: branch the saved original take");
      lineage = { path: recipe.branch.artifact, sha256: original.sha256 };
      if (
        saved &&
        (saved.parent?.path !== lineage.path ||
          saved.parent.sha256 !== lineage.sha256)
      )
        throw new Error(
          "take-provenance: saved branch parent differs from the original artifact",
        );
      const originalInputs: Awaited<ReturnType<typeof readMotionTakeSource>> =
        await readMotionTakeSource(root, recipe.branch.source, original.take);
      parent = originalInputs.recipe;
      if (
        parent.branch ||
        parent.production !== recipe.production ||
        parent.take === recipe.take
      )
        throw new Error(
          "take-provenance: branch requires a distinct take in the original production",
        );
      parentCut = resolveAnchor(parent, original.take.anchor);
      AutoMovieEngineMotionTake.verifyMotionTake(original.take, {
        production: parent.production,
        take: parent.take,
        anchor: parentCut.anchor,
        source: {
          module: recipe.branch.source,
          export: "createMotionTakeSource",
        },
        provenance: originalInputs.provenance,
      });
    }

    const parentAnchor: IAutoMovieMotionTakeAnchor | undefined =
      parentCut?.anchor;
    const selection:
      | Parameters<typeof AutoMovieEngineMotionTake.resolveMotionTakeAnchor>[2]
      | undefined =
      parentAnchor ??
      saved?.anchor ??
      (props.create?.mode === "save" ? props.create : undefined);
    if (selection === undefined)
      throw new Error("take-anchor: missing selected output time");
    const cut: ReturnType<typeof resolveAnchor> = resolveAnchor(
      recipe,
      selection,
    );
    const { anchor } = cut;
    if (
      parentAnchor &&
      (anchor.sequence !== parentAnchor.sequence ||
        anchor.shot !== parentAnchor.shot ||
        anchor.sourceSeconds !== parentAnchor.sourceSeconds)
    )
      throw new Error("take-anchor: branch changes the original saved placement");
    const current: IAutoMovieMotionTake = AutoMovieEngineMotionTake.admitMotionTake(
      {
        version: 1,
        production: recipe.production,
        take: recipe.take,
        source: { module: props.source, export: "createMotionTakeSource" },
        replay: "authored",
        anchor,
        provenance,
        ...(lineage === undefined ? {} : { parent: lineage }),
      },
    );
    if (saved) AutoMovieEngineMotionTake.verifyMotionTake(saved, current);

    const replay: ReturnType<typeof replayMotionTake> = replayMotionTake(
      root,
      recipe,
      anchor,
      parent,
    );
    if (parentCut && replay.branchStart !== undefined)
      verifyMotionTakeEditPrefix(
        parentCut,
        cut,
        anchor.entry,
        replay.branchStart,
      );
    if (props.create)
      await writeMotionTakeArtifact(
        await resolveMotionTakePath(root, props.artifact, "create"),
        current,
      );
    return { take: current, replay };
  }

  /**
   * Execute `save`, `open` or `branch` with the command's positional arguments.
   * `open` includes the pose of each performer at the saved anchor in its
   * JSON.
   *
   * @param props Production root and arguments following `motion-take`.
   * @returns The command's JSON output.
   * @throws On invalid arguments or when the requested take operation fails.
   */
  export async function run(props: {
    root: string;
    args: readonly string[];
  }): Promise<string> {
    const [mode, source, artifact, seconds, entry, side, ...rest] = props.args;
    if (
      !source ||
      !artifact ||
      rest.length ||
      (mode === "save"
        ? !seconds ||
          !Number.isFinite(Number(seconds)) ||
          (entry !== undefined && !/^(0|[1-9]\d*)$/u.test(entry)) ||
          (side !== undefined && side !== "before" && side !== "after")
        : (mode !== "open" && mode !== "branch") || seconds !== undefined)
    )
      throw new Error(
        [
          "Usage:",
          "automovie motion-take save <source-module> <new-artifact> <output-seconds> [entry] [before|after]",
          "automovie motion-take open <source-module> <artifact>",
          "automovie motion-take branch <branch-source-module> <new-artifact>",
        ].join("\n"),
      );

    const { take, replay }: IOpenResult = await open({
      root: props.root,
      source,
      artifact,
      ...(mode === "save"
        ? {
            create: {
              mode,
              outputSeconds: Number(seconds),
              ...(entry === undefined ? {} : { entry: Number(entry) }),
              ...(side === "before" || side === "after" ? { side } : {}),
            },
          }
        : mode === "branch"
          ? { create: { mode } }
          : {}),
    });
    if (mode !== "open") return JSON.stringify(take);

    const secondsAtAnchor: number = take.anchor.sourceSeconds;
    const performance: IPerformance = replay.performanceAt(secondsAtAnchor);
    return JSON.stringify({
      take,
      poses: Object.fromEntries(
        performance.performers.map(({ subject }) => [
          subject,
          performance.pose(subject)(secondsAtAnchor),
        ]),
      ),
    });
  }
}

/**
 * Admit the registered edit and resolve one exact occurrence through the
 * editorial owner.
 */
function resolveAnchor(
  { edit, shots }: IAutoMovieCliMotionTakeSource,
  selection: Parameters<typeof AutoMovieEngineMotionTake.resolveMotionTakeAnchor>[2],
): Parameters<typeof verifyMotionTakeEditPrefix>[0] & {
  anchor: IAutoMovieMotionTakeAnchor;
} {
  const cut: IAutoMovieCut = AutoMovieEngineEditorial.cutSequence(edit, [
    ...shots,
  ]);
  if (!cut.success)
    throw new Error(
      `take-anchor: edit was refused ${JSON.stringify(cut.violations)}`,
    );
  const prepared: ReturnType<
    typeof AutoMovieEnginePlayback.preparePlaybackTimeline
  > = AutoMovieEnginePlayback.preparePlaybackTimeline(cut.sequence, shots);
  return {
    sequence: cut.sequence,
    shots,
    prepared,
    anchor: AutoMovieEngineMotionTake.resolveMotionTakeAnchor(
      cut.sequence,
      prepared,
      selection,
    ),
  };
}
