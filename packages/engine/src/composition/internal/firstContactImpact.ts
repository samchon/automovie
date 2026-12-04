import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { prepareSampleContactWeapon } from "./prepareSampleContactWeapon";

/*
 * The scan behind prepareFirstContactImpact, for a reader of several
 * weapons a grid step at a time.
 */
export namespace firstContactImpact {
  /*
   * What every search of a weapon is fixed to: the grid's step.
   */
  export type IScanInput = Pick<IAutoMovieResolveContactEvents.IInput, "step">;

  /*
   * The bodies as the stops of one search leave them, each in its place: the
   * body itself where it states no change.
   */
  export function stopBodies(
    bodies: readonly IAutoMovieResolveContactEvents.IBody[],
    stops: IAutoMovieResolveContactEvents.IStops,
  ): readonly IAutoMovieResolveContactEvents.IBody[] {
    return bodies.map((body): IAutoMovieResolveContactEvents.IBody => {
      const stopped = body.stopped?.(stops);
      if (stopped === undefined) return body;
      return {
        id: body.id,
        distance: stopped.distance.bind(stopped),
        axis: "axis" in stopped
          ? stopped.axis?.bind(stopped)
          : body.axis?.bind(body),
        speed: "speed" in stopped
          ? stopped.speed?.bind(stopped)
          : body.speed?.bind(body),
        departure: "departure" in stopped
          ? stopped.departure?.bind(stopped)
          : body.departure?.bind(body),
        carried: "carried" in stopped
          ? stopped.carried?.bind(stopped)
          : body.carried?.bind(body),
      };
    });
  }

  /*
   * The scan of one search from the bodies and the stops so far, unchanged
   * during the scan, and the search's start and end.
   */
  export type IScanReader = (
    bodies: readonly IAutoMovieResolveContactEvents.IBody[],
    stops: IAutoMovieResolveContactEvents.IStops,
    start: number,
    end: number,
  ) => IScan;

  /*
   * One weapon's scan of one search: its initial contact, then one grid step a
   * call. The grid is the search's, `start + k * step` clipped to the span's
   * end, so the scans of one search read the same times at the same step. The
   * state of a scan is a value each call takes and gives.
   */
  export interface IScan {
    /*
     * The state before any step, with the weapon's initial contact at the
     * search's start when the scan begins there.
     */
    start(): IScanStep;

    /*
     * Read the next grid step: the contact whose crossing lies in the bracket
     * it closes, or none when the step is clear. A contact found by a peer
     * can shorten the bracket to its own impact time.
     */
    advance(state: IScanState, limit?: number): IScanStep;
  }

  /*
   * What one call found and the state after it.
   */
  export interface IScanStep {
    /*
     * The state after the call.
     */
    state: IScanState;

    /*
     * The contact it found, if any.
     */
    hit: IScanHit | undefined;
  }

  /*
   * A contact: the place of the body met among the input's bodies, and when.
   */
  export interface IScanHit {
    against: number;
    time: number;
  }

  /*
   * How far a scan has read.
   */
  export interface IScanState {
    /*
     * The grid step the next `advance` reads, 1 or more; Infinity once the scan
     * has ended (a contact found, the live window passed, or no window at
     * all).
     */
    next: number;

    /*
     * The time of the step before the next one: the latest time the scan has
     * found clear or left unread.
     */
    previous: number;

    /*
     * The gap read at `previous`: clear, since the scan went on.
     */
    cleared: number | undefined;

    /*
     * The clear time the last clear read certified ahead of it, 0 where a
     * party it measured has no bound.
     */
    continuing: number;

    /*
     * The time each body's initial contact has ended by, by the body's place:
     * null where it meets nothing more.
     */
    departures: readonly (number | null | undefined)[];

    /*
     * Each body's own advancement, by the body's place: the time before which
     * the two bounds together leave its gap clear at every grid time, from the
     * grid time it was last read. A body whose bound has not run out is not read
     * on a grid step, so where one body cannot be bound the others still are read
     * only as their gaps could close.
     */
    ahead: readonly (number | undefined)[];
  }

