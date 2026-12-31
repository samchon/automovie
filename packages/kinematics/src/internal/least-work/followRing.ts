import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveKnot } from "./ICurveKnot";
import type { ICurveStretch } from "./ICurveStretch";
import type { IFitProof } from "./IFitProof";
import type { IRingChain } from "./IRingChain";
import type { IRingView } from "./IRingView";
import type { ISweptRing } from "./ISweptRing";
import type { RingPoint } from "./RingPoint";
import { closeRing } from "./closeRing";
import { curveStretch } from "./curveStretch";
import { cutSeconds } from "./cutSeconds";
import { fitCurve } from "./fitCurve";
import { foldCurve } from "./foldCurve";
import { lengthOf } from "./lengthOf";
import { prepareSphericalRing } from "./prepareSphericalRing";
import { readKnot } from "./readKnot";
import { ringMiss } from "./ringMiss";
import { sweepRing } from "./sweepRing";
import { viewRing } from "./viewRing";

/**
 * Lay the two open coordinates of a ring so that it stays closed, or give `null` when no
 * closed form does it.
 *
 * Planarity or concurrent-hinge sphericity is certified once at the initial pose from a single
 * shared derivative sweep ({@link sweepRing}) and reduced to a closed-form kinematic chain so
 * each solved second evaluates only the ring's own joints without sweeping the full rig. The
 * ring keeps the branch in which it begins, unwraps continuously across ordered anchors, and
 * writes both followers so the end stays within the ring's share of distance tolerance.
 *
 * @param open Numbers of both, whose values in `still` are those with which the body begins.
 * @param near Greatest difference of two values of each that are one.
 * @param tell Receives both ends of what was written without a proof between the solved seconds.
 * @param instants Seconds at which the ring is closed by itself, beside the bends of what leads it.
 */
