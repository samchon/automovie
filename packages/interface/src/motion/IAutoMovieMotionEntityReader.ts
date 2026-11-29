import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { IAutoMovieMotionCycle } from "./IAutoMovieMotionCycle";
import type { IAutoMovieMotionFrameSample } from "./IAutoMovieMotionFrameSample";
import type { IAutoMovieMotionSlot } from "./IAutoMovieMotionSlot";

/**
 * Read-only access to one entity of a performance at film seconds: its root,
 * its links and its sites, the cycles it publishes, the claims on it, and
 * whether it is still.
 *
 * It is the one capability every law uses to see anything other than its own
 * body. Readers of performers and of props implement it. Every member is
 * required, so a reader proves what it states: a reader with no analytic
 * derivative answers `rate` with null, and the engine then differentiates
 * centrally (`AutoMovieEngineMotionFrame.sample`). Every read is a pure
 * function of its arguments: the same second reads the same in any order.
 */
export interface IAutoMovieMotionEntityReader {
  /** The entity's id. */
  entity: string;

  /**
   * The root's world frame at a film second.
   *
   * @param seconds Film seconds.
   * @returns The frame, world metres.
   */
  root(seconds: number): IAutoMovieRigidTransform;

  /**
   * A link's world frame at a film second.
   *
   * @param link The link id (`AutoMovieHumanoidBone` for a person).
   * @param seconds Film seconds.
   * @returns The frame, world metres.
   * @throws {Error} For a link the entity's rig lacks.
   */
  link(link: string, seconds: number): IAutoMovieRigidTransform;

  /**
   * A site's world frame at a film second, with the articulations it rides at
   * their travel then.
   *
   * @param site The site id (an affordance id, or a person's body region).
   * @param seconds Film seconds.
   * @returns The frame, world metres, `+Y` out of the contact.
   * @throws {Error} For a site the entity lacks.
   */
  site(site: string, seconds: number): IAutoMovieRigidTransform;

  /**
   * The point at a share along a link, from its joint toward its child's joint
   * (or its tip), at a film second.
   *
   * Without `face` the frame is on the link's axis with the link's own
   * rotation; with `face` it is on the link's collider surface there, on the
   * link frame's +Z (`front`), -Z (`back`), +X (`left`) or -X (`right`) side,
   * its +Y the surface's outward normal.
   *
   * @param link The link id.
   * @param share The share from the joint (0) to the child's joint (1).
   * @param face The surface side, or undefined for the axis.
   * @param seconds Film seconds.
   * @returns The frame, world metres.
   * @throws {Error} For a link the rig lacks, one with no single child or tip
   *   to run toward, or a face on a link without a collider to read.
   */
  segment(
    link: string,
    share: number,
    face: "front" | "back" | "left" | "right" | undefined,
    seconds: number,
  ): IAutoMovieRigidTransform;
  /**
   * The analytic derivatives of the root, a link or a site, where the entity's
   * plan has them in closed form.
   *
   * @param target What to differentiate: `root`, or a link or site by id.
   * @param seconds Film seconds.
   * @returns The sample, or null when the plan has no closed form there.
   */
  rate(
    target: IAutoMovieMotionEntityReader.ITarget,
    seconds: number,
  ): IAutoMovieMotionFrameSample | null;

  /**
   * A cycle the entity's plan publishes.
   *
   * @param name The cycle's name.
   * @returns The cycle, or undefined when the plan publishes none of that name.
   */
  cycle(name: string): IAutoMovieMotionCycle | undefined;

  /**
   * A named instant of the entity's plan (a footfall, a top dead centre, an
   * arrival, a door's latch), so another entity's action can wait on it.
   *
   * @param name The instant's name.
   * @returns Its film second, like every other second this reader takes and
   *   gives, or undefined when the plan names no such instant. An action that
   *   waits on it subtracts its own start (`AutoMovieMotionHumanMeeting.wait`).
   */
  instant(name: string): number | undefined;

  /**
   * The claims holding the entity's sites, or held by its effectors, at a film
   * second.
   *
   * @param seconds Film seconds.
   * @returns The claims, with film-second windows.
   */
  claims(seconds: number): readonly IAutoMovieMotionSlot.IClaim[];

  /**
   * Whether the entity provably stays as placed up to a film second: every read
   * gives the same values at every second through it.
   *
   * @param seconds Film seconds.
   * @returns Whether rest is proven through that second.
   */
  restsThrough(seconds: number): boolean;
}

/** Companion types of {@link IAutoMovieMotionEntityReader}. */
export namespace IAutoMovieMotionEntityReader {
  /** What a rate is asked of. */
  export type ITarget =
    | IRootTarget
    | ILinkTarget
    | ISiteTarget
    | ISegmentTarget;

  /** The root. */
  export interface IRootTarget {
    /** The variant. */
    type: "root";
  }

  /** A link. */
  export interface ILinkTarget {
    /** The variant. */
    type: "link";

    /** The link id. */
    link: string;
  }

  /** A site. */
  export interface ISiteTarget {
    /** The variant. */
    type: "site";

    /** The site id. */
    site: string;
  }

  /** A point along a link (`segment`). */
  export interface ISegmentTarget {
    /** The variant. */
    type: "segment";

    /** The link id. */
    link: string;

    /** The share from the joint to the child's joint. */
    share: number;

    /** The surface side; the axis when absent. */
    face?: "front" | "back" | "left" | "right";
  }
  /**
   * The entities of a performance as one law sees them: the acting entity,
   * which a frame target without `entity` names, and a reader for any entity by
   * id.
   */
  export interface IScope {
    /** The acting entity's id. */
    actor: string;

    /**
     * An entity's reader.
     *
     * @param entity The entity's id.
     * @returns Its reader.
     * @throws {Error} When the performance has no such entity.
     */
    reader(entity: string): IAutoMovieMotionEntityReader;
  }
}