  /*
   * Prepare one weapon's scans.
   * Parameter weapon: The weapon.
   * Parameter input: The grid's step.
   * Returns: The reader of one search's scan, of the bodies the search's stops
   * leave.
   * When the step is not positive or the grid's step count from the
   * start to the end exceeds the safe-integer range.
   */
  export function prepareScan(
    weapon: IAutoMovieResolveContactEvents.IWeapon,
    input: IScanInput,
  ): IScanReader {
    const live: number = weapon.start ?? -Infinity;
    const gone: number = weapon.end ?? Infinity;
    const sample: prepareSampleContactWeapon.IContactWeaponReader = prepareSampleContactWeapon(
      weapon,
    );
    return (
      bodies: readonly IAutoMovieResolveContactEvents.IBody[],
      stops: IAutoMovieResolveContactEvents.IStops,
      start: number,
      end: number,
    ): IScan => {
      // The grid's steps are counted by a whole-number index `next`: a count past
      // 2^53, where `next + 1` stops moving, gives a scan that never reaches the
      // span's end.
      if (
        input.step <= 0 ||
        Math.ceil((end - start) / input.step) > Number.MAX_SAFE_INTEGER
      )
        throw new RangeError(
          `A contact scan needs a positive step with a safe-integer count, got ${start} to ${end} by ${input.step}`,
        );
      const until: number = Math.min(end, gone);
      const first: number = live > start
        ? Math.max(1, Math.floor((live - start) / input.step))
        : 1;
      const opening: IScanState = {
        next: until < start || live > until ? Infinity : first,
        previous: first === 1 ? start : start + (first - 1) * input.step,
        cleared: undefined,
        continuing: 0,
        departures: [],
        ahead: [],
      };
      if (opening.next === Infinity)
        return {
          start: () => ({ state: opening, hit: undefined }),
          advance: (state) => ({ state, hit: undefined }),
        };
      const others: readonly IOther[] = bodies.flatMap(
        (body, place): IOther[] =>
          body.id === weapon.owner
            ? []
            : [
                {
                  body,
                  place,
                  distance: prepareDistance(weapon, body),
                },
              ],
      );

      // The bounds each side closes at on this search's grid: every body's that
      // states one, then the weapon's, where both sides of a pair do.
      const grid: IAutoMovieResolveContactEvents.IGrid = {
        start: start,
        end: until,
        step: input.step,
      };
      const bounds: readonly (
        | IAutoMovieResolveContactEvents.Speed
        | undefined
      )[] = others.map(
        ({ body }: IOther): IAutoMovieResolveContactEvents.Speed | undefined =>
          until <= start || weapon.speed === undefined
            ? undefined
            : body.speed?.(grid, stops),
      );
      const moving: IAutoMovieResolveContactEvents.Speed | undefined =
        bounds.some(
          (bound: IAutoMovieResolveContactEvents.Speed | undefined): boolean =>
            bound !== undefined,
        )
          ? weapon.speed!(grid, stops)
          : undefined;

      /*
       * How long after a clear gap read at grid step `k` no contact can be met
       * at a grid time: the gap over the rate it can close at (the weapon's and
       * the body's bounds together), 0 where a bound is not stated or the weapon
       * is not live.
       */
      function clear(at: number, t: number, d: number, k: number, limit: number): number {
        const reader: IAutoMovieResolveContactEvents.Speed | undefined =
          bounds[at];
        if (reader === undefined || moving === undefined || d <= 0) return 0;

        // Both bounds are asked over a window from this grid time `k` to a
        // later grid time, a number of steps that doubles from one: a bound
        // over the window certifies the grid times within the gap over the two
        // bounds together where that time lies inside the window, and every
        // time to the live end where the window reaches it. So neither side is
        // read farther than twice the stretch certified, nor past the end. A
        // window either side cannot bound keeps what the window before it
        // certified: the whole of it, since the time that window gave was no
        // shorter. The body is asked first: a body that cannot be bound costs
        // the weapon no read. The window ends on the grid's own time (the
        // scan's own expression of it), so a side bounding the grid times it
        // holds reads exactly those.
        let kept: number = 0;
        for (let m: number = 1; ; m *= 2) {
          const to: number = Math.min(limit, start + (k + m) * input.step);
          const h: number = to - t;
          const other: number | undefined = certified(
            reader(t, to),
            `body ${others[at]!.body.id}`,
          );
          if (other === undefined) return kept;
          const own: number | undefined = certified(
            moving(t, to),
            `weapon ${weapon.id}`,
          );
          if (own === undefined) return kept;
          const spare: number = own + other > 0 ? d / (own + other) : Infinity;
          if (spare < h || to >= limit) return spare;
          kept = h;
        }
      }

      /*
       * The least gap at a time and the bodies' eligibility after it. `initial`
       * asks the departures, and `certify` is the grid step the bounds are asked
       * from.
       */
      function gap(
        state: IEligible,
        t: number,
        initial: boolean = false,
        certify?: number,
        limit: number = until,
      ): IScanGapResult {
        if (t < live || t > gone)
          return { ...state, distance: Infinity, against: -1, safe: 0 };
        let free: number = Infinity;
        const departures: (number | null | undefined)[] = [...state.departures];
        const ahead: (number | undefined)[] = [...state.ahead];
        const frame: IAutoMovieResolveContactEvents.IWeaponFrame = sample(
          t,
          stops,
        );
        let least: number = Infinity;
        let against: number = -1;
        others.forEach(({ body, place, distance }: IOther, at: number): void => {
          const release: number | null | undefined = departures[at];
          if (release === null) return;
          if (release !== undefined && t < release) {
            free = Math.min(free, release - t);
            return;
          }
          const advanced: number | undefined =
            certify === undefined ? undefined : ahead[at];
          if (advanced !== undefined && t < advanced) {
            free = Math.min(free, advanced - t);
            return;
          }
          const d: number = distance(t, frame, stops);

          // On the grid the gap closes no faster than the two bounds together.
          const spared: number =
            certify !== undefined && t < limit ? clear(at, t, d, certify, limit) : 0;
          free = Math.min(free, spared);
          if (spared > 0) ahead[at] = t + spared;
          if (initial && d <= 0 && body.departure !== undefined) {
            const proof: IAutoMovieResolveContactEvents.IDeparture | undefined =
              body.departure({
                weapon,
                start: start,
                end: until,
                stops,
                gap: d,
                at: (time: number): number =>
                  distance(time, sample(time, stops), stops),
              });
            if (proof !== undefined) {
              if (proof.kind === "no-entry") {
                departures[at] = null;
                return;
              }
              if (proof.time <= start || proof.time > until)
                throw new RangeError(
                  "Contact departure clearance is outside its search",
                );
              const clearance: number = distance(
                proof.time,
                sample(proof.time, stops),
                stops,
              );
              if (clearance <= 0)
                throw new RangeError(
                  "Contact departure has no positive clearance",
                );
              departures[at] = proof.time;
              return;
            }
          }
          if (d < least) {
            least = d;
            against = place;
          }
        });
        return { distance: least, against, safe: free, departures, ahead };
      }

      /*
       * The contact a read found at or inside the surface, bracketed with the
       * last clear time before it.
       */
      function hitAt(
        state: IScanState,
        t: number,
        reached: IScanGapResult,
      ): IScanStep {
        // The crossing lies between the last clear sample and this one. The
        // contact is reported on the touching side: the latest time measured
        // at or inside the surface, which is the bracket's touching end.
        let inside: number = t;
        let within: number = reached.distance;
        let against: number = reached.against;
        function measure(time: number): number {
          const read: IScanGapResult = gap(reached, time);
          if (read.distance <= 0) {
            inside = time;
            within = read.distance;
            against = read.against;
          }
          return read.distance;
        }

        // A weapon not yet live measures no gap. Halve toward the contact
        // until the clear end has one, as a bisection reads it: clear. The
        // clear end is the step before, whose gap the scan has read when
        // it read that step.
        let lo: number = state.previous;
        let clear: number = state.cleared ?? measure(lo);
        while (clear === Infinity && inside - lo > RESOLUTION) {
          const mid: number = (lo + inside) / 2;

          // Past 2^23 s adjacent doubles lie farther apart than the
          // resolution; a midpoint rounding onto an end would repeat the
          // same bracket forever, so the bracket ends there unmeasured.
          if (mid <= lo || mid >= inside) break;
          const d: number = measure(mid);
          if (d > 0) {
            lo = mid;
            clear = d;
          }
        }
        if (clear !== Infinity && inside - lo > RESOLUTION) {
          const ends: readonly [number, number, number, number] = [
            lo,
            clear,
            inside,
            within,
          ];
          AutoMovieEngineMath.bracketedRoot(
            (time: number): number =>
              time === ends[0]
                ? ends[1]
                : time === ends[2]
                  ? ends[3]
                  : measure(time),
            ends[0],
            ends[2],
            RESOLUTION,
          );
        }
        return {
          state: { ...state, next: Infinity },
          hit: { against, time: inside },
        };
      }
      return {
        start: (): IScanStep => {
          if (first !== 1) return { state: opening, hit: undefined };
          const read: IScanGapResult = gap(opening, start, true);
          const state: IScanState = {
            ...opening,
            next: start >= until ? Infinity : opening.next,
            departures: read.departures,
            ahead: read.ahead,
          };
          return read.distance <= 0
            ? {
                state: { ...state, next: Infinity },
                hit: { against: read.against, time: start },
              }
            : { state: { ...state, cleared: read.distance }, hit: undefined };
        },
        advance: (given: IScanState, limit: number = until): IScanStep => {
          if (given.next === Infinity) return { state: given, hit: undefined };
          const stop: number = Math.min(until, limit);
          if (stop <= given.previous)
            return { state: { ...given, next: Infinity }, hit: undefined };
          let state: IScanState = given;
          const next: number = given.next;
          const t: number = Math.min(stop, start + next * input.step);

          // Conservative advancement between grid times (Mirtich 1996; FCL
          // ae86ecd `conservative_advancement_func_matrix-inl.h`): where every
          // body the last clear read measured was bounded, nothing is met
          // before that read plus `continuing`, so the scan reads there next,
          // and again, until the gap closes or the grid time is reached. A
          // contact shorter than a step between two bounded parties is then
          // found, not missed; all reads stay inside this step's bracket, so
          // the resolver's lockstep holds. A party without a bound keeps the
          // grid alone.
          for (
            let reads: number = 0;
            state.cleared !== undefined &&
            state.continuing > 0 &&
            reads < CONTINUOUS;
            ++reads
          ) {
            const tt: number = state.previous + state.continuing;
            if (!(tt < t)) break;
            const between: IScanGapResult = gap(state, tt, false, next - 1, stop);
            const eligible: IScanState = {
              ...state,
              departures: between.departures,
              ahead: between.ahead,
            };
            if (between.distance <= 0) return hitAt(eligible, tt, between);
            state = {
              ...eligible,
              previous: tt,
              cleared: between.distance,
              continuing: between.safe,
            };
          }
          const reached: IScanGapResult = gap(state, t, false, next, stop);
          const eligible: IScanState = {
            ...state,
            continuing: 0,
            departures: reached.departures,
            ahead: reached.ahead,
          };
          if (reached.distance <= 0) return hitAt(eligible, t, reached);
          const safe: number = reached.safe;
          const read: IScanState = {
            ...eligible,
            next: t >= stop ? Infinity : next + 1,
            previous: t,
            cleared: reached.distance,
            continuing: safe,
          };

          // Conservative advancement (Mirtich 1996): nothing is met before
          // `t + safe`, so the grid steps short of it are clear unread. The
          // scan resumes at the first step not certified, with the step before
          // it as the bracket's clear end, which is the bracket every step
          // read would have left; a window certified to its end is finished.
          if (read.next === Infinity || !(safe > 0))
            return { state: read, hit: undefined };
          if (t + safe > stop)
            return { state: { ...read, next: Infinity }, hit: undefined };
          let clear: number = Math.floor((t + safe - start) / input.step);
          while (clear >= read.next && start + clear * input.step >= t + safe)
            --clear;
          return {
            state:
              clear >= read.next
                ? {
                    ...read,
                    previous: start + clear * input.step,
                    cleared: undefined,
                    continuing: 0,
                    next: clear + 1,
                  }
                : read,
            hit: undefined,
          };
        },
      };
    };
  }

