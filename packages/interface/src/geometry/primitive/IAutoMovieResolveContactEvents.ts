import type { IAutoMovieResolveContactEventsClearance } from "./IAutoMovieResolveContactEventsClearance";
import type { IAutoMovieResolveContactEventsNoEntry } from "./IAutoMovieResolveContactEventsNoEntry";
import type { IAutoMovieVector3 } from "./IAutoMovieVector3";

/**
 * Data and callback contracts shared by the ResolveContactEvents operations.
 *
 * @todo Waits for the engine to find the first contact between any two moving
 *   shapes to a required accuracy. Then that contact and its material replace
 *   this rule.
 */
export namespace IAutoMovieResolveContactEvents {
  /** The stops so far: each stopped weapon's contact, in the order they fell. */
  export type IStops = readonly IAutoMovieResolveContactEvents.IEvent[];

  /** Conservative world axis-aligned bounding box, metres. */
  export interface IBounds {
    /** World minimum corner, metres. */
    readonly min: IAutoMovieVector3;

    /** World maximum corner, metres. */
    readonly max: IAutoMovieVector3;
  }

  /**
   * One body composed at one second under one search's stops: its surface
   * readers at that second, so every weapon read at the same lockstep grid
   * second shares one composition (fcl and Box2D likewise pose each object
   * once per step before the pair queries).
   */
  export interface IBodyFrame {
    /**
     * The signed distance from a point to the body's surface, metres:
     * positive outside.
     *
     * @param point World metres.
     * @returns Metres.
     */
    distance(point: IAutoMovieVector3): number;

    /**
     * The signed distance from a segment, or the tapered capsule about it, to
     * the body's surface, metres, as `IBody.axis` measures it.
     *
     * @param a The segment's first end, world metres.
     * @param b Its other end, world metres.
     * @param taper The radii at `a` and at `b`, metres, for a tapered capsule
     *   weapon.
     * @returns Metres.
     */
    axis?(
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      taper?: readonly [number, number],
    ): number;
  }

  /** Actual initial pair state, with an ungated reader of its signed gap. */
  export interface IWeaponFrame {
    /** Sphere centre or capsule axis's first end, world metres. */
    position: IAutoMovieVector3;

    /**
     * Capsule axis's other end, world metres; absent exactly when the declared
     * weapon has no tail.
     */
    tail?: IAutoMovieVector3;
  }

  /** Actual initial pair state, with an ungated reader of its signed gap. */
  export interface IInitialContact {
    /** The sphere or capsule whose already-present contact is being classified. */
    weapon: IAutoMovieResolveContactEvents.IWeapon;

    /** Initial search second, in the weapon's clock. */
    start: number;

    /** Search end, clipped to the weapon's live end. */
    end: number;

    /** Current stops, unchanged during this first-impact search. */
    stops: IAutoMovieResolveContactEvents.IStops;

    /** Measured initial pair gap, metres; zero or negative. */
    gap: number;

    /** Actual pair gap at a second, before departure eligibility is applied. */
    at(t: number): number;
  }

  /** A physical certificate for the departure of one initially touching pair. */
  export type IDeparture =
    | IAutoMovieResolveContactEventsClearance
    | IAutoMovieResolveContactEventsNoEntry;

  /**
   * The seconds one search reads: `from + k * step` for k = 0, 1, 2, ..., the
   * last of them clipped to `to`. A search after a contact starts its grid at
   * that contact's second, so each search has its own.
   */
  export interface IGrid {
    /** The search's first second. */
    start: number;

    /** The span's end, where the last step is clipped. */
    end: number;

    /**
     * The step, seconds; positive.
     *
     * @exclusiveMinimum 0
     */
    step: number;
  }

  /**
   * A bound on a search's grid, metres a second, between two of its seconds
   * `from` and `to`: for any two grid seconds a < b in [from, to], no point of
   * the weapon's sphere or capsule, or of the body's surface, moves more than
   * the bound times b - a from a to b. Not negative, or undefined where none is
   * certified; Infinity certifies no advance. Only the grid's seconds are
   * bound, because the scan reads no other second where it advances.
   *
   * @param start A grid second.
   * @param end A later second.
   * @returns The bound, or undefined.
   */
  export type Speed = (start: number, end: number) => number | undefined;

  /** One moving weapon. */
  export interface IWeapon {
    /** Unique id. */
    id: string;

    /** The body carrying it, whose own distance it ignores. */
    owner: string;

    /** The sphere's radius, metres; a capsule's radius at `position`. */
    radius: number;

