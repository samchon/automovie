import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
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
   * Returns its pieces and the state at the interval's end.
   */
  export function follow(input: IFollowInput): IFollowResult {
    const { omega, support } = input;
    const pieces: AutoMovieEnginePhysicalDisturbanceForm.IPiece[] = [];
    const hold: IHold | undefined =
      support.length < 3 ? undefined : prepareHold(support, omega);
    const forms: IFollowForm[] = input.reference.map(
      (form: AutoMovieEnginePhysicalDisturbanceForm.IForm): IFollowForm => {
        const value: (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState =
          AutoMovieEnginePhysicalDisturbanceForm.prepareValue(form, omega);
        return {
          form,
          value,
          shift: AutoMovieEnginePhysicalDisturbanceForm.prepareShift(form, omega),
          crossing: hold?.crossing(value),
        };
      },
    );
    // The first form that starts after a time; the one before it holds then.
    const after: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        forms.length,
        (index: number): number => forms[index]!.form.start,
      );
    let t: number = input.start;
    let state: AutoMovieEnginePhysicalDisturbanceForm.IState = {
      xi: input.xi,
      c: input.c,
    };
    for (let guard: number = 0; guard < 65536 && t < input.end; ++guard) {
      const following: number = after(t);
      const { form, value, shift, crossing }: IFollowForm =
        forms[Math.max(0, following - 1)]!;
      const next: number | undefined = forms[following]?.form.start;
      const end: number = Math.min(
        input.end,
        next ?? Number.POSITIVE_INFINITY,
      );
      const desired: AutoMovieEnginePhysicalIcpPlannerTools.IState = value(t);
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
      const local: AutoMovieEnginePhysicalPlanarPolygon.IPoint = AutoMovieEnginePhysicalDisturbanceForm.toLocal(unconstrained);
      if (hold === undefined || hold.inside(local)) {
        const piece: AutoMovieEnginePhysicalDisturbanceForm.IPiece = {
          start: t,
          end,
          phase: input.phase,
          saturated: false,
          form: shift(t),
          errors: split.map((term) => ({ b: term.b, rate: term.rate })),
          c0: state.c,
        };
        pieces.push(piece);
        state = stateAfter(piece, omega, state);
        t = end;
        continue;
      }

      // The pivot held on the support: xi = cmp + (xi0 - cmp) e^(omega u).
      const held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.toWorld(
        hold.project(local),
      );
      const d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.add(state.xi, held, -1);
      const exit: number =
        form.kind === "exp"
          ? hold.reentry(
              {
                ...form,
                start: t,
                r: AutoMovieEnginePhysicalDisturbanceForm.scaled(form.r, Math.exp(omega * (t - form.start))),
              },
              held,
              d,
              split,
            )
          : crossing!(held, d, split, t, end);
      // The program's active constraint is taken again each control period,
      // as the controller solves it once per update (Zulu's period), the projection held over the period.
      const period: number = Math.min(end, t + AutoMovieEnginePhysicalDisturbanceForm.ZULU.controlDt);
      const stop: number = exit > t && exit < period ? exit : period;
      const piece: AutoMovieEnginePhysicalDisturbanceForm.IPiece = {
        start: t,
        end: stop,
        phase: input.phase,
        saturated: true,
        form: { kind: "exp", start: t, q: held, r: d },
        errors: [],
        c0: state.c,
      };
      pieces.push(piece);
      state = stateAfter(piece, omega, state);
      t = stop;
    }
    return { pieces, state };
  }

  /*
   * The state a piece leaves at its end; one that never ends leaves the state
   * it started from.
   */
  function stateAfter(
    piece: AutoMovieEnginePhysicalDisturbanceForm.IPiece,
    omega: number,
    state: AutoMovieEnginePhysicalDisturbanceForm.IState,
  ): AutoMovieEnginePhysicalDisturbanceForm.IState {
    return piece.end === Infinity
      ? state
      : {
          xi: AutoMovieEnginePhysicalDisturbanceForm.prepareCapture(piece, omega)(piece.end).position,
          c: AutoMovieEnginePhysicalDisturbanceForm.prepareCenter(piece, omega)(piece.end),
        };
  }

  /*
   * Prepare the pivot's hold on a support.
   */
  function prepareHold(
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    omega: number,
  ): IHold {
    return {
      inside: AutoMovieEnginePhysicalPlanarPolygon.prepareInside(support),
      project: AutoMovieEnginePhysicalPlanarPolygon.prepareProject(support),
      crossing: prepareCrossing(support, omega),
      reentry: prepareReentry(support, omega),
    };
  }

  /*
   * A support's readers while the pivot is held on it.
   */
  interface IHold {
    inside: (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => boolean;
    project: (
      point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint;
    crossing: ReturnType<typeof prepareCrossing>;
    reentry: ReturnType<typeof prepareReentry>;
  }

  /*
   * A form of the reference and its readers; none crosses a support that never
   * holds the pivot.
   */
  interface IFollowForm {
    form: AutoMovieEnginePhysicalDisturbanceForm.IForm;
    value: (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState;
    shift: (start: number) => AutoMovieEnginePhysicalDisturbanceForm.IForm;
    crossing: ReturnType<IHold["crossing"]> | undefined;
  }

  /**
   * When the unconstrained pivot comes back inside the support while the pivot
   * is held over a cubic reference: its path, the cubic's pivot xi_d - xi_d' /
   * omega plus the gain on xi - xi_d with xi = cmp + d e^(omega u), mixes a
   * polynomial and an exponential, so its first entry is bracketed on a grid of
   * the interval and refined by bisection, once as the response is prepared.
   * The interval's end, when it stays outside.
   *
   * @param support The support polygon in the world-aligned frame.
   * @param omega The pendulum's rate, per second.
   * @returns The stage of the cubic reference's value, which returns the reader
   *   from the held pivot, the capture point's offset from it, the error's
   *   split and the interval.
   */
  export function prepareCrossing(
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    omega: number,
  ): (
    value: (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState,
  ) => (
    held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    split: readonly ICrossingSplitItem[],
    start: number,
    end: number,
  ) => number {
    const within: (
      point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => boolean = AutoMovieEnginePhysicalPlanarPolygon.prepareInside(support);
    return (
      value: (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState,
    ): ((
      held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
      d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
      split: readonly ICrossingSplitItem[],
      start: number,
      end: number,
    ) => number) =>
    (
      held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
      d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
      split: readonly ICrossingSplitItem[],
      start: number,
      end: number,
    ): number => {
    if (end === Infinity) return end;
    const gain: number = 1 + (split[0]?.gain ?? 0);
    function inside(t: number): boolean {
      const desired: AutoMovieEnginePhysicalIcpPlannerTools.IState = value(t);
      const xi: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.add(held, d, Math.exp(omega * (t - start)));
      const pivot: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.add(
        AutoMovieEnginePhysicalDisturbanceForm.add(desired.position, desired.velocity, -1 / omega),
        AutoMovieEnginePhysicalDisturbanceForm.add(xi, desired.position, -1),
        gain,
      );
      return within(AutoMovieEnginePhysicalDisturbanceForm.toLocal(pivot));
    }
    const grid: number = 64;
    let before: number = start;
    for (let i: number = 1; i <= grid; ++i) {
      const t: number = start + ((end - start) * i) / grid;
      if (inside(t)) {
        let low: number = before;
        let high: number = t;
        for (let j: number = 0; j < 48; ++j) {
          const middle: number = (low + high) / 2;
          if (inside(middle)) high = middle;
          else low = middle;
        }
        return high;
      }
      before = t;
    }
    return end;
    };
  }

  /**
   * When the unconstrained pivot comes back inside the support while the pivot
   * is held, over a reference form with a constant pivot q from the same start:
   * with xi = cmp + d s and xi_d = q + r s, s = e^(omega u), the pivot q + K
   * (cmp
   *
   * - Q + (d - r) s) moves along a line in s, inside a convex polygon over an
   *   interval of s found edge by edge. Never, when it stays outside.
   *
   * @param support The support polygon in the world-aligned frame.
   * @param omega The pendulum's rate, per second.
   * @returns The reader from the form, the held pivot, the capture point's
   *   offset from it and the error's split.
   */
  export function prepareReentry(
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    omega: number,
  ): (
    form: AutoMovieEnginePhysicalDisturbanceForm.IFormExp,
    held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    split: readonly IReentrySplitItem[],
  ) => number {
    const centre: AutoMovieEnginePhysicalPlanarPolygon.IPoint = AutoMovieEnginePhysicalPlanarPolygon.centroid([...support]);
    const edges: IReentryEdge[] = support.map(
      (a: AutoMovieEnginePhysicalPlanarPolygon.IPoint, i: number): IReentryEdge => {
        const b: AutoMovieEnginePhysicalPlanarPolygon.IPoint = support[(i + 1) % support.length]!;
        const x: number = b.x - a.x;
        const y: number = b.y - a.y;
        return {
          a,
          x,
          y,
          sign: x * (centre.y - a.y) - y * (centre.x - a.x) >= 0 ? 1 : -1,
        };
      },
    );
    return (
      form: AutoMovieEnginePhysicalDisturbanceForm.IFormExp,
      held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
      d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
      split: readonly IReentrySplitItem[],
    ): number => {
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
    let lower: number = 1;
    let upper: number = Number.POSITIVE_INFINITY;
    for (const { a, x, y, sign } of edges) {
      const alpha: number = sign * (x * (b0.y - a.y) - y * (b0.x - a.x));
      const beta: number = sign * (x * direction.y - y * direction.x);
      if (beta > 0) lower = Math.max(lower, -alpha / beta);
      else if (beta < 0) upper = Math.min(upper, -alpha / beta);
      else if (alpha < 0) upper = Number.NEGATIVE_INFINITY;
    }
    if (lower > upper) return Number.POSITIVE_INFINITY;
    return form.start + Math.log(lower) / omega;
    };
  }

  /*
   * A support's edge: its start, its direction and the side its centroid is on.
   */
  interface IReentryEdge {
    a: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
    x: number;
    y: number;
    sign: number;
  }

  /** A swing foot's cubic to its footstep. */
  export interface ISwing {
    /** The swinging foot's place in the response's feet. */
    limb: number;

    /** When the cubic starts and lands, local seconds. */
    start: number;

    /** When it lands. */
    end: number;

    /** Where and how fast the foot is as the cubic starts. */
    from: AutoMovieEnginePhysicalIcpPlannerTools.IState;

    /** The footstep. */
    to: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /**
   * The reader of a swing foot's place and rate at a time on its latest cubic.
   *
   * @param swings Every foot's cubics in the order they were laid.
   * @param limb The foot's place in the response's feet.
   * @param bone The foot's endpoint bone.
   */
  export function prepareSwingAt(
    swings: readonly ISwing[],
    limb: number,
    bone: string,
  ): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
    const own: ISwingCubic[] = swings
      .filter((swing: ISwing): boolean => swing.limb === limb)
      .map(
        (swing: ISwing): ISwingCubic => ({
          start: swing.start,
          end: swing.end,
          to: swing.to,
          at: AutoMovieEnginePhysicalIcpPlannerTools.prepareCubic({
            duration: swing.end - swing.start,
            initial: swing.from.position,
            initialVelocity: swing.from.velocity,
            final: swing.to,
            finalVelocity: { x: 0, z: 0 },
          }),
        }),
      );
    const after: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        own.length,
        (index: number): number => own[index]!.start,
      );
    return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState => {
      const swing: ISwingCubic | undefined = own[after(t) - 1];
      if (swing === undefined) throw new Error(`No swing of ${bone}.`);
      if (t >= swing.end)
        return { position: swing.to, velocity: { x: 0, z: 0 } };
      return swing.at(t - swing.start);
    };
  }

  /*
   * A swing with its cubic's reader.
   */
  interface ISwingCubic {
    start: number;
    end: number;
    to: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
    at: (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState;
  }

  /** Prepare the span from its pieces. */
  export function prepareSpan(
    input: ISpanInput,
  ): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanResult {
    const { outlines } = input;
    const { omega, mass, gravity, floor } = input.input;
    const { y: height } = input.input.center;
    const pieces: ISpanPiece[] = input.pieces.map(
      (piece: AutoMovieEnginePhysicalDisturbanceForm.IPiece): ISpanPiece => ({
        piece,
        capture: AutoMovieEnginePhysicalDisturbanceForm.prepareCapture(piece, omega),
        center: AutoMovieEnginePhysicalDisturbanceForm.prepareCenter(piece, omega),
      }),
    );
    // The first piece that ends after a time.
    const ending: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        pieces.length,
        (index: number): number => pieces[index]!.piece.end,
      );
    const bones: string[] = input.input.feet.map(
      (
        foot: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
      ): string => foot.bone,
    );
    return {
      branches: input.branches,
      ...(input.footstep ? { footstep: input.footstep } : {}),
      end: input.end,
      sample: (
        t: number,
      ): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample => {
        const found: ISpanPiece | undefined =
          pieces[ending(t)] ?? pieces[pieces.length - 1];
        if (found === undefined) throw new Error("A span has no piece.");
        const { piece } = found;
        const at: number = Math.max(piece.start, t);
        const xi: AutoMovieEnginePhysicalIcpPlannerTools.IState = found.capture(at);
        const c: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = found.center(at);
        const cmp: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.add(xi.position, xi.velocity, -1 / omega);
        const feet: AutoMovieEnginePhysicalIcpPlannerTools.IFloor[] =
          input.feet.map((foot): AutoMovieEnginePhysicalIcpPlannerTools.IFloor => foot(t));
        const planted: readonly number[] = input.contacts(t);

        // The weight's split over the planted limbs' outlines at the pivot,
        // for any number (`AutoMovieEnginePhysicalSupportSpanContacts.loads`).
        // Each outline vertex is a contact of its own, so the pivot held on the
        // outlines' hull has a split; a limb's share is its vertices' sum.
        const placed: AutoMovieEnginePhysicalIcpPlannerTools.IFloor[][] =
          planted.map((place: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor[] =>
            outlines[place]!(feet[place]!),
          );
        const shares: AutoMovieEnginePhysicalSupportSpanContacts.ILoad[] =
          AutoMovieEnginePhysicalSupportSpanContacts.prepareLoads(
            placed.flatMap(
              (points, k: number): AutoMovieEnginePhysicalSupportSpanContacts.IContact[] =>
                points.map((point): AutoMovieEnginePhysicalSupportSpanContacts.IContact => ({
                  bone: bones[planted[k]!]!,
                  points: [point],
                })),
            ),
          )(cmp);
        let next: number = 0;
        const loads: [string, number][] = placed.map((points, k): [string, number] => {
          const first: number = next;
          next += points.length;
          return [
            bones[planted[k]!]!,
            shares
              .slice(first, next)
              .reduce((sum: number, load): number => sum + load.share, 0),
          ];
        });
        return {
          phase: piece.phase,
          saturated: piece.saturated,
          capture: xi.position,
          captureVelocity: xi.velocity,
          pivot: cmp,
          center: { x: c.x, y: height, z: c.z },
          centerVelocity: {
            x: omega * (xi.position.x - c.x),
            y: 0,
            z: omega * (xi.position.z - c.z),
          },
          feet: Object.fromEntries(
            feet.map((p, place: number): [string, IAutoMovieVector3] => [
              bones[place]!,
              { x: p.x, y: floor, z: p.z },
            ]),
          ),
          reaction: {
            point: { x: cmp.x, y: floor, z: cmp.z },
            force: {
              x: mass * omega * omega * (c.x - cmp.x),
              y: mass * gravity,
              z: mass * omega * omega * (c.z - cmp.z),
            },
          },
          loads: Object.fromEntries(loads),
        };
      },
    };
  }

  /*
   * A piece of the span with its capture point's and centre of mass's readers.
   */
  interface ISpanPiece {
    piece: AutoMovieEnginePhysicalDisturbanceForm.IPiece;
    capture: (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState;
    center: (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /** The result of `follow`. */
  export interface IFollowResult {
    /** The interval's pieces in time order. */
    pieces: AutoMovieEnginePhysicalDisturbanceForm.IPiece[];

    /** The state at the interval's end. */
    state: AutoMovieEnginePhysicalDisturbanceForm.IState;
  }

  /** The `input` argument of `follow`. */
  export interface IFollowInput {
    /** The walking state every piece carries. */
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

  /** One element of the `split` argument of `prepareCrossing`'s reader. */
  export interface ICrossingSplitItem {
    /** The error term's direction and size (`decompose`). */
    b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The controller gain on this term; the pivot gains `1 + gain`. */
    gain: number;
  }

  /** One element of the `split` argument of `prepareReentry`'s reader. */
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

  /** The `input` argument of `prepareSpan`. */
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
    end: number;

    /** Each foot's endpoint on the floor at a time, in the feet's order. */
    feet: readonly ((t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor)[];

    /** The planted feet's places at a time. */
    contacts: (t: number) => readonly number[];

    /**
     * Each foot's outline on the floor with its endpoint at a point, in the
     * feet's order.
     */
    outlines: readonly ((
      at: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor[])[];
  }
}

/*
 * The closed forms the response follows and samples.
 */
