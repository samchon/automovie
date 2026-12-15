import type {
  IAutoMovieArticulatedRig,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IAutoMovieCoreMotionChainWave } from "./IAutoMovieCoreMotionChainWave";
import type { IAutoMovieCoreMotionChainWaveSerpenoid } from "./IAutoMovieCoreMotionChainWaveSerpenoid";
import type { IAutoMovieCoreMotionChainWaveTransverse } from "./IAutoMovieCoreMotionChainWaveTransverse";

/**
 * A bending chain wave played on a rig's chain of hinges.
 *
 * The rig's root carries the wave's first link, and each hinge the link behind
 * it. At rest the chain runs from its head along the root's `-Z`, as the
 * wave's chain frame does, so the root's frame is the wave's, shifted to the
 * head.
 */
export interface IAutoMovieCoreMotionChainHinges<Link extends string> {
  /** The rig, its root carrying the head's link. */
  rig: IAutoMovieArticulatedRig<Link>;

  /**
   * The hinges between the wave's links, head to tail, one fewer than the
   * links: the first rides the root and each other the hinge ahead of it.
   */
  hinges: readonly Link[];

  /** The bending wave, its links the rig's own at rest, head to tail. */
  wave:
    | IAutoMovieCoreMotionChainWaveTransverse
    | IAutoMovieCoreMotionChainWaveSerpenoid;
}

/** Companion types of {@link IAutoMovieCoreMotionChainHinges}. */
export namespace IAutoMovieCoreMotionChainHinges {
  /** The prepared wave and the rig's pose by film second. */
  export interface IPrepared<Link extends string> {
    /** The wave, prepared once. */
    wave: IAutoMovieCoreMotionChainWave.IPrepared;

    /**
     * Each hinge's travel over the whole wave, head to tail, degrees, each
     * within its hinge's range.
     */
    travels: IAutoMovieCoreMotionChainWave.ITurn[];

    /**
     * The rig's pose at a film second.
     *
     * @param t Film seconds.
     * @returns The root and each hinge's travel.
     */
    at: (t: number) => IPose<Link>;
  }

  /** The rig's pose at one second. */
  export interface IPose<Link extends string> {
    /**
     * The root's frame in its own rest frame: turned about the chain's head
     * as the wave turns its first link, so a caller places it after the
     * entity's placement.
     */
    root: IAutoMovieRigidTransform;

    /** Each hinge's travel, degrees. */
    travels: Partial<Record<Link, number>>;
  }

  /** Why a chain is refused: its wave's reasons, or a hinge that cannot play it. */
  export type RefusalKind = IAutoMovieCoreMotionChainWave.RefusalKind | "hinge";
}