    /**
     * A tapered capsule's radius at `tail`, metres: the capsule then narrows
     * (or widens) linearly from `radius` at `position` to this, the round cone
     * of a limb whose girth changes from one joint to the next. Absent for a
     * sphere and for a capsule of one radius.
     */
    tailRadius?: number;

    /**
     * The weapon's speed bound on one search's grid (`Speed`), prepared once a
     * search under that search's stops. With it, and a body's own, the gap
     * between the two closes on the grid no faster than the two bounds
     * together, so a clear gap rules out a contact at the grid seconds within
     * that gap over that rate, and the scan reads none of them. The scan asks
     * it from a grid second it read over a window that doubles from one grid
     * step, at most to the weapon's live end (with the body's over the same
     * window), so it is read no farther than twice what it certifies. A bound
     * that a point exceeds lets a contact be missed, so only a certified one is
     * stated; absent, every grid step is read.
     *
     * @param grid The search's grid.
     * @param stops The stops of the search.
     * @returns The bound's reader.
     */
    speed?(
      grid: IAutoMovieResolveContactEvents.IGrid,
      stops: IAutoMovieResolveContactEvents.IStops,
    ): IAutoMovieResolveContactEvents.Speed;

    /**
     * When the weapon starts to be live, seconds; it meets nothing before,
     * whatever its path says. The span's start when absent.
     */
    start?: number;

    /**
     * When it stops being live, seconds, not before `from`; it meets nothing
     * after, whatever its path says. The span's end when absent.
     */
    end?: number;

    /**
     * The rigid part this weapon is one capsule of, such as the three capsules
     * of one striking arm: when any weapon of a group stops, the part stops as
     * a whole, so the group's other weapons meet nothing after that second and
     * produce no event of their own. Absent, the weapon stops alone.
     */
    group?: string;

    /**
     * The sphere's centre on its free path at a second, world metres.
     *
     * @param t Seconds.
     * @param stops The stops so far.
     * @returns The centre.
     */
    position(
      t: number,
      stops: IAutoMovieResolveContactEvents.IStops,
    ): IAutoMovieVector3;

    /**
     * The other end of a capsule weapon's axis on its free path at a second,
     * world metres; absent for a sphere. The weapon is then every point of the
     * segment from `position` to `tail` swept by `radius`.
     *
     * @param t Seconds.
     * @param stops The stops so far.
     * @returns The axis's other end.
     */
    tail?(
      t: number,
      stops: IAutoMovieResolveContactEvents.IStops,
    ): IAutoMovieVector3;

    /**
     * Conservative world axis-aligned bounding box enclosing the weapon volume
     * (including its radius and tail radius) over `[from, to]` under `stops` and
     * any further stops added at or after `from`. Returning `undefined` or
     * omitting this method treats the weapon as unbounded.
     *
     * @param from Window start, seconds.
     * @param to Window end, seconds (`from <= to`).
     * @param stops The stops so far.
     * @returns Conservative world bounds, or undefined when unbounded.
     */
    bounds?(
      from: number,
      to: number,
      stops: IAutoMovieResolveContactEvents.IStops,
    ): IAutoMovieResolveContactEvents.IBounds | undefined;

    /**
     * Produce the actual endpoints together for this exact second and current
     * stops. When present, replaces position and tail calls for a geometry
     * query; tail presence must agree with the weapon's declared kind. The
     * resolver retains no sample across queries or changes to stops.
     */
    sample?(t: number, stops: IStops): IWeaponFrame;
  }

  /** One body the weapons may meet. */
  export interface IBody {
    /** Its id, matching the `owner` of the weapons it carries. */
    id: string;

    /**
     * The body as the stops of one search leave it, prepared where the stops
     * change and read in the body's place until they change again; absent, the
     * body itself.
     *
     * @param stops The stops of the search.
     * @returns The body's readers under those stops.
     */
    stopped?(
      stops: IAutoMovieResolveContactEvents.IStops,
    ): Omit<IAutoMovieResolveContactEvents.IBody, "id" | "stopped">;

    /**
     * The body composed once at a lockstep grid second under the stops, read
     * by every weapon scanned at that second in place of `distance` and
     * `axis` there; a frame without `axis` leaves capsule reads to `axis`.
     * The resolver keeps a frame for that one grid second only and asks again
     * at the next. Absent, every read calls `distance` or `axis`.
     *
     * @param t The grid second.
     * @param stops The stops of the search.
     * @returns The body's surface readers at that second.
     */
    at?(
      t: number,
      stops: IAutoMovieResolveContactEvents.IStops,
    ): IAutoMovieResolveContactEvents.IBodyFrame;

