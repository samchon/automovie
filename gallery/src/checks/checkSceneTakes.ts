import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieConstraintError,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { BakedTake } from "../baked/BakedTake";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import type { IPlaygroundRefusal } from "../playground/structures/IPlaygroundRefusal";
import { SCENES } from "../scenes/SCENES";
import { SCENE_FPS } from "../scenes/SCENE_FPS";
import { SceneTake } from "../scenes/SceneTake";
import type { IScene } from "../scenes/structures/IScene";
import { TakeCompute } from "../takes/package/TakeCompute";
import type { ITake } from "../takes/structures/ITake";
import { checkEntityTake } from "./checkEntityTake";
import { checkEntityTakeSurfaces } from "./checkEntityTakeSurfaces";
import { compareBakedTake } from "./compareBakedTake";

/**
 * Play every published take at the scene rate through the exact endpoint.
 *
 * The bake computes only a scene's first take, so a seed, body or skill take a
 * page computes on demand is otherwise first played by a visitor. Each take
 * must come back from its baked form exactly as it was computed.
 * Each take is its own job so one failure leaves the other results visible.
 * A take that does not play as declared is judged as it is drawn, beside what
 * is wrong with it.
 * The bake and named checks reuse the prepared performance.
 */
export namespace checkSceneTakes {
  /** One published take of a scene. */
  export interface ITakeJob {
    /** The scene's id. */
    id: string;

    /** The take's place among the scene's takes. */
    index: number;

    /** The take's label, for the report. */
    label: string;
  }

  /** A take as its job played it. */
  export interface IPlayed {
    /** The take's scene. */
    scene: IScene;

    /** The played take. */
    take: IScene.ITake;

    /** The composition the take performs. */
    composition: IPlaygroundComposition;

    /** The performance planned and posed for the track. */
    performance: IAutoMoviePerformanceReader;

    /** The take decoded from its baked format. */
    baked: ITake;

    /** The open session that played the take. A check reads its finished products again. */
    compiler: AutoMovieCompiler;
  }

  /** What playing one take gave. */
  export type IResult = IResult.ISuccess | IResult.IFailure;
  export namespace IResult {
    /** The take played as declared and round-tripped. */
    export type ISuccess = IAutoMovieResult.ISuccess<IInspected, IFinding>;

    /** The take did not play as declared. Its value is what is drawn, or null when nothing is. */
    export type IFailure = IAutoMovieResult.IFailure<IInspected | null, IFinding>;

    /** What the named checks read. */
    export type IInspected = Omit<IPlayed, "performance" | "compiler"> & ICastInspection;

    /** A failed gallery admission named in the verification report. */
    export interface IFinding extends IAutoMovieConstraintError {
      /** The take's public scene id, index and label. */
      job: ITakeJob;

      /** The original findings when the take does not play as declared. */
      refusal?: IPlaygroundRefusal;
    }


    interface ICastInspection {
      performance: IAutoMoviePerformanceReader | undefined;
    }
  }

  /** The takes of one scene a named check reads. */
  interface ISelection {
    /** The scene's id. */
    scene: string;

    /** The places of the takes it reads among the scene's takes. */
    takes: readonly number[];
  }

  /** A check on the baked track, including scenes with no human performer. */
  export interface ITrackReader extends ISelection {
    /** Assert on one played take, and return what {@link IReader.read} returns. */
    readTrack: (played: Omit<IPlayed, "performance">) => number | void;
  }

  /** A check that requires a prepared human performance. */
  export interface IReader extends ISelection {
    /**
     * Assert on one played take.
     *
     * @returns For a check that reads whatever any take declares, how many of
     *   those declarations it judged; zero leaves the take unread. Nothing
     *   for a check written for this scene.
     * @throws AssertionError When the take breaks the check.
     */
    read: (played: IPlayed) => number | void;
  }

  /**
   * List the takes of the named scenes.
   *
   * @param ids The scene ids to play; each must name a listed scene that plays.
   * @returns Every take, scene by scene in the given order.
   * @throws AssertionError When an id names no scene with a composition, or a
   *   scene marked refused.
   */
  export function list(ids: readonly string[]): ITakeJob[] {
    return ids.flatMap((id: string): ITakeJob[] => {
      const takes: IScene["takes"] = scene(id).takes;
      assert.ok(takes.length > 0, `${id} has no published take`);
      return takes.map(
        ({ label }: IScene["takes"][number], index: number): ITakeJob => ({
          id,
          index,
          label,
        }),
      );
    });
  }