export function followRing(
  rig: IAutoMovieResolvedRig,
  loop: IAutoMovieResolvedRig.ILoop,
  open: readonly [number, number],
  { coordinates, still }: Pick<IAutoMovieResolvedPieces, "coordinates" | "still">,
  life: IAutoMovieMotionInterval,
  near: { readonly distance: number; readonly time: number; readonly values: readonly [number, number] },
  tell: IFitProof["open"] = (): void => {},
  instants: readonly number[] = [],
): readonly [IAutoMovieStagedCurve | Float64Array, IAutoMovieStagedCurve | Float64Array] | null {
  const ways: readonly [number[], number[]] = [
    wayBeside(rig, loop.a.link, loop.b.link),
    wayBeside(rig, loop.b.link, loop.a.link),
  ];
  const all: readonly number[] = [...ways[0], ...ways[1]];
  if (
    all.some((one: number): boolean => rig.coordinates[one]!.motion !== "turn" && rig.coordinates[one]!.motion !== "slide")
  )
    return null;

  const swept: ISweptRing | null = sweepRing(rig, loop, ways, still);
  if (swept === null) return null;

  const pairOf = (
    { joints }: IRingView,
  ): readonly [IRingView.IJoint, IRingView.IJoint] => {
    const [first, second]: readonly IRingView.IJoint[] = joints.filter(
      ({ coordinate }): boolean => open.includes(coordinate),
    );
    return [first!, second!];
  };
  const begun: IRingView | null = viewRing(rig, loop, ways, still, swept);
  const bend: number | null = begun === null
    ? null
    : (closeRing(begun, ...pairOf(begun), null)?.bend ?? null);
  const planar: IPlanarChain | null = begun !== null && bend !== null && bend !== 0
    ? preparePlanarChain(begun, ways, still)
    : null;
  const spherical = planar !== null
    ? null
    : prepareSphericalRing(rig, loop, open, { coordinates, still }, swept, near);
  if (planar === null && spherical === null) return null;

  // The size of a ring and the fit of its curve ask for the same seconds.
  const solved: Readonly<Record<AutoMovieCompilerSide, Map<number, IRingState | string>>> = {
    left: new Map(),
    right: new Map(),
  };
  const given: readonly (IAutoMovieStagedCurve | null)[] = all.map(
    (one: number) => (open.includes(one) ? null : coordinates[one]!),
  );
  const scales: number[] = near.values.map((one: number): number => 1 / one);
  const startValues: readonly [number, number] = [still[open[0]]!, still[open[1]]!];

  let fitSeconds: readonly number[];
  let solve: (second: number, side: AutoMovieCompilerSide) => IRingState | string;

  if (planar !== null) {
    let last: readonly number[] = startValues;
    const closePlanar = (
      second: number,
      side: AutoMovieCompilerSide,
    ): IRingState | string => {
      const values: Float64Array = Float64Array.from(still);
      const rates: Map<number, number> = new Map();
      for (const one of all) {
        const curve: IAutoMovieStagedCurve | null = coordinates[one]!;
        if (curve === null || open.includes(one)) continue;
        const { value, rate }: ICurveKnot = readKnot(curve, second, side);
        values[one] = value[0]!;
        rates.set(one, rate[0]!);
      }
      const apart: IRingView = evaluatePlanarChain(planar, values);
      const pair: readonly [IRingView.IJoint, IRingView.IJoint] = pairOf(apart);
      const closed = closeRing(apart, ...pair, bend!);
      if (closed === null) return `The ring cannot be closed at ${second} s.`;
      for (const [index, { coordinate, turn }] of pair.entries()) {
        const found: number = values[coordinate]! + closed.changes[index]!;
        const round: number = turn === 0
          ? Infinity
          : (2 * Math.PI) / Math.abs(turn);
        values[coordinate] =
          found + (turn === 0 ? 0 : round * Math.round((last[open.indexOf(coordinate)]! - found) / round));
      }
      last = open.map((one: number): number => values[one]!);

      const { joints }: IRingView = evaluatePlanarChain(planar, values);
      const [a, b]: readonly IRingView.IJoint["shift"][] = open.map(
        (one: number) => joints.find(({ coordinate }): boolean => coordinate === one)!.shift,
      );
      const gap: [number, number] = [0, 0];
      for (const { coordinate, shift } of joints) {
        gap[0] -= (rates.get(coordinate) ?? 0) * shift[0];
        gap[1] -= (rates.get(coordinate) ?? 0) * shift[1];
      }
      const whole: number = a![0] * b![1] - a![1] * b![0];
      const moves: boolean = gap[0] !== 0 || gap[1] !== 0;
      if (whole === 0 && moves)
        return `The ring lies straight at ${second} s, and there its speeds have no answer.`;
      return {
        values: [last[0]!, last[1]!],
        rates: moves
          ? [
              (gap[0] * b![1] - gap[1] * b![0]) / whole,
              (a![0] * gap[1] - a![1] * gap[0]) / whole,
            ]
          : [0, 0],
        whole: Math.abs(whole),
        levers: [lengthOf(a!), lengthOf(b!)],
      };
    };
    solve = (second: number, side: AutoMovieCompilerSide): IRingState | string => {
      const known: IRingState | string | undefined = solved[side].get(second);
      if (known === undefined) {
        const state: IRingState | string = closePlanar(second, side);
        solved[side].set(second, state);
        return state;
      }
      if (typeof known !== "string") last = known.values;
      return known;
    };
    const first: IRingState | string = solve(life.start, "right");
    if (typeof first === "string") return null;
    if (life.end <= life.start || given.every((curve): boolean => curve === null))
      return [Float64Array.of(first.values[0]), Float64Array.of(first.values[1])];
    fitSeconds = cutSeconds(given, life, instants);
    for (const second of fitSeconds) {
      const state: IRingState | string = solve(
        second,
        second === life.end ? "left" : "right",
      );
      if (typeof state === "string") return null;
      for (const [index, lever] of state.levers.entries())
        scales[index] = Math.max(scales[index]!, lever / near.distance);
    }
    last = first.values;
  } else {
    const spec = spherical!;
    const first: IRingState | string = spec.evaluate(life.start, "right", startValues);
    if (typeof first === "string") return null;
    solved.right.set(life.start, first);
    for (const [index, lever] of first.levers.entries())
      scales[index] = Math.max(scales[index]!, lever / spec.budget);
    if (life.end <= life.start || given.every((curve): boolean => curve === null))
      return [Float64Array.of(first.values[0]), Float64Array.of(first.values[1])];

    const rawSeconds: readonly number[] = cutSeconds(given, life, instants);
    const refined: number[] = [rawSeconds[0]!];
    interface IAnchor {
      readonly second: number;
      readonly values: readonly [number, number];
    }
    const segmentAnchors: IAnchor[][] = [];
    const registerScale = (levers: readonly [number, number]): void => {
      scales[0] = Math.max(scales[0]!, levers[0] / spec.budget);
      scales[1] = Math.max(scales[1]!, levers[1] / spec.budget);
    };
    const stepSpan = (
      tA: number,
      vA: readonly [number, number],
      tB: number,
    ): readonly [number, number] | null => {
      const stateB: IRingState | string = spec.evaluate(tB, "left", vA);
      if (typeof stateB === "string") return null;
      if (
        Math.abs(stateB.values[0] - vA[0]) > 0.25 * spec.rounds[0] ||
        Math.abs(stateB.values[1] - vA[1]) > 0.25 * spec.rounds[1]
      ) {
        if (tB - tA <= near.time) return null;
        const tM: number = 0.5 * (tA + tB);
        if (tM <= tA || tM >= tB) return null;
        const vM: readonly [number, number] | null = stepSpan(tA, vA, tM);
        if (vM === null) return null;
        // tM lies strictly inside a smooth cubic interval, so left and right states coincide.
        const stateM: IRingState = solved.left.get(tM) as IRingState;
        solved.right.set(tM, stateM);
        return stepSpan(tM, vM, tB);
      }
      solved.left.set(tB, stateB);
      registerScale(stateB.levers);
      segmentAnchors.push([
        { second: tA, values: vA },
        { second: tB, values: stateB.values },
      ]);
      refined.push(tB);
      return stateB.values;
    };

    let current: readonly [number, number] = first.values;
    for (let k: number = 1; k < rawSeconds.length; ++k) {
      const endValues: readonly [number, number] | null = stepSpan(rawSeconds[k - 1]!, current, rawSeconds[k]!);
      if (endValues === null) return null;
      if (k < rawSeconds.length - 1) {
        const rightState: IRingState | string = spec.evaluate(rawSeconds[k]!, "right", endValues);
        if (typeof rightState === "string") return null;
        solved.right.set(rawSeconds[k]!, rightState);
        registerScale(rightState.levers);
        current = rightState.values;
      } else {
        current = endValues;
      }
    }
    const endAnchor: readonly [number, number] = current;
    fitSeconds = refined;
    solve = (second: number, side: AutoMovieCompilerSide): IRingState | string => {
      const known: IRingState | string | undefined = solved[side].get(second);
      if (known !== undefined) return known;
      // Locate the continuous segment owning `second` and unwrap against its nearest solved anchor.
      let seg: number = segmentAnchors.length - 1;
      for (let i: number = 0; i < segmentAnchors.length; ++i) {
        if (second <= refined[i + 1]!) {
          seg = i;
          break;
        }
      }
      const list: IAnchor[] = segmentAnchors[seg]!;
      let nearest: readonly [number, number] = second >= life.end && side === "right" ? endAnchor : list[0]!.values;
      if (!(second >= life.end && side === "right")) {
        let bestDist: number = Math.abs(list[0]!.second - second);
        for (let i: number = 1; i < list.length; ++i) {
          const dist: number = Math.abs(list[i]!.second - second);
          if (dist < bestDist) {
            bestDist = dist;
            nearest = list[i]!.values;
          }
        }
      }
      const state: IRingState | string = spec.evaluate(second, side, nearest);
      if (typeof state === "string") {
        solved[side].set(second, state);
        return state;
      }
      if (
        !(second >= life.end && side === "right") &&
        (Math.abs(state.values[0] - nearest[0]) > 0.45 * spec.rounds[0] ||
          Math.abs(state.values[1] - nearest[1]) > 0.45 * spec.rounds[1])
      ) {
        const msg: string = `The spherical ring jumped branches near ${second} s.`;
        solved[side].set(second, msg);
        return msg;
      }
      if (!(second >= life.end && side === "right"))
        list.push({ second, values: state.values });
      solved[side].set(second, state);
      return state;
    };
  }

  const chain: IRingChain = planar === null ? spherical!.chain : measurePlanarChain(planar);
  /** Bound a piece by the gap that it leaves in the ring. Both of its ends are solved already. */
  const miss = ({ times, coefficients }: IAutoMovieStagedCurve, most: number): number => {
    const [start, end]: readonly [number, number] = [times[0]!, times[1]!];
    const [from, to]: readonly (IRingState | string)[] = [solve(start, "right"), solve(end, "left")];
    if (typeof from !== "object" || typeof to !== "object") return Infinity;
    const known: Map<number, Float64Array> = new Map();
    for (const [slot, one] of all.entries()) {
      const curve: IAutoMovieStagedCurve | null = given[slot]!;
      const own: number = open.indexOf(one);
      const stretch: ICurveStretch | null = curve === null ? null : curveStretch(curve, { start, end });
      if (curve !== null && stretch === null) return Infinity;
      known.set(one, own < 0
        ? (stretch?.coefficients ?? Float64Array.of(still[one]!, 0, 0, 0))
        : coefficients.slice(4 * own, 4 * own + 4).map((part: number): number => part / scales[own]!));
    }
    return ringMiss(
      chain,
      open,
      (coordinate: number): Float64Array => known.get(coordinate)!,
      [from, to],
      scales,
      end - start,
      most,
    );
  };

  // Each number is counted in shares of what it may miss by, so both are written as one curve.
  const written: IAutoMovieStagedCurve | string = fitCurve(
    "scalar",
    (second: number, side: AutoMovieCompilerSide): ICurveKnot | string => {
      const state: IRingState | string = solve(second, side);
      if (typeof state === "string") return state;
      const scaled = (numbers: readonly number[]): number[] =>
        numbers.map(
          (one: number, index: number): number => scales[index]! * one,
        );
      return { second, value: scaled(state.values), rate: scaled(state.rates) };
    },
    fitSeconds,
    1,
    near.time,
    given.some((curve) => !!curve?.terminal),
    { miss, rates: (): null => null, open: tell },
  );
  if (typeof written === "string") return null;
  const part = (index: 0 | 1): IAutoMovieStagedCurve | Float64Array =>
    foldCurve({
      kind: "scalar",
      width: 1,
      times: written.times,
      ...(written.terminal && { terminal: Float64Array.of(written.terminal[index]! / scales[index]!) }),
      coefficients: written.coefficients.filter((_, at: number): boolean => Math.floor(at / 4) % 2 === index).map(
        (one: number): number => one / scales[index]!,
      ),
    });
  return [part(0), part(1)];
}

