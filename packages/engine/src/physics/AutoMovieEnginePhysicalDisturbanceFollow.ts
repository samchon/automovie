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
    return prepareFollow(input).follow(input);
  }

  /** Prepare the reference and the support for every interval that shares them. */
  export function prepareFollow(
    prepared: Pick<IFollowInput, "reference" | "support" | "omega">,
  ): IPreparedFollow {
    const { omega, support, reference } = prepared;
    return prepareSupportFollow(support, omega)(reference);
  }

  /** Bind support geometry before a reference is chosen or replanned. */
  export function prepareSupportFollow(
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    omega: number,
    inside = AutoMovieEnginePhysicalPlanarPolygon.prepareInside(support),
  ): (reference: AutoMovieEnginePhysicalDisturbanceForm.IReference) => IPreparedFollow {
    const hold: IHold | undefined =
      support.length < 3 ? undefined : prepareHold(support, omega, inside);
    return (reference) => prepareReference(reference, omega, hold);
  }

  /** The fixed-reference evaluator and its interval solver. */
  export interface IPreparedFollow {
    at(t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState;
    follow(input: IFollowState): IFollowResult;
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
    within = AutoMovieEnginePhysicalPlanarPolygon.prepareInside(support),
  ): (
    value: (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState,
  ) => (
    held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    split: readonly ICrossingSplitItem[],
    start: number,
    end: number,
  ) => number {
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
      const xi: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.add(
        held,
        d,
        Math.exp(omega * (t - start)),
      );
      const pivot: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.add(
        AutoMovieEnginePhysicalDisturbanceForm.add(
          desired.position,
          desired.velocity,
          -1 / omega,
        ),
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
    const centre: AutoMovieEnginePhysicalPlanarPolygon.IPoint = AutoMovieEnginePhysicalPlanarPolygon.centroid(
      [...support],
    );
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
        ? AutoMovieEnginePhysicalDisturbanceForm.scaled(
            v,
            1 + (split[0]?.gain ?? 0),
          )
        : units.reduce(
            (sum: AutoMovieEnginePhysicalIcpPlannerTools.IFloor, unit): AutoMovieEnginePhysicalIcpPlannerTools.IFloor =>
              AutoMovieEnginePhysicalDisturbanceForm.add(
                sum,
                unit.u,
                unit.k * (v.x * unit.u.x + v.z * unit.u.z),
              ),
            { x: 0, z: 0 },
          );
      }
      const base: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.add(
        form.q,
        gain(AutoMovieEnginePhysicalDisturbanceForm.add(held, form.q, -1)),
      );
      const slope: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = gain(
        AutoMovieEnginePhysicalDisturbanceForm.add(d, form.r, -1),
      );
      const b0: AutoMovieEnginePhysicalPlanarPolygon.IPoint = AutoMovieEnginePhysicalDisturbanceForm.toLocal(
        base,
      );
      const b1: AutoMovieEnginePhysicalPlanarPolygon.IPoint = AutoMovieEnginePhysicalDisturbanceForm.toLocal(
        AutoMovieEnginePhysicalDisturbanceForm.add(base, slope),
      );
      const direction: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
        x: b1.x - b0.x,
        y: b1.y - b0.y,
      };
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

    /** The foot's world position and velocity in the action clock. */
    at(t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState;
  }

  /** Bind a swing cubic when its endpoints and duration become known. */
  export function prepareSwing(swing: Omit<ISwing, "at">): ISwing {
    const cubic = AutoMovieEnginePhysicalIcpPlannerTools.prepareCubic({
      duration: swing.end - swing.start,
      initial: swing.from.position,
      initialVelocity: swing.from.velocity,
      final: swing.to,
      finalVelocity: { x: 0, z: 0 },
    });
    return {
      ...swing,
      at: (t) =>
        t >= swing.end
          ? { position: swing.to, velocity: { x: 0, z: 0 } }
          : cubic(t - swing.start),
    };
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
    const own = swings.filter((swing: ISwing): boolean => swing.limb === limb);
    const after: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        own.length,
        (index: number): number => own[index]!.start,
      );
    return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState => {
      const swing: ISwing | undefined = own[after(t) - 1];
      if (swing === undefined) throw new Error(`No swing of ${bone}.`);
      return swing.at(t);
    };
  }

  /** Prepare the span from its pieces. */
  export function prepareSpan(
    input: ISpanInput,
  ): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanResult {
    const { omega, mass, gravity, floor } = input.input;
    const { y: height } = input.input.center;
    const { pieces } = input;
    // The first piece that ends after a time.
    const ending: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        pieces.length,
        (index: number): number => pieces[index]!.end,
      );
    const bones: string[] = input.input.feet.map(
      (
        foot: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
      ): string => foot.bone,
    );
    const loadsAt = prepareSpanLoads(input);
    return {
      branches: input.branches,
      ...(input.footstep ? { footstep: input.footstep } : {}),
      end: input.end,
      sample: (
        t: number,
      ): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample => {
        const piece: IPreparedPiece | undefined =
          pieces[ending(t)] ?? pieces[pieces.length - 1];
        if (piece === undefined) throw new Error("A span has no piece.");
        const at: number = Math.max(piece.start, t);
        const xi: AutoMovieEnginePhysicalIcpPlannerTools.IState = piece.capture(at);
        const c: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = piece.center(at);
        const cmp: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.add(xi.position, xi.velocity, -1 / omega);
        const feet: AutoMovieEnginePhysicalIcpPlannerTools.IFloor[] =
          input.feet.map((foot): AutoMovieEnginePhysicalIcpPlannerTools.IFloor => foot(t));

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
          loads: loadsAt(t, cmp),
        };
      },
    };
  }

  /** Bind a piece once for both preparation and display. */
  export function preparePiece(
    piece: AutoMovieEnginePhysicalDisturbanceForm.IPiece,
    omega: number,
  ): IPreparedPiece {
    return {
      ...piece,
      capture: AutoMovieEnginePhysicalDisturbanceForm.prepareCapture(
        piece,
        omega,
      ),
      center: AutoMovieEnginePhysicalDisturbanceForm.prepareCenter(piece, omega),
    };
  }

  /** An authored piece and its two prepared readers. */
  export interface IPreparedPiece extends AutoMovieEnginePhysicalDisturbanceForm.IPiece {
    capture(t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState;
    center(t: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /** The result of `follow`. */
  export interface IFollowResult {
    /** The interval's pieces in time order. */
    pieces: IPreparedPiece[];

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

  /** The `input` argument of `prepareSpan`. */
  export interface ISpanInput {
    /** The response's closed-form pieces in time order. */
    pieces: readonly IPreparedPiece[];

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

    /** Each contact change, with the outlines of the feet it keeps planted. */
    contacts: readonly ISpanContact[];
  }

  /** A contact key and the outlines holding until the next key. */
  export interface ISpanContact {
    start: number;
    outlines: readonly AutoMovieEnginePhysicalSupportSpanContacts.IContact[];

  }

  function prepareReference(
    reference: AutoMovieEnginePhysicalDisturbanceForm.IReference,
    omega: number,
    hold: IHold | undefined,
  ): IPreparedFollow {
    const forms: IFollowForm[] = reference.map(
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
    function at(t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState {
      return forms[Math.max(0, after(t) - 1)]!.value(t);
    }
    function follow(input: IFollowState): IFollowResult {
      const pieces: IPreparedPiece[] = [];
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
          AutoMovieEnginePhysicalDisturbanceForm.add(
            state.xi,
            desired.position,
            -1,
          ),
          omega,
        );
        const unconstrained: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = split.reduce(
          (sum: AutoMovieEnginePhysicalIcpPlannerTools.IFloor, term): AutoMovieEnginePhysicalIcpPlannerTools.IFloor =>
            AutoMovieEnginePhysicalDisturbanceForm.add(
              sum,
              term.b,
              1 + term.gain,
            ),
          AutoMovieEnginePhysicalDisturbanceForm.add(
            desired.position,
            desired.velocity,
            -1 / omega,
          ),
        );
        const local: AutoMovieEnginePhysicalPlanarPolygon.IPoint = AutoMovieEnginePhysicalDisturbanceForm.toLocal(
          unconstrained,
        );
        if (hold === undefined || hold.inside(local)) {
          const piece: IPreparedPiece = preparePiece(
            {
              start: t,
              end,
              phase: input.phase,
              saturated: false,
              form: shift(t),
              errors: split.map((term) => ({ b: term.b, rate: term.rate })),
              c0: state.c,
            },
            omega,
          );
          pieces.push(piece);
          state = stateAfter(piece, state);
          t = end;
          continue;
        }

        // The pivot held on the support: xi = cmp + (xi0 - cmp) e^(omega u).
        const held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.toWorld(
          hold.project(local),
        );
        const d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.add(
          state.xi,
          held,
          -1,
        );
        const exit: number =
          form.kind === "exp"
            ? hold.reentry(
                {
                  ...form,
                  start: t,
                  r: AutoMovieEnginePhysicalDisturbanceForm.scaled(
                    form.r,
                    Math.exp(omega * (t - form.start)),
                  ),
                },
                held,
                d,
                split,
              )
            : crossing!(held, d, split, t, end);
        // The program's active constraint is taken again each control period,
        // as the controller solves it once per update (Zulu's period), the projection held over the period.
        const period: number = Math.min(
          end,
          t + AutoMovieEnginePhysicalDisturbanceForm.ZULU.controlDt,
        );
        const stop: number = exit > t && exit < period ? exit : period;
        const piece: IPreparedPiece = preparePiece(
          {
            start: t,
            end: stop,
            phase: input.phase,
            saturated: true,
            form: { kind: "exp", start: t, q: held, r: d },
            errors: [],
            c0: state.c,
          },
          omega,
        );
        pieces.push(piece);
        state = stateAfter(piece, state);
        t = stop;
      }
      return { pieces, state };
    }
    return { at, follow };
  }

  type IFollowState = Omit<IFollowInput, "reference" | "support" | "omega">;

  /*
   * The state a piece leaves at its end; one that never ends leaves the state
   * it started from.
   */
  function stateAfter(
    piece: IPreparedPiece,
    state: AutoMovieEnginePhysicalDisturbanceForm.IState,
  ): AutoMovieEnginePhysicalDisturbanceForm.IState {
    return piece.end === Infinity
      ? state
      : {
          xi: piece.capture(piece.end).position,
          c: piece.center(piece.end),
        };
  }

  /*
   * Prepare the pivot's hold on a support.
   */
  function prepareHold(
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    omega: number,
    inside: (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => boolean,
  ): IHold {
    return {
      inside,
      project: AutoMovieEnginePhysicalPlanarPolygon.prepareProject(
        support,
        inside,
      ),
      crossing: prepareCrossing(support, omega, inside),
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

  /*
   * A support's edge: its start, its direction and the side its centroid is on.
   */
  interface IReentryEdge {
    a: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
    x: number;
    y: number;
    sign: number;
  }

  /*
   * At every contact change, prepare the planted foot vertices and their load
   * distribution program. The moving pivot alone changes their shares.
   */
  function prepareSpanLoads(
    input: ISpanInput,
  ): (t: number, pivot: AutoMovieEnginePhysicalIcpPlannerTools.IFloor) =>
    Record<string, number> {
    const readers = input.contacts.map(({ outlines }) => {
      const contacts: AutoMovieEnginePhysicalSupportSpanContacts.IContact[] = [];
      const ranges = outlines.map(({ bone, points }) => {
        const first: number = contacts.length;
        for (const point of points) contacts.push({ bone, points: [point] });
        return { bone, first, end: contacts.length };
      });
      const sharesAt = AutoMovieEnginePhysicalSupportSpanContacts.prepareLoads(
        contacts,
      );
      return (pivot: AutoMovieEnginePhysicalIcpPlannerTools.IFloor) => {
        const shares = sharesAt(pivot);
        return Object.fromEntries(
          ranges.map(({ bone, first, end }): [string, number] => {
            let weight: number = 0;
            for (let i: number = first; i < end; ++i) weight += shares[i]!.share;
            return [bone, weight];
          }),
        );
      };
    });
    const after = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      input.contacts.length,
      (index: number): number => input.contacts[index]!.start,
    );
    return (t, pivot) => readers[Math.max(0, after(t) - 1)]!(pivot);
  }

  interface IFollowSplitItem {
    b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
    rate: number;
    gain: number;
  }

  interface IReentryUnit {
    u: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
    k: number;
  }
}

/*
 * The closed forms the response follows and samples.
 */