  /**
   * The composition one take performs: its scene's composition with the take
   * applied, as the page and the bake receive it.
   *
   * @param job The take.
   * @returns The composition.
   */
  export function compose(job: ITakeJob): IPlaygroundComposition {
    const found: IScene = scene(job.id);
    // `scene` asserted the composition, and `list` numbered these takes.
    return SceneTake.apply(found.composition!, found.takes[job.index]!);
  }

  /**
   * Play one take.
   *
   * @param compiler The session that prepares it.
   * @param job The take.
   * @param composition The composition selected for this take by `compose`.
   * @param demand Optional reader observations requested alongside playback.
   * @returns The played take, with why it does not play as declared if so.
   */
  export function play(
    compiler: AutoMovieCompiler,
    job: ITakeJob,
    composition: IPlaygroundComposition,
    demand?: IAutoMoviePerformanceReader.IRequest,
  ): IResult {
    let performance: IAutoMoviePerformanceReader | undefined;
    const result: ReturnType<typeof TakeCompute.take> = TakeCompute.take(
      composition,
      SCENE_FPS,
      (built: IAutoMoviePerformanceReader | undefined): void => {
        performance = built;
      },
      undefined,
      undefined,
      demand,
      compiler,
    );
    return prepareAdmission(composition, result, performance)(job);
  }

  /**
   * Admit a computed take for every scene that uses its composition. Decode
   * the baked take and compare it with the computed one once, then attach the
   * scene and take to each verdict.
   *
   * @param composition The composition it performed, as `compose` gives it.
   * @param result What `TakeCompute.take` returned for it at `SCENE_FPS`.
   * @param performance The human performance, absent for an entity study.
   * @param encoded The take's baked bytes when the caller already encoded them,
   *   as the bake does to store the take; encoded here when absent.
   * @returns The result for each scene's take.
   */
  export function prepareAdmission(
    composition: IPlaygroundComposition,
    result: ReturnType<typeof TakeCompute.take>,
    performance: IAutoMoviePerformanceReader | undefined,
    encoded?: Uint8Array,
  ): (job: ITakeJob) => IResult {
    const errors: ((job: ITakeJob) => IResult.IFinding)[] = [];
    if (!("track" in result)) errors.push(describe(result.stack ?? result.message, result));
    const shown: ITake | null = "track" in result ? result : result.take;
    if (shown === null)
      return (job: ITakeJob): IResult.IFailure =>
        ({ success: false, value: null, errors: errors.map((finding) => finding(job)) });
    const baked: ITake = BakedTake.decode(encoded ?? BakedTake.encode(shown));
    const lost: string | null = compareBakedTake(shown, baked);
    if (lost !== null) errors.push(describe(lost));
    try {
      if (composition.entityMotion !== undefined)
        checkEntityTake(composition.entityMotion, baked);
      else if (composition.water !== undefined)
        checkEntityTakeSurfaces(composition, baked);
    } catch (error: unknown) {
      errors.push(describe(TakeCompute.describeThrown(error, "checking the baked take")));
    }
    return (job: ITakeJob): IResult => {
      const found: IScene = scene(job.id);
      const value: IResult.IInspected = {
        scene: found,
        take: found.takes[job.index]!,
        composition,
        performance,
        baked,
      };
      return errors.length === 0
        ? { success: true, value }
        : { success: false, value, errors: errors.map((finding) => finding(job)) };
    };
  }

  /** Name each scene and take that shares the failed composition. */
  function describe(
    message: string,
    refusal?: IPlaygroundRefusal,
  ): (job: ITakeJob) => IResult.IFinding {
    return (job: ITakeJob): IResult.IFinding => ({
      job,
      domain: "constraint",
      kind: "coverage",
      severity: "error",
      path: `$input.takes[${job.index}]`,
      value: job.id,
      expected: "a playable take whose baked track preserves the defined scene checks",
      reason: message,
      fix: "Correct the reported scene or playback invariant and recompute the take.",
      ...(refusal === undefined ? {} : { refusal }),
    });
  }
}

function scene(id: string): IScene {
  const found: IScene | undefined = SCENES.find(
    (candidate: IScene): boolean => candidate.id === id,
  );
  assert(found?.composition, `${id} is a listed scene with a composition`);
  return found;
}