/** What the two open coordinates are in a closed ring. */
interface IRingState {
  readonly values: readonly [number, number];
  readonly rates: readonly [number, number];

  /** Area between the movements of the end by one unit of each, square metres. */
  readonly whole: number;

  /** Metres that the end goes by one unit of each. */
  readonly levers: readonly [number, number];
}

interface IPlanarJoint {
  readonly coordinate: number;
  readonly stillValue: number;
  /** Signed angle change per coordinate unit in the ring plane (0 for slides). */
  readonly anglePerUnit: number;
  /** Initial 2D pivot at `still` (for hinges) or initial 2D slide vector (for slides). */
  readonly x0: number;
  readonly y0: number;
}

interface IPlanarChain {
  readonly goal0: RingPoint;
  readonly end0: RingPoint;
  /** Side 0 joints ordered from lowest common ancestor toward frame `a`. */
  readonly side0: readonly IPlanarJoint[];
  /** Side 1 joints ordered from lowest common ancestor toward frame `b`. */
  readonly side1: readonly IPlanarJoint[];
}

function preparePlanarChain(
  begun: IRingView,
  ways: readonly [readonly number[], readonly number[]],
  still: Float64Array,
): IPlanarChain {
  const n0: number = ways[0].length;
  const side0: IPlanarJoint[] = new Array<IPlanarJoint>(n0);
  // In IRingView, side 0 joints appear in reverse order (a -> lca) with sense = -1.
  for (let i: number = 0; i < n0; ++i) {
    const joint: IRingView.IJoint = begun.joints[n0 - 1 - i]!;
    const anglePerUnit: number = -joint.turn;
    side0[i] = {
      coordinate: joint.coordinate,
      stillValue: still[joint.coordinate]!,
      anglePerUnit,
      x0: anglePerUnit === 0 ? -joint.shift[0] : joint.pivot[0],
      y0: anglePerUnit === 0 ? -joint.shift[1] : joint.pivot[1],
    };
  }
  const n1: number = ways[1].length;
  const side1: IPlanarJoint[] = new Array<IPlanarJoint>(n1);
  // Side 1 joints appear in forward order (lca -> b) with sense = +1.
  for (let i: number = 0; i < n1; ++i) {
    const joint: IRingView.IJoint = begun.joints[n0 + i]!;
    const anglePerUnit: number = joint.turn;
    side1[i] = {
      coordinate: joint.coordinate,
      stillValue: still[joint.coordinate]!,
      anglePerUnit,
      x0: anglePerUnit === 0 ? joint.shift[0] : joint.pivot[0],
      y0: anglePerUnit === 0 ? joint.shift[1] : joint.pivot[1],
    };
  }
  return { goal0: begun.goal, end0: begun.end, side0, side1 };
}

