import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPlayback,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * Carry authored stationary intervals and paired playback across a prop
 * adapter. The declaration belongs to the original root and socket readers.
 */
export namespace AutoMovieEngineRigidCarrierSample {
  /** The source clock and all parts are constant on this film interval. */
  export interface IHold {
    /** Film time it starts at, in; possibly negative infinity. */
    readonly start: number;
    /** Film time it ends at, out; possibly positive infinity. */
    readonly end: number;
    /**
     * Test whether the film time belongs to this stationary domain, using the
     * carrier producer's clock arithmetic for boundary inclusion.
     */
    contains(t: number): boolean;
  }

  /** An independently callable root and socket reader with one owned clock. */
  export interface IBinding {
    /** Rigid carrier frame in world space. */
    readonly motion: Motion & ICarrier;
    /** Articulated material frame of a named carrier socket, in world space. */
    readonly point: Point;
  }

  /** Same-time outputs from one actual read of an authored carrier. */
  export interface IRead {
    /** The carrier's actual world placement at this film time. */
    readonly frame: IAutoMovieRigidTransform;
    /** A named material point in world space at the same film time. */
    point(id: string): IAutoMovieTransform;
  }

  /** Borrowed dispatch pair, keyed by the root reader's actual identity. */
  export interface ISample {
    /** Exact root reader that owns these stationary intervals and playback. */
    readonly motion: Motion;

    /** Source model whose object identity admits the adapter. */
    readonly model: object;

    /** Source socket reader whose identity must match the adapter input. */
    readonly point: Point;

    /** Copied stationary interval records on the source's film clock. */
    readonly holds: readonly IHold[];

    /** Optional paired root and socket playback on the source's film clock. */
    readonly playback?: IAutoMovieMotionPlayback<IRead>;
  }

  /** An adapter's actual readers, rather than the wrappers' declared types. */
  export interface IAdapted {
    /** Root reader installed on the prop when the adapter admitted it. */
    readonly motion: IAutoMovieMotionHumanProp["motion"];

    /** Socket reader installed on the prop at the same admission. */
    readonly point: IAutoMovieMotionHumanProp["point"];

    /** Borrowed stationary intervals belonging to the admitted reader pair. */
    readonly holds: readonly IHold[];

    /** Optional same-time playback valid while both prop readers still match. */
    readonly playback?: IAutoMovieMotionPlayback<IRead>;
  }

  /** A root reader carries the metadata its author published with it. */
  export interface ICarrier {
    /** The producer's clock pair and domains, given by {@link bind}. */
    readonly sample?: ISample;
  }

  /** A prop carries the metadata its adapter transferred to it. */
  export interface IAdaptable {
    /** The adapted readers and domains, given by {@link adapt}. */
    readonly adapted?: IAdapted;
  }

  /**
   * Publish the producer's actual clock pair, its constant domains and any
   * paired playback.
   */
  export function bind(
    model: object,
    motion: Motion,
    point: Point,
    holds: readonly IHold[],
    playback?: IAutoMovieMotionPlayback<IRead>,
  ): IBinding {
    const read: Motion = (t: number): IAutoMovieRigidTransform => motion(t);
    const sample: ISample = Object.freeze({
      motion: read,
      model,
      point,
      playback,
      holds: Object.freeze(
        holds.map((hold: IHold): IHold => Object.freeze({ ...hold })),
      ),
    });
    return {
      motion: Object.defineProperty(read, "sample", { value: sample }),
      point,
    };
  }

  /**
   * The prop with the domains and paired playback of its carrier, transferred
   * only for the actual callback pair from the same model; the prop itself
   * otherwise.
   */
  export function adapt(
    prop: IAutoMovieMotionHumanProp,
    model: object,
    motion?: ((t: number) => unknown) & ICarrier,
    point?: Point,
  ): IAutoMovieMotionHumanProp & IAdaptable {
    const sample: ISample | undefined = motion?.sample;
    return sample !== undefined &&
      sample.motion === motion &&
      sample.model === model &&
      sample.point === point
      ? {
          ...prop,
          adapted: Object.freeze({
            motion: prop.motion,
            point: prop.point,
            holds: sample.holds,
            playback: sample.playback,
          }),
        }
      : prop;
  }

  /**
   * Read source-authored domains while the adapted prop still owns both
   * readers.
   */
  export function holds(
    prop: IAutoMovieMotionHumanProp & IAdaptable,
  ): readonly IHold[] | undefined {
    return current(prop)?.holds;
  }

  /**
   * The producer's same-time playback body, when the current prop still owns
   * its exact root and point reader pair. The caller chooses the time.
   */
  export function playback(
    prop: IAutoMovieMotionHumanProp & IAdaptable,
  ): IAutoMovieMotionPlayback<IRead> | undefined {
    return current(prop)?.playback;
  }

  /*
   * The prop's still-current own callback pair, checked without calling
   * getters.
   */
  function current(
    prop: IAutoMovieMotionHumanProp & IAdaptable,
  ): IAdapted | undefined {
    const binding: IAdapted | undefined = prop.adapted;
    return binding !== undefined &&
      Object.getOwnPropertyDescriptor(prop, "motion")?.value ===
        binding.motion &&
      Object.getOwnPropertyDescriptor(prop, "point")?.value === binding.point
      ? binding
      : undefined;
  }

  /**
   * A carrier's world frame at a film time.
   *
   * @param t The film time, seconds.
   * @returns The carrier's rigid world frame.
   */
  export type Motion = (t: number) => IAutoMovieRigidTransform;

  /**
   * A carrier socket's world frame at a film time, with the performance's
   * articulation state composed on the carrier's own movement, as a prop's
   * `point` reads it.
   *
   * @param part The socket's name.
   * @returns The reader of a film time, seconds, and of the articulation state,
   *   each joint's value by name: the socket's world frame.
   */
  export type Point = (
    part: string,
  ) => (
    t: number,
    state: Readonly<Record<string, number>>,
  ) => IAutoMovieTransform;
}