    /**
     * Conservative world axis-aligned bounding box enclosing the body's surface
     * over `[from, to]` under `stops` and any further stops added at or after
     * `from`. Returning `undefined` or omitting this method treats the body as
     * unbounded. When supplied, the body's motion depends only on stops within
     * its connected contact island.
     *
     * @param from Window start, seconds.
     * @param to Window end, seconds (`from <= to`).
     * @param stops The stops so far.
     * @returns Conservative world bounds, or undefined when unbounded.
     */
    bounds?(
      from: number,
      to: number,
      stops: IAutoMovieResolveContactEvents.IStops,
    ): IAutoMovieResolveContactEvents.IBounds | undefined;

    /**
     * The body's speed bound on one search's grid (`Speed`), prepared once a
     * search under that search's stops and read with a weapon's own
     * (`IWeapon.speed`), over the same doubling window from a grid second the
     * scan read and before the weapon's, so a body that holds still only for a
     * while is still bound there and one that cannot be bound costs the weapon
     * no read; absent, every grid step is read against this body.
     *
     * @param grid The search's grid.
     * @param stops The stops of the search.
     * @returns The bound's reader.
     */
    speed?(
      grid: IAutoMovieResolveContactEvents.IGrid,
      stops: IAutoMovieResolveContactEvents.IStops,
    ): IAutoMovieResolveContactEvents.Speed;

    /**
     * Certify departure of an already-present pair only when its physical model
     * establishes that phase. A clearance must have no new entry before it;
     * no-entry covers only this search span. Undefined or absent keeps the
     * original initial overlap/touch report. Opaque distance samples alone do
     * not justify a certificate. The resolver validates clearance against
     * at(seconds), and every other body keeps its original eligibility.
     */
    departure?(
      contact: IAutoMovieResolveContactEvents.IInitialContact,
    ): IAutoMovieResolveContactEvents.IDeparture | undefined;

    /**
     * The signed distance from a point to the body's surface at a second,
     * metres: positive outside.
     *
     * @param point World metres.
     * @param t Seconds.
     * @param stops The stops so far.
     * @returns Metres.
     */
    distance(
      point: IAutoMovieVector3,
      t: number,
      stops: IAutoMovieResolveContactEvents.IStops,
    ): number;

    /**
     * The signed distance from a segment to the body's surface at a second,
     * metres: the least signed distance over the segment's points, positive
     * when the whole segment is outside. Required to meet capsule weapons.
     * Given a taper, the segment is widened by a radius running linearly from
     * its first end's to its other end's, and the distance is that tapered
     * capsule's: the least over its points of the distance less the radius
     * there.
     *
     * @param a The segment's first end, world metres.
     * @param b Its other end, world metres.
     * @param t Seconds.
     * @param stops The stops so far.
     * @param taper The radii at `a` and at `b`, metres, for a tapered capsule
     *   weapon.
     * @returns Metres.
     */
    axis?(
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      t: number,
      stops: IAutoMovieResolveContactEvents.IStops,
      taper?: readonly [number, number],
    ): number;

    /**
     * The body's own weapon carried by the part a striking weapon met, when
     * that weapon is still on its free path at the second: the contact is
     * mutual, so it stops with the striker. Absent, or undefined, when the part
     * met carries none.
     *
     * @param a The striking weapon's centre, or its axis's first end, world
     *   metres.
     * @param b The axis's other end; the centre again for a sphere.
     * @param t The contact second.
     * @param stops The stops before this contact.
     * @param by The id of the body carrying the striking weapon.
     * @returns The id of one of this body's weapons, or undefined.
     */
    carried?(
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      t: number,
      stops: IAutoMovieResolveContactEvents.IStops,
      by: string,
    ): string | undefined;
  }

  /** The input. */
  export interface IInput {
    /** The weapons. */
    weapons: readonly IAutoMovieResolveContactEvents.IWeapon[];

    /** The bodies. */
    bodies: readonly IAutoMovieResolveContactEvents.IBody[];

    /** Span start, seconds. */
    start: number;

    /** Span end, seconds. */
    end: number;

    /**
     * Scan step, seconds; positive.
     *
     * @exclusiveMinimum 0
     */
    step: number;
  }

  /** One stop. */
  export interface IEvent {
    /** The weapon that stopped. */
    weapon: string;

    /** The body it met. */
    against: string;

    /** The contact second. */
    time: number;
  }
}