/** Take the lengths between the joints of a ring in a plane. */
function measurePlanarChain({ goal0, end0, side0, side1 }: IPlanarChain): IRingChain {
  const measure = (
    side: readonly IPlanarJoint[],
    tip: RingPoint,
  ): readonly IRingChain.IJoint[] =>
    side.map(({ coordinate, stillValue, anglePerUnit, x0, y0 }, index: number): IRingChain.IJoint => {
      const next: IPlanarJoint | undefined = side.slice(index + 1).find(
        (one): boolean => one.anglePerUnit !== 0,
      );
      const [x, y]: RingPoint = next === undefined ? tip : [next.x0, next.y0];
      return {
        coordinate,
        still: stillValue,
        turn: anglePerUnit,
        slide: anglePerUnit === 0 ? lengthOf([x0, y0]) : 0,
        reach: anglePerUnit === 0 ? 0 : lengthOf([x - x0, y - y0]),
      };
    });
  return { radius: null, sides: [measure(side0, goal0), measure(side1, end0)] };
}

function evaluatePlanarChain(
  { goal0, end0, side0, side1 }: IPlanarChain,
  values: Float64Array,
): IRingView {
  const walk = (
    side: readonly IPlanarJoint[],
    tip0: RingPoint,
  ): {
    readonly tip: RingPoint;
    readonly pivotsX: Float64Array;
    readonly pivotsY: Float64Array;
  } => {
    const count: number = side.length;
    const pivotsX: Float64Array = new Float64Array(count);
    const pivotsY: Float64Array = new Float64Array(count);
    let c: number = 1;
    let s: number = 0;
    let tx: number = 0;
    let ty: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const { coordinate, stillValue, anglePerUnit, x0, y0 } = side[i]!;
      const dq: number = values[coordinate]! - stillValue;
      if (anglePerUnit === 0) {
        const sx: number = c * x0 - s * y0;
        const sy: number = s * x0 + c * y0;
        pivotsX[i] = sx;
        pivotsY[i] = sy;
        if (dq !== 0) {
          tx += dq * sx;
          ty += dq * sy;
        }
      } else {
        const px: number = c * x0 - s * y0 + tx;
        const py: number = s * x0 + c * y0 + ty;
        pivotsX[i] = px;
        pivotsY[i] = py;
        if (dq !== 0) {
          const theta: number = anglePerUnit * dq;
          const rc: number = AutoMovieGeometryMath.cos(theta);
          const rs: number = AutoMovieGeometryMath.sin(theta);
          const nc: number = rc * c - rs * s;
          const ns: number = rs * c + rc * s;
          const dx: number = tx - px;
          const dy: number = ty - py;
          tx = px + rc * dx - rs * dy;
          ty = py + rs * dx + rc * dy;
          c = nc;
          s = ns;
        }
      }
    }
    return {
      tip: [c * tip0[0] - s * tip0[1] + tx, s * tip0[0] + c * tip0[1] + ty],
      pivotsX,
      pivotsY,
    };
  };

  const walked0 = walk(side0, goal0);
  const walked1 = walk(side1, end0);
  const end: RingPoint = walked1.tip;
  const joints: IRingView.IJoint[] = new Array<IRingView.IJoint>(
    side0.length + side1.length,
  );
  let out: number = 0;
  for (let i: number = side0.length - 1; i >= 0; --i) {
    const { coordinate, anglePerUnit } = side0[i]!;
    const px: number = walked0.pivotsX[i]!;
    const py: number = walked0.pivotsY[i]!;
    joints[out++] = {
      coordinate,
      turn: -anglePerUnit,
      pivot: anglePerUnit === 0 ? [0, 0] : [px, py],
      shift: anglePerUnit === 0
        ? [-px, -py]
        : [anglePerUnit * (end[1] - py), -anglePerUnit * (end[0] - px)],
    };
  }
  for (let i: number = 0; i < side1.length; ++i) {
    const { coordinate, anglePerUnit } = side1[i]!;
    const px: number = walked1.pivotsX[i]!;
    const py: number = walked1.pivotsY[i]!;
    joints[out++] = {
      coordinate,
      turn: anglePerUnit,
      pivot: anglePerUnit === 0 ? [0, 0] : [px, py],
      shift: anglePerUnit === 0
        ? [px, py]
        : [-anglePerUnit * (end[1] - py), anglePerUnit * (end[0] - px)],
    };
  }
  return { goal: walked0.tip, end, joints };
}

/** Coordinates that carry one link and not the other, from the root on. */
function wayBeside(
  { links }: IAutoMovieResolvedRig,
  link: number,
  other: number,
): number[] {
  const shared: Set<number> = new Set();
  for (let at: number = other; at >= 0; at = links[at]!.parent) shared.add(at);
  const way: number[] = [];
  for (
    let at: number = link;
    at >= 0 && !shared.has(at);
    at = links[at]!.parent
  )
    for (let slot: number = links[at]!.count -
      1; slot >= 0; --slot)
      way.unshift(links[at]!.first + slot);
  return way;
}
