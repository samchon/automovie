import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieEngineMotionPath } from "./AutoMovieEngineMotionPath";

/** A chain of rigid links laid along a path behind its head. */
export namespace IAutoMovieEngineMotionChainAlong {
  /** One rigid link, head to tail. */
  export interface ILink {
    /** The link's id. */
    link: string;

    /** From its leading to its trailing point, both on the path, metres. */
    length: number;

    /** From its trailing point to the next link's leading one; 0 when absent. */
    gap?: number;
  }

  /** What a chain is laid from. */
  export interface IProps {
    /** The links, head to tail, at least one. */
    links: readonly ILink[];

    /** The path the head's leading point runs on. */
    path: AutoMovieEngineMotionPath.IPrepared;

    /** The head's distance along the path at a film second, metres. */
    head: (seconds: number) => number;

    /** Degrees turned about the path at a distance from the head; 0 absent. */
    twist?: (distance: number) => number;
  }

  /** A laid chain. */
  export interface ILaid {
    /** From the head's leading to the tail's trailing point, metres. */
    length: number;

    /**
     * Each link's world frame at a film second: its leading point, with +Z
     * from its trailing point to it.
     */
    at: (seconds: number) => IAutoMovieRigidTransform[];
  }

  /** Why a chain is refused. */
  export type RefusalKind = "links" | "length" | "closed";
}
