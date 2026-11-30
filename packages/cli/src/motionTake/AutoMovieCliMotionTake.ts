import type { AutoMovieEngineFilm } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionTake,
  IAutoMoviePose,
} from "@automovie/interface";

import { openMotionTake } from "./internal/openMotionTake";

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
          typeof AutoMovieEngineFilm.resolveMotionTakeAnchor
        >[2])
      | { mode: "branch" };
  }

  /** The reusable reads a replay needs from the production's motion runtime. */
  export interface IPerformance {
    /** Total source seconds. */
    readonly duration: number;
    /** People included in the prepared take. */
    readonly performers: readonly IAutoMovieMotionHumanPerformer[];
    /** Sample a named person at exact source seconds. */
    pose(subject: string, seconds: number): IAutoMoviePose;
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
  export function open(props: IOpenInput): Promise<IOpenResult> {
    return openMotionTake(props);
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
          performance.pose(subject, secondsAtAnchor),
        ]),
      ),
    });
  }
}
