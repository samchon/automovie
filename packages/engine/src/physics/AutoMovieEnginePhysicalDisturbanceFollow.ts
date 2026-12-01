import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalDisturbanceForm } from "./AutoMovieEnginePhysicalDisturbanceForm";
import {
  AutoMovieEnginePhysicalIcpPlannerTools,
} from "./AutoMovieEnginePhysicalIcpPlannerTools";
import {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "./AutoMovieEnginePhysicalPlanarPolygon";
import {
  AutoMovieEnginePhysicalSupportSpanContacts,
} from "./AutoMovieEnginePhysicalSupportSpanContacts";

/**
 * A disturbance response followed piece by piece
 * (`preparePhysicalDisturbanceSpan`): the ICP controller's error and
 * centre-of-pressure constraint over a plan, the swing feet's cubics and the
 * prepared span's sampling.
 */
export namespace AutoMovieEnginePhysicalDisturbanceFollow {
  /**
   * The response over an interval tracking a reference on a support, piece by
   * piece: at each form's start the error is split again; while the
   * unconstrained pivot lies outside the support the pivot is held there.
   * Pushes its pieces and returns the state at the interval's end.
   */
  export function follow(
    pieces: AutoMovieEnginePhysicalDisturbanceForm.IPiece[],
    input: IFollowInput,
  ): AutoMovieEnginePhysicalDisturbanceForm.IState {
    const { omega } = input;
    let t: number = input.start;
    let state: AutoMovieEnginePhysicalDisturbanceForm.IState = {
      xi: input.xi,
      c: input.c,
    };
    function push(piece: AutoMovieEnginePhysicalDisturbanceForm.IPiece): void {
      pieces.push(piece);
      if (piece.end !== Infinity)
        state = {
          xi: AutoMovieEnginePhysicalDisturbanceForm.capture(piece, piece.end, omega).position,
          c: AutoMovieEnginePhysicalDisturbanceForm.center(piece, piece.end, omega),
        };
    }
    for (let guard: number = 0; guard < 65536 && t < input.end; ++guard) {
      const form: AutoMovieEnginePhysicalDisturbanceForm.IForm = AutoMovieEnginePhysicalDisturbanceForm.formAt(
        input.reference,
        t,
      );
      const next: number | undefined = input.reference.find(
        (candidate: AutoMovieEnginePhysicalDisturbanceForm.IForm): boolean =>
          candidate.start > t,
      )?.start;
      const until: number = Math.min(
        input.end,
        next ?? Number.POSITIVE_INFINITY,
      );
      const desired: AutoMovieEnginePhysicalIcpPlannerTools.IState = AutoMovieEnginePhysicalDisturbanceForm.value(form, t, omega);
      const split: IFollowSplitItem[] = AutoMovieEnginePhysicalDisturbanceForm.decompose(
        desired.velocity,
        AutoMovieEnginePhysicalDisturbanceForm.add(state.xi, desired.position, -1),
        omega,
      );
      const unconstrained: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = split.reduce(
        (sum: AutoMovieEnginePhysicalIcpPlannerTools.IFloor, term): AutoMovieEnginePhysicalIcpPlannerTools.IFloor =>
          AutoMovieEnginePhysicalDisturbanceForm.add(sum, term.b, 1 + term.gain),
        AutoMovieEnginePhysicalDisturbanceForm.add(desired.position, desired.velocity, -1 / omega),
      );
      if (
        input.support.length < 3 ||
        AutoMovieEnginePhysicalPlanarPolygon.inside(input.support, AutoMovieEnginePhysicalDisturbanceForm.toLocal(unconstrained))
      ) {
        push({
          start: t,
          end: until,
          phase: input.phase,
          saturated: false,
          form: AutoMovieEnginePhysicalDisturbanceForm.shift(form, t, omega),
          errors: split.map((term) => ({ b: term.b, rate: term.rate })),
          c0: state.c,
        });
        t = until;
        continue;
      }

      // The pivot held on the support: xi = cmp + (xi0 - cmp) e^(omega u).
      const held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.toWorld(
        AutoMovieEnginePhysicalPlanarPolygon.project(input.support, AutoMovieEnginePhysicalDisturbanceForm.toLocal(unconstrained)),
      );
      const d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.add(state.xi, held, -1);
      const exit: number =
        form.kind === "exp"
          ? reentry(
              {
                ...form,
                start: t,
                r: AutoMovieEnginePhysicalDisturbanceForm.scaled(form.r, Math.exp(omega * (t - form.start))),
              },
              held,
              d,
              split,
              input.support,
              omega,
            )
          : crossing(form, held, d, split, input.support, t, until, omega);
      // The program's active constraint is taken again each control period,
      // as the controller solves it once per update (Zulu's period), the projection held over the period.
      const period: number = Math.min(until, t + AutoMovieEnginePhysicalDisturbanceForm.ZULU.controlDt);
      const stop: number = exit > t && exit < period ? exit : period;
      push({
        start: t,
        end: stop,
        phase: input.phase,
        saturated: true,
        form: { kind: "exp", start: t, q: held, r: d },
        errors: [],
        c0: state.c,
      });
      t = stop;
    }
    return state;
  }

  /**
   * When the unconstrained pivot comes back inside the support while the pivot
   * is held over a cubic reference: its path, the cubic's pivot xi_d - xi_d' /
   * omega plus the gain on xi - xi_d with xi = cmp + d e^(omega u), mixes a
   * polynomial and an exponential, so its first entry is bracketed on a grid of
   * the interval and refined by bisection, once as the response is prepared.
   * The interval's end, when it stays outside.
   */
  export function crossing(
    form: AutoMovieEnginePhysicalDisturbanceForm.IForm,
    held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    split: readonly ICrossingSplitItem[],
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    start: number,
    until: number,
    omega: number,
  ): number {
    if (until === Infinity) return until;
    const gain: number = 1 + (split[0]?.gain ?? 0);
    function inside(time: number): boolean {
      const desired: AutoMovieEnginePhysicalIcpPlannerTools.IState = AutoMovieEnginePhysicalDisturbanceForm.value(form, time, omega);
      const xi: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.add(held, d, Math.exp(omega * (time - start)));
      const pivot: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.add(
        AutoMovieEnginePhysicalDisturbanceForm.add(desired.position, desired.velocity, -1 / omega),
        AutoMovieEnginePhysicalDisturbanceForm.add(xi, desired.position, -1),
        gain,
      );
      return AutoMovieEnginePhysicalPlanarPolygon.inside(support, AutoMovieEnginePhysicalDisturbanceForm.toLocal(pivot));
    }
    const grid: number = 64;
    let before: number = start;
    for (let i: number = 1; i <= grid; ++i) {
      const time: number = start + ((until - start) * i) / grid;
      if (inside(time)) {
        let low: number = before;
        let high: number = time;
        for (let j: number = 0; j < 48; ++j) {
          const middle: number = (low + high) / 2;
          if (inside(middle)) high = middle;
          else low = middle;
        }
        return high;
      }
      before = time;
    }
    return until;
  }

  /**
   * When the unconstrained pivot comes back inside the support while the pivot
   * is held, over a reference form with a constant pivot q from the same start:
   * with xi = cmp + d s and xi_d = q + r s, s = e^(omega u), the pivot q + K
   * (cmp
   *
   * - Q + (d - r) s) moves along a line in s, inside a convex polygon over an
   *   interval of s found edge by edge. Never, when it stays outside.
   */
  export function reentry(
    form: AutoMovieEnginePhysicalDisturbanceForm.IFormExp,
    held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    split: readonly IReentrySplitItem[],
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    omega: number,
  ): number {
    // The gain operator of the split: K v = sum (1 + k_i) (v . u_i) u_i over
    // its unit directions, or (1 + k) v for a single gain.
    const units: IReentryUnit[] = split
      .filter((term) => Math.hypot(term.b.x, term.b.z) > 0)
      .map((term) => ({
        u: AutoMovieEnginePhysicalDisturbanceForm.scaled(term.b, 1 / Math.hypot(term.b.x, term.b.z)),
        k: 1 + term.gain,
      }));
    function gain(v: AutoMovieEnginePhysicalIcpPlannerTools.IFloor): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
      return split.length === 1 || units.length < 2
        ? AutoMovieEnginePhysicalDisturbanceForm.scaled(v, 1 + (split[0]?.gain ?? 0))
        : units.reduce(
            (sum: AutoMovieEnginePhysicalIcpPlannerTools.IFloor, unit): AutoMovieEnginePhysicalIcpPlannerTools.IFloor =>
              AutoMovieEnginePhysicalDisturbanceForm.add(sum, unit.u, unit.k * (v.x * unit.u.x + v.z * unit.u.z)),
            { x: 0, z: 0 },
          );
    }
    const base: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.add(form.q, gain(AutoMovieEnginePhysicalDisturbanceForm.add(held, form.q, -1)));
    const slope: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = gain(AutoMovieEnginePhysicalDisturbanceForm.add(d, form.r, -1));
    const b0: AutoMovieEnginePhysicalPlanarPolygon.IPoint = AutoMovieEnginePhysicalDisturbanceForm.toLocal(base);
    const b1: AutoMovieEnginePhysicalPlanarPolygon.IPoint = AutoMovieEnginePhysicalDisturbanceForm.toLocal(AutoMovieEnginePhysicalDisturbanceForm.add(base, slope));
    const direction: AutoMovieEnginePhysicalPlanarPolygon.IPoint = { x: b1.x - b0.x, y: b1.y - b0.y };
    const centre: AutoMovieEnginePhysicalPlanarPolygon.IPoint = AutoMovieEnginePhysicalPlanarPolygon.centroid([...support]);
    let lower: number = 1;
    let upper: number = Number.POSITIVE_INFINITY;
    for (let i: number = 0; i < support.length; ++i) {
      const a: AutoMovieEnginePhysicalPlanarPolygon.IPoint = support[i]!;
      const b: AutoMovieEnginePhysicalPlanarPolygon.IPoint = support[(i + 1) % support.length]!;
      function cross(p: AutoMovieEnginePhysicalPlanarPolygon.IPoint): number {
        return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
      }
      const sign: number = cross(centre) >= 0 ? 1 : -1;
      const alpha: number = sign * cross(b0);
      const beta: number =
        sign * ((b.x - a.x) * direction.y - (b.y - a.y) * direction.x);
      if (beta > 0) lower = Math.max(lower, -alpha / beta);
      else if (beta < 0) upper = Math.min(upper, -alpha / beta);
      else if (alpha < 0) upper = Number.NEGATIVE_INFINITY;
    }
    if (lower > upper) return Number.POSITIVE_INFINITY;
    return form.start + Math.log(lower) / omega;
  }

  /** A swing foot's cubic to its footstep. */
  export interface ISwing {
    /** The swinging foot's endpoint bone. */
    bone: string;

    /** When the cubic starts and lands, local seconds. */
    start: number;

    /** When it lands. */
    end: number;

    /** Where and how fast the foot is as the cubic starts. */
    from: AutoMovieEnginePhysicalIcpPlannerTools.IState;

    /** The footstep. */
    to: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /** A swing foot's place and rate at a time on its latest cubic. */
  export function swingAt(
    swings: readonly ISwing[],
    bone: string,
    seconds: number,
  ): AutoMovieEnginePhysicalIcpPlannerTools.IState {
    let swing: ISwing | undefined;
    for (const candidate of swings)
      if (candidate.bone === bone && candidate.start <= seconds)
        swing = candidate;
    if (swing === undefined) throw new Error(`No swing of ${bone}.`);
    if (seconds >= swing.end)
      return { position: swing.to, velocity: { x: 0, z: 0 } };
    return AutoMovieEnginePhysicalIcpPlannerTools.cubic(
      {
        duration: swing.end - swing.start,
        initial: swing.from.position,
        initialVelocity: swing.from.velocity,
        final: swing.to,
        finalVelocity: { x: 0, z: 0 },
      },
      seconds - swing.start,
    );
  }

  /** The span from its pieces. */
  export function span(
    input: ISpanInput,
  ): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanResult {
    const { pieces } = input;
    const { omega, mass, gravity, floor } = input.input;
    return {
      branches: input.branches,
      ...(input.footstep ? { footstep: input.footstep } : {}),
      until: input.until,
      sample: (
        seconds: number,
      ): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample => {
        const piece: AutoMovieEnginePhysicalDisturbanceForm.IPiece | undefined =
          pieces.find(
            (p: AutoMovieEnginePhysicalDisturbanceForm.IPiece): boolean =>
              seconds < p.end,
          ) ?? pieces[pieces.length - 1];
        if (piece === undefined) throw new Error("A span has no piece.");
        const at: number = Math.max(piece.start, seconds);
        const xi: AutoMovieEnginePhysicalIcpPlannerTools.IState = AutoMovieEnginePhysicalDisturbanceForm.capture(piece, at, omega);
        const c: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.center(piece, at, omega);
        const cmp: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.add(xi.position, xi.velocity, -1 / omega);
        const feet: Record<string, AutoMovieEnginePhysicalIcpPlannerTools.IFloor> = input.feet(seconds);
        const planted: string[] = input.contacts(seconds);

        // The weight's split over the planted limbs' outlines at the pivot,
        // for any number (`AutoMovieEnginePhysicalSupportSpanContacts.loads`).
        // Each outline vertex is a contact of its own, so the pivot held on the
        // outlines' hull has a split; a limb's share is its vertices' sum.
        const vertices: AutoMovieEnginePhysicalSupportSpanContacts.IContact[] = planted.flatMap(
          (bone: string): AutoMovieEnginePhysicalSupportSpanContacts.IContact[] =>
            input.outline(bone, feet[bone]!).map(
              (point: AutoMovieEnginePhysicalIcpPlannerTools.IFloor, k: number): AutoMovieEnginePhysicalSupportSpanContacts.IContact => ({
                bone: `${bone}#${k}`,
                points: [point],
              }),
            ),
        );
        const loads: Record<string, number> = Object.fromEntries(
          planted.map((bone: string): [string, number] => [bone, 0]),
        );
        AutoMovieEnginePhysicalSupportSpanContacts.loads(vertices, cmp).forEach(
          (load: AutoMovieEnginePhysicalSupportSpanContacts.ILoad, k: number): void => {
            const bone: string = vertices[k]!.bone.slice(
              0,
              vertices[k]!.bone.lastIndexOf("#"),
            );
            loads[bone] = (loads[bone] ?? 0) + load.share;
          },
        );
        return {
          phase: piece.phase,
          saturated: piece.saturated,
          capture: xi.position,
          captureVelocity: xi.velocity,
          pivot: cmp,
          center: { x: c.x, y: input.input.center.y, z: c.z },
          centerVelocity: {
            x: omega * (xi.position.x - c.x),
            y: 0,
            z: omega * (xi.position.z - c.z),
          },
          feet: Object.fromEntries(
            Object.entries(feet).map(
              ([bone, p]: [string, AutoMovieEnginePhysicalIcpPlannerTools.IFloor]): [
                string,
                IAutoMovieVector3,
              ] => [bone, { x: p.x, y: floor, z: p.z }],
            ),
          ),
          reaction: {
            point: { x: cmp.x, y: floor, z: cmp.z },
            force: {
              x: mass * omega * omega * (c.x - cmp.x),
              y: mass * gravity,
              z: mass * omega * omega * (c.z - cmp.z),
            },
          },
          loads,
        };
      },
    };
  }

  /** The `input` argument of `follow`. */
  export interface IFollowInput {
    /** The walking state every pushed piece carries. */
    phase: AutoMovieEnginePhysicalDisturbanceForm.IPiece["phase"];

    /** The plan's capture point the controller tracks. */
    reference: AutoMovieEnginePhysicalDisturbanceForm.IReference;

    /**
     * The support polygon in the world-aligned frame (`WORLD`); fewer than
     * three points never hold the pivot.
     */
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];

    /** When the interval starts, local seconds. */
    start: number;

    /** When the interval ends, local seconds. */
    end: number;

    /** The capture point at the start. */
    xi: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The centre of mass at the start. */
    c: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The pendulum's natural frequency, per second. */
    omega: number;
  }

  interface IFollowSplitItem {
    b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
    rate: number;
    gain: number;
  }

  /** One element of the `split` argument of `crossing`. */
  export interface ICrossingSplitItem {
    /** The error term's direction and size (`decompose`). */
    b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The controller gain on this term; the pivot gains `1 + gain`. */
    gain: number;
  }

  /** One element of the `split` argument of `reentry`. */
  export interface IReentrySplitItem {
    /** The error term's direction and size (`decompose`). */
    b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The controller gain on this term; the pivot gains `1 + gain`. */
    gain: number;
  }

  interface IReentryUnit {
    u: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
    k: number;
  }

  /** The `input` argument of `span`. */
  export interface ISpanInput {
    /** The response's closed-form pieces in time order. */
    pieces: readonly AutoMovieEnginePhysicalDisturbanceForm.IPiece[];

    /** The span's branch points in time order, returned as given. */
    branches: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanBranch[];

    /** The last recovery step, if the response steps. */
    footstep: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanResult["footstep"];

    /** The stated disturbance: its omega, mass, gravity, floor and centre. */
    input: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanInput;

    /** When the body is handed back to the physics, local seconds. */
    until: number;

    /** Each foot's endpoint on the floor at a time, by bone. */
    feet: (seconds: number) => Record<string, AutoMovieEnginePhysicalIcpPlannerTools.IFloor>;

    /** The planted feet's bones at a time. */
    contacts: (seconds: number) => string[];

    /** A planted foot's outline on the floor with its endpoint at a point. */
    outline: (bone: string, at: AutoMovieEnginePhysicalIcpPlannerTools.IFloor) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor[];
  }
}

/*
 * The closed forms the response follows and samples.
 */
