import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieResult,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import { AutoMovieMotionHumanPerformance } from "@automovie/motions";

import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundBodies } from "./PlaygroundBodies";
import { PlaygroundChain } from "./PlaygroundChain";
import { PlaygroundMotionRefusal } from "./PlaygroundMotionRefusal";
import { PlaygroundObjects } from "./PlaygroundObjects";
import { playgroundObjectInstants } from "./playgroundObjectInstants";
import { playgroundWaterLaw } from "./playgroundWaterLaw";

/**
 * Builds the `AutoMovieMotionHumanPerformance` of a composition, which
 * `TakeCompute` calls in the take worker for the playground and every scene
 * alike, so a scene is the performance the playground shows for the same
 * composition.
 */
export namespace PlaygroundPerformance {
  /** One performer to draw. */
  export interface IFigure {
    /** The performer's subject id, which names the figure in the scene. */
    subject: string;

    /** The id of the performer's body among the site's bodies. */
    body: string;

    /** The performer's canonical body. */
    canonical: IAutoMovieHumanCanonicalBody.IBody;
  }

  /** A built performance and what drawing it needs. */
  export interface IBuilt {
    /** The performance. */
    performance: AutoMovieMotionHumanPerformance;

    /** Each performer's body, in the composition's order. */
    figures: IFigure[];

    /** The native soft domains admitted with the placed props. */
    textiles?: NonNullable<IAutoMovieMotionHumanPerformance.IInput["props"]>;
  }

  /** A gallery performance and the located errors of any fallback. */
  export type IResult = IAutoMovieResult<IBuilt, IAutoMovieMotionError>;

  /**
   * Build an admitted gallery performance.
   *
   * An object that waits on an action's instant
   * (`IPlaygroundComposition.Seconds`) is placed after that action: the
   * composition is first built with it holding at its start, the timing that
   * waits on its own cue tracks left out and each chain ending with the last
   * action its instants need (`playgroundObjectInstants.held`), its instants
   * are read from that performance, and the composition is built again with
   * them placed. Every read of the object before an instant sees it stationary
   * in both, so the action it waits on plays as it was placed.
   *
   * @param composition The composition.
   * @returns The performance and its figures.
   * @throws The motion findings when the package refuses the composition.
   * @throws {Error} When the composition needs an operator, a row or a prop the
   *   installed packages lack, or an object waits on an action instant the
   *   composition does not place or on an action that waits on it.
   */
  export function build(composition: IPlaygroundComposition): IBuilt {
    return PlaygroundMotionRefusal.read(prepare(composition));
  }

  /** Prepare a composition and expose the SDK's located result before sampling. */
  export function prepare(
    composition: IPlaygroundComposition,
    oceans: ReadonlyMap<string, playgroundWaterLaw.IPlacedOcean> =
      playgroundWaterLaw.oceans(composition),
  ): IResult {
    const waits: Set<string> = playgroundObjectInstants.waiting(composition);
    if (waits.size === 0) return once(composition, oceans);
    playgroundObjectInstants.check(composition, waits);
    const held: IResult = once(
      playgroundObjectInstants.held(composition, waits),
      oceans,
    );
    if (!held.success) return held;
    const placed = playgroundObjectInstants.placed(composition, held.value.performance);
    if (!placed.success) return { ...placed, value: held.value };
    return once(placed.value, oceans);
  }

  /*
   * Build a composition whose objects wait on no unplaced instant, or hold
   * while they do.
   */
  function once(
    composition: IPlaygroundComposition,
    oceans: ReadonlyMap<string, playgroundWaterLaw.IPlacedOcean>,
  ): IResult {
    const node = PlaygroundChain.build(composition);
    const figures: IFigure[] = [];
    const input: IAutoMovieMotionHumanPerformance.IInput = {
      seed: composition.seed,
      performers: composition.performers.map(
        (
          performer: IPlaygroundComposition.IPerformer,
        ): IAutoMovieMotionHumanPerformance.IInput["performers"][number] => {
          const prepared: PlaygroundBodies.IPrepared = PlaygroundBodies.get(
            performer.body,
          );
          figures.push({
            subject: performer.subject,
            body: performer.body,
            canonical: prepared.canonical,
          });
          return {
            subject: performer.subject,
            body: prepared.body,
            at: { x: performer.x, y: performer.y ?? 0, z: performer.z },
            yaw: performer.yaw,
            proficiency: { type: "level", level: performer.proficiency },
          };
        },
      ),
      composition: node,
      ...(composition.forces === undefined
        ? {}
        : { forces: composition.forces }),
    };

    // Props and cue tracks come from the same placed objects.
    const gaits: Record<string, IPlaygroundComposition.ICue[]> = {};
    const props: IAutoMovieMotionHumanPerformance.IInput["props"] =
      PlaygroundObjects.props(
        composition.objects ?? [],
        composition.performers,
        gaits,
        oceans,
      );

    // The authored cue tracks and each ridden animal's own gait track reach the performance as one set of tracks.
    const cues: Record<string, readonly IAutoMovieScheduleCue[]> =
      Object.fromEntries(
        Object.entries({ ...composition.cues, ...gaits }).map(
          ([id, track]) => [
            id,
            track.map(({ name, seconds }) => ({ name, time: seconds })),
          ],
        ),
      );
    const full: IAutoMovieMotionHumanPerformance.IInput = {
      ...input,
      ...(props === undefined || props.length === 0 ? {} : { props }),
      ...(Object.keys(cues).length === 0 ? {} : { cues }),
    };
    const result: ReturnType<typeof AutoMovieMotionHumanPerformance.prepare> =
      AutoMovieMotionHumanPerformance.prepare(full);
    const textiles = props?.filter((prop) => prop.soft !== undefined) ?? [];
    const value: IBuilt = {
      performance: result.value,
      figures,
      ...(textiles.length === 0 ? {} : { textiles }),
    };
    return { ...result, value };
  }
}