  /*
   * Prepare one weapon's first new contact on the resolver's scan grid, horizon and
   * live window: the first grid step whose signed gap is not positive brackets
   * the crossing with the clear sample before it, and the crossing is found in
   * that bracket by `bracketedRoot` to `RESOLUTION` seconds. The time reported
   * is the bracket's touching end, the latest time measured at or inside the
   * surface, so it is never a clear one. While the clear end measures no gap (a
   * weapon not yet live there) the bracket is halved instead, down to the
   * resolution or to two adjacent doubles, whichever is wider. A gap that jumps
   * across zero is still bracketed, but the false-position search's order of
   * convergence is stated for a smooth gap only; its limit of evaluations then
   * decides how narrow the bracket gets.
   *
   * An initial contact is reported unless its body supplies a departure
   * certificate. A certificate either rules out another entry in this search or
   * supplies an actually clear instant with no new entry before it. Only that
   * initial pair is then inactive before that witness; other bodies keep their
   * original times. The caller's physical model owns that proof because an opaque
   * signed-distance function alone cannot determine departure.
   *
   * Where the weapon and a body both state a speed bound, a gap read on the grid
   * clears that body for the grid seconds within the gap over the two bounds
   * together (conservative advancement, Mirtich 1996), so the scan reads it again
   * only as the gap could close; where every body is cleared, the scan skips the
   * cleared grid seconds altogether, and where the gap could close within a step
   * the scan reads again at that clear time, between grid seconds, so a contact
   * shorter than a step between bounded parties is found. A body without a bound
   * is read at every grid step, with the stated blind spot of a contact shorter
   * than one.
   *
   * The search is one scan (`firstContactImpact.prepareScan`) read to its end
   * or to the horizon; the resolver reads several weapons' scans a grid step at a
   * time instead.
   */
  export function prepareFirstContactImpact(
    weapon: IAutoMovieResolveContactEvents.IWeapon,
    input: Pick<IAutoMovieResolveContactEvents.IInput, "step" | "bodies">,
  ): (
    stops: IAutoMovieResolveContactEvents.IStops,
    start: number,
    end: number,
    horizon: number,
  ) => firstContactImpact.IScanHit | undefined {
    const scan: firstContactImpact.IScanReader = firstContactImpact.prepareScan(
      weapon,
      input,
    );
    return (
      stops: IAutoMovieResolveContactEvents.IStops,
      start: number,
      end: number,
      horizon: number,
    ): firstContactImpact.IScanHit | undefined => {
      const until: number = Math.min(end, horizon);
      if (until < start) return undefined;
      const search: firstContactImpact.IScan = scan(
        firstContactImpact.stopBodies(input.bodies, stops),
        stops,
        start,
        until,
      );
      let step: firstContactImpact.IScanStep = search.start();
      while (step.hit === undefined && step.state.next !== Infinity)
        step = search.advance(step.state);
      return step.hit;
    };
  }

  /*
   * A body the weapon does not belong to, its place among the input's bodies and
   * the weapon's measure of it.
   */
  interface IOther {
    body: IAutoMovieResolveContactEvents.IBody;
    place: number;
    distance: IDistance;
  }

  /*
   * The actual pair measurement, before any departure eligibility gate.
   */
  type IDistance = (
    t: number,
    frame: IAutoMovieResolveContactEvents.IWeaponFrame,
    stops: IAutoMovieResolveContactEvents.IStops,
  ) => number;

  /*
   * Prepare the measure of one pair.
   */
  function prepareDistance(
    weapon: IAutoMovieResolveContactEvents.IWeapon,
    body: IAutoMovieResolveContactEvents.IBody,
  ): IDistance {
    const taper: readonly [number, number] | undefined =
      weapon.tailRadius === undefined
        ? undefined
        : [weapon.radius, weapon.tailRadius];
    return (
      t: number,
      frame: IAutoMovieResolveContactEvents.IWeaponFrame,
      stops: IAutoMovieResolveContactEvents.IStops,
    ): number => {
      if (frame.tail !== undefined && body.axis === undefined)
        throw new Error(
          `Body ${body.id} measures no segment for capsule weapon ${weapon.id}`,
        );
      return frame.tail === undefined
        ? body.distance(frame.position, t, stops) - weapon.radius
        : taper === undefined
          ? body.axis!(frame.position, frame.tail, t, stops) - weapon.radius
          : body.axis!(frame.position, frame.tail, t, stops, taper);
    };
  }

  /*
   * A stated speed bound, admitted. A negative bound would certify a negative
   * clearance time; an unbounded one certifies none, as IEEE division by it
   * gives.
   */
  function certified(
    value: number | undefined,
    owner: string,
  ): number | undefined {
    if (value !== undefined && value < 0)
      throw new RangeError(`Contact ${owner} states a negative speed bound`);
    return value;
  }

  /*
   * Which bodies a gap reads.
   */
  type IEligible = Pick<IScanState, "departures" | "ahead">;

  /*
   * The least gap at a time, the place of the body it is to, how long after it
   * no body can be met, and the bodies' eligibility after it.
   */
  interface IScanGapResult extends IEligible {
    distance: number;
    against: number;
    safe: number;
  }
}

/*
 * The bracket width at which a contact's second is taken, seconds: a thousandth
 * of the microsecond the contact specifications and a hit's id resolve (`1e-6`
 * s), so the second read at that precision does not depend on where in the
 * bracket the search stopped.
 */
const RESOLUTION: number = 1e-9;

/*
 * The most conservative-advancement reads one grid step takes before it
 * leaves the rest of the step to the grid read: a pass that grazes without
 * touching shrinks each advance, so the reads stop at a fixed count.
 */
const CONTINUOUS: number = 64;
