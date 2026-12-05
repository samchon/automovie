import type {
  IAutoMovieMotionInterval,
  IAutoMovieMotionLinearSpeedBound,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieResolveContactEvents,
  IAutoMovieResolveContactEventsContinuousInvalidTime,
  IAutoMovieResolveContactEventsPolynomialPath,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { addMotionKeyFractions, multiplyMotionKeyFractions, scaleMotionKeyFraction, compareMotionKeyFractions, divideMotionKeyFractions, MOTION_KEY_ONE, roundMotionKeyFraction, sqrtMotionKeyFraction, type IMotionKeyFraction, toMotionKeyFraction, MOTION_KEY_ZERO, makeMotionKeyFraction, subtractMotionKeyFractions, minMotionKeyFraction, maxMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { encloseUnitPolynomialRoots, binary64TimeGrid } from "../exact-polynomials/solveUnitPolynomialRoots";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import type { AutoMovieEngineMotionBound } from "../../geometry/AutoMovieEngineMotionBound";
import { vectorOverflows } from "../motion-validation/vectorOverflows";
import { admitMotionSpeedSpans } from "./admitMotionSpeedSpans";
import { prepareMotionTravel } from "./prepareMotionTravel";

/** Bind a sphere or capsule pair before binding its world paths. */
export function prepareRoundImpact(
  a: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule,
  b: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionBound.IImpactBinding>
  | IAutoMovieEngineRefusal<"pair"> {
  const first = prepareRoundShape(a, "a");
  if (!first.success) return first;
  const second = prepareRoundShape(b, "b");
  if (!second.success) return second;
  return { success: true, value: bindRoundShapes(first.value, second.value) };
}

/** Bind two admitted round shapes at common path and query stages. */
function bindRoundShapes(
  first: IRoundShape,
  second: IRoundShape,
): AutoMovieEngineMotionBound.IImpactBinding {
  const radius: Scalar = addMotionKeyFractions(first.radius, second.radius);
  const radiusSquare: Scalar = multiplyMotionKeyFractions(radius, radius);
  const inwardRadius: Scalar = scaleMotionKeyFraction(second.radius, -1n);
  const spheres: boolean = first.tip === undefined && second.tip === undefined;

  return {
    preparePaths(
      a: Path,
      b: Path,
    ):
      | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionBound.IImpact>
      | PathRefusal {
      const left = prepareCenter(a, first, "a");
      if (!left.success) return left;
      const right = prepareCenter(b, second, "b");
      if (!right.success) return right;
      const start: number = Math.max(
        left.value.interval.start,
        right.value.interval.start,
      );
      const end: number = Math.min(
        left.value.interval.end,
        right.value.interval.end,
      );
      const aPath = left.value;
      const bPath = right.value;
      if (
        spheres &&
        ((aPath.type === "rigid" && bPath.type === "polynomial-translation") ||
          (bPath.type === "rigid" && aPath.type === "polynomial-translation"))
      )
        return pathRefusal(
          aPath.type === "rigid" ? "a" : "b",
          0,
          "Pair a Hermite sphere path with a fixed-orientation translation.",
        );
      const analytic: boolean =
        spheres && aPath.type !== "rigid" && bPath.type !== "rigid";
      const affine: IAffineEntry | undefined =
        analytic && aPath.type === "affine" && bPath.type === "affine"
          ? prepareAffineEntry(aPath, bPath, start, end, radiusSquare)
          : undefined;
      const polynomial: readonly IPolynomialEntry[] =
        analytic &&
        aPath.type !== "rigid" &&
        bPath.type !== "rigid" &&
        (aPath.type === "polynomial-translation" ||
          bPath.type === "polynomial-translation")
          ? preparePolynomialEntries(aPath, bPath, start, end, radiusSquare)
          : [];
      const travel: AutoMovieEngineMotionBound.IPrepared | undefined =
        start < end && !analytic
          ? preparePairTravel(aPath, bPath, start, end)
          : undefined;
      function prepareRead(): (t: number) => IRoundState | undefined {
        if (spheres)
          return (t: number): IRoundState | undefined => {
            const a: Vector | undefined = aPath.at(t);
            const b: Vector | undefined = bPath.at(t);
            return a === undefined || b === undefined ? undefined : state(a, b);
          };
        const axisA: AxisReader = prepareAxis(aPath);
        const axisB: AxisReader = prepareAxis(bPath);
        return (t: number): IRoundState | undefined => {
          const a: IAxis | undefined = axisA(t);
          const b: IAxis | undefined = axisB(t);
          if (a === undefined || b === undefined) return undefined;
          return state(...closestAxisPoints(a, b));
        };
      }
      const read: ReturnType<typeof prepareRead> = prepareRead();

      function state(a: Vector, b: Vector): IRoundState {
        const delta: Vector = difference(b, a);
        const square: Scalar = dot(delta, delta);
        return {
          a,
          b,
          delta,
          square,
          sign: compareMotionKeyFractions(square, radiusSquare),
        };
      }

      function sampleAt(t: number, state: IRoundState): Sample {
        const separation: readonly [number, number] = gap(
          state,
          radius,
          radiusSquare,
        );
        const sample: Sample = {
          time: t,
          lower: separation[0],
          upper: separation[1],
        };
        if (state.square.numerator === 0n) return sample;
        if (state.sign === 0) {
          // At tangency the exact center distance is the sum of the radii.
          // Project before rounding so both surfaces share one contact point.
          const direction: Vector = scaleVector(
            state.delta,
            divideMotionKeyFractions(MOTION_KEY_ONE, radius),
          );
          const point: IAutoMovieVector3 = support(
            state.a,
            direction,
            first.radius,
          );
          return !vectorOverflows(point)
            ? {
                ...sample,
                witness: {
                  pointA: point,
                  pointB: { ...point },
                  normal: asVector(direction.map((x) => roundMotionKeyFraction(x))),
                },
              }
            : sample;
        }
        const normal: IAutoMovieVector3 = asVector(
          state.delta.map(
            (component: Scalar): number =>
              (component.numerator < 0n ? -1 : 1) *
              sqrtMotionKeyFraction(
                divideMotionKeyFractions(
                  multiplyMotionKeyFractions(component, component),
                  state.square,
                ),
                0,
              ),
          ),
        );
        // Each component of the support direction is rounded from the exact
        // ratio. Each surface coordinate then incurs at most that direction
        // rounding scaled by the sphere radius and one final coordinate rounding.
        const direction: Vector = vector(normal);
        const pointA: IAutoMovieVector3 = support(
          state.a,
          direction,
          first.radius,
        );
        const pointB: IAutoMovieVector3 = support(
          state.b,
          direction,
          inwardRadius,
        );
        return !vectorOverflows(pointA) && !vectorOverflows(pointB)
          ? { ...sample, witness: { pointA, pointB, normal } }
          : sample;
      }

      function hit(
        t: number,
        state: IRoundState,
        contact: Hit["contact"],
        bracket: IAutoMovieMotionInterval,
      ): Result {
        return {
          success: true,
          type: "hits",
          time: t,
          hits: [{ ...sampleAt(t, state), pair: 0, contact, bracket }],
        };
      }

      return {
        success: true,
        value: {
          sample(t: number): Sample | undefined {
            if (!(start <= t && t <= end)) return undefined;
            const state: IRoundState | undefined = read(t);
            return state === undefined ? undefined : sampleAt(t, state);
          },
          terminal(
            t: number,
          ): Result | IAutoMovieResolveContactEventsContinuousInvalidTime {
            // Exact rational arithmetic reads only finite seconds.
            if (Math.abs(t) === Infinity) return invalidTime(t);
            const window: IAutoMovieMotionInterval = { start: t, end: t };
            if (t < start || t > end) return unresolved(window, "coverage");
            const state: IRoundState | undefined = read(t);
            if (state === undefined) return unresolved(window, "resolution");
            if (state.sign > 0) return { success: true, type: "clear" };
            return hit(
              t,
              state,
              state.sign === 0 ? "terminal-touch" : "terminal-overlap",
              window,
            );
          },
          first(
            window: IAutoMovieMotionInterval,
            maximumBracket?: number,
          ): Result | IAutoMovieResolveContactEventsContinuousInvalidTime {
            const { start: from, end: to }: IAutoMovieMotionInterval = window;
            if (Math.abs(from) === Infinity || Math.abs(to) === Infinity || to < from)
              return invalidTime(window);
            if (
              maximumBracket !== undefined &&
              (maximumBracket <= 0 || maximumBracket === Infinity)
            )
              return {
                ...invalidTime(maximumBracket),
                axis: "maximumBracket",
                fix: "Supply a positive finite width in seconds.",
              };
            if (from === to) return { success: true, type: "clear" };
            if (from < start) return unresolved(window, "coverage");
            if (from > end) return unresolved(window, "coverage");
            const initial: IRoundState | undefined = read(from);
            if (initial === undefined) return unresolved(window, "resolution");
            if (initial.sign <= 0)
              return hit(
                from,
                initial,
                initial.sign === 0 ? "initial-touch" : "initial-overlap",
                { start: from, end: from },
              );
            if (analytic) {
              if (
                affine !== undefined &&
                affine.compare(from) < 0 &&
                affine.compare(to) > 0
              ) {
                const bracket: IAutoMovieMotionInterval = { ...affine.bracket };
                if (bracket.end < to) {
                  const upper: IRoundState = read(bracket.end)!;
                  if (upper.sign <= 0)
                    return hit(bracket.end, upper, affine.contact, bracket);
                }
                return hit(
                  bracket.start,
                  bracket.start === from ? initial : read(bracket.start)!,
                  affine.contact,
                  bracket,
                );
              }
              const root: IPolynomialEntry | undefined =
                polynomial[firstEndingAfter(polynomial, from)];
              if (root !== undefined && root.start < to) {
                const bracket: IAutoMovieMotionInterval = {
                  start: root.start,
                  end: root.end,
                };
                if (root.contact === "resolution")
                  return unresolved(bracket, "resolution");
                if (root.start === root.end)
                  return hit(root.end, read(root.end)!, root.contact, bracket);
                if (root.end < to) {
                  const upper: IRoundState = read(root.end)!;
                  if (upper.sign <= 0)
                    return hit(root.end, upper, root.contact, bracket);
                }
                return hit(
                  root.start,
                  root.start === from ? initial : read(root.start)!,
                  root.contact,
                  bracket,
                );
              }
              return to <= end
                ? { success: true, type: "clear" }
                : unresolved({ start: end, end: to }, "coverage");
            }
            const until: number = Math.min(to, end);
            const result: Result =
              maximumBracket === undefined
                ? advanceContact(
                    travel,
                    read,
                    hit,
                    initial,
                    radius,
                    radiusSquare,
                    from,
                    until,
                  )
                : encloseContact(
                    travel,
                    read,
                    hit,
                    initial,
                    radius,
                    radiusSquare,
                    { start: from, end: until },
                    maximumBracket,
                  );
            return result.type === "clear" && until < to
              ? unresolved({ start: until, end: to }, "coverage")
              : result;
          },
        },
      };
    },
  };
}
type Scalar = IMotionKeyFraction;
type Vector = readonly [Scalar, Scalar, Scalar];
type Cubic = readonly [Vector, Vector, Vector, Vector];
type Path = IAutoMovieResolveContactEvents.IContinuousPath;
type Result = IAutoMovieResolveContactEvents.IContinuousResult;
type Hit = IAutoMovieResolveContactEvents.IContinuousHit;
type Sample = IAutoMovieResolveContactEvents.IContinuousSample;
type AxisReader = (t: number) => IAxis | undefined;

type PathRefusal = IAutoMovieEngineRefusal<"coverage" | "path">;

interface ICenterPath {
  readonly interval: IAutoMovieMotionInterval;
  at(t: number): Vector | undefined;
  readonly axis?: AxisReader;
}

interface IAffineCenterPath extends ICenterPath {
  readonly type: "affine";
  readonly velocity: Vector;
}

interface IRigidCenterPath extends ICenterPath {
  readonly type: "rigid";
  readonly bounds: readonly IAutoMovieMotionLinearSpeedBound[];
}

interface IHermiteCell extends IAutoMovieMotionInterval {
  readonly epoch: Scalar;
  readonly duration: Scalar;
  readonly coefficients: Cubic;
}

interface IHermiteCenterPath extends ICenterPath {
  readonly type: "polynomial-translation";
  readonly cells: readonly IHermiteCell[];
}

type AnalyticCenterPath = IAffineCenterPath | IHermiteCenterPath;

interface IRoundShape {
  readonly offset: Vector;
  readonly tip?: Vector;
  readonly radius: Scalar;
}

interface IRoundState {
  readonly a: Vector;
  readonly b: Vector;
  readonly delta: Vector;
  readonly square: Scalar;
  readonly sign: number;
}

interface IAxis {
  readonly start: Vector;
  readonly end: Vector;
}

/** Place a capsule's axis in its parent before binding its path. */
function prepareRoundShape(
  shape: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule,
  name: "a" | "b",
):
  | IAutoMovieMotionPreparationSuccess<IRoundShape>
  | IAutoMovieEngineRefusal<"pair"> {
  function refuse(
    field: string,
    value: number,
    fix: string,
  ): IAutoMovieEngineRefusal<"pair"> {
    return {
      success: false,
      type: "pair",
      axis: `${name}.${field}`,
      value,
      feasible: null,
      fix,
    };
  }
  // Exact rational arithmetic reads only a finite radius.
  if (shape.radius <= 0 || shape.radius === Infinity)
    return refuse("radius", shape.radius, "Supply a finite positive radius.");
  // Exact rational arithmetic reads only finite coordinates.
  if (vectorOverflows(shape.transform.position))
    return refuse("transform.position", 0, "Supply a finite local centre.");
  const radius: Scalar = toMotionKeyFraction(shape.radius);
  if (shape.kind === "sphere" || shape.halfLength === 0)
    return {
      success: true,
      value: { offset: vector(shape.transform.position), radius },
    };
  if (shape.halfLength < 0 || shape.halfLength === Infinity)
    return refuse(
      "halfLength",
      shape.halfLength,
      "Supply a finite nonnegative half-length.",
    );

  const halfAxis: Vector = [
    MOTION_KEY_ZERO,
    toMotionKeyFraction(shape.halfLength),
    MOTION_KEY_ZERO,
  ];
  const tip: Vector | undefined = center(shape.transform, halfAxis);
  if (tip === undefined)
    return refuse(
      "transform.rotation",
      0,
      "Supply a finite nonzero capsule rotation.",
    );
  const offset: Vector = difference(
    scaleVector(vector(shape.transform.position), makeMotionKeyFraction(2n)),
    tip,
  );
  return { success: true, value: { offset, tip, radius } };
}

/** Read an axis, or the centre of a sphere as a zero-length axis. */
function prepareAxis(path: ICenterPath): AxisReader {
  return (
    path.axis ??
    ((t: number): IAxis | undefined => {
      const point: Vector | undefined = path.at(t);
      return point === undefined ? undefined : { start: point, end: point };
    })
  );
}

/** Keep the axis offset fixed for a path with no angular motion. */
function prepareTranslatedAxis(
  shape: IRoundShape,
  rotation: IAutoMovieQuaternion,
  at: ICenterPath["at"],
): AxisReader | undefined {
  if (shape.tip === undefined) return undefined;
  const direction: Vector = center(
    { position: { x: 0, y: 0, z: 0 }, rotation },
    difference(shape.tip, shape.offset),
  )!;
  return (t: number): IAxis | undefined => {
    const start: Vector | undefined = at(t);
    return start === undefined
      ? undefined
      : { start, end: addScaled(start, direction, MOTION_KEY_ONE) };
  };
}

function prepareCenter(
  path: Path,
  shape: IRoundShape,
  axis: string,
):
  | IAutoMovieMotionPreparationSuccess<AnalyticCenterPath | IRigidCenterPath>
  | PathRefusal {
  const { offset, tip }: IRoundShape = shape;
  if (path.type === "polynomial-translation")
    return prepareHermiteCenter(path, shape, axis);
  if (path.type === "rigid") {
    const coverage = admitMotionSpeedSpans(path.speed);
    if (!coverage.success)
      return { ...coverage, axis: `${axis}.${coverage.axis}` };
    const at: (t: number) => IAutoMovieRigidTransform = path.at;
    const readAxis: AxisReader | undefined =
      tip === undefined
        ? undefined
        : (t: number): IAxis | undefined => {
            const pose: IAutoMovieRigidTransform = at(t);
            const start: Vector | undefined = center(pose, offset);
            return start === undefined
              ? undefined
              : { start, end: center(pose, tip)! };
          };
    return {
      success: true,
      value: {
        type: "rigid",
        interval: coverage.value,
        bounds: path.speed,
        at(t: number): Vector | undefined {
          return center(at(t), offset);
        },
        ...(readAxis === undefined ? {} : { axis: readAxis }),
      },
    };
  }
  const { start, end }: IAutoMovieMotionInterval = path.interval;
  // Exact rational arithmetic reads only finite seconds.
  if (Math.abs(start) === Infinity || Math.abs(end) === Infinity || end < start)
    return pathRefusal(
      `${axis}.interval`,
      end,
      "Supply an ordered finite covered span.",
    );
  if (vectorOverflows(path.velocity))
    return pathRefusal(
      `${axis}.velocity`,
      Infinity,
      "Supply finite world velocities.",
    );
  const origin: Vector | undefined = center(path.origin, offset);
  if (origin === undefined)
    return pathRefusal(
      `${axis}.origin`,
      0,
      "Supply a finite rigid pose with a nonzero rotation.",
    );
  const velocity: Vector = vector(path.velocity);
  const moving: boolean = velocity.some(
    (v: Scalar): boolean => v.numerator !== 0n,
  );
  const epoch: Scalar = toMotionKeyFraction(start);
  const initial: Vector = origin;
  function at(t: number): Vector {
    if (!moving || t === start) return initial;
    return addScaled(initial, velocity, subtractMotionKeyFractions(toMotionKeyFraction(t), epoch));
  }
  const readAxis: AxisReader | undefined = prepareTranslatedAxis(
    shape,
    path.origin.rotation,
    at,
  );
  return {
    success: true,
    value: {
      type: "affine",
      interval: { start, end },
      velocity,
      at,
      ...(readAxis === undefined ? {} : { axis: readAxis }),
    },
  };
}

const ZERO_VECTOR: Vector = [MOTION_KEY_ZERO, MOTION_KEY_ZERO, MOTION_KEY_ZERO];

/** Binds the exact power form of the glTF cubic Hermite translation. */
function prepareHermiteCenter(
  path: IAutoMovieResolveContactEventsPolynomialPath,
  shape: IRoundShape,
  axis: string,
): IAutoMovieMotionPreparationSuccess<IHermiteCenterPath> | PathRefusal {
  const rotated: Vector | undefined = center(
    { position: { x: 0, y: 0, z: 0 }, rotation: path.rotation },
    shape.offset,
  );
  if (rotated === undefined)
    return pathRefusal(`${axis}.rotation`, 0, "Supply a finite nonzero rotation.");
  if (path.intervals.length === 0)
    return pathRefusal(
      `${axis}.intervals`,
      0,
      "Supply at least one Hermite cell.",
    );
  const cells: IHermiteCell[] = [];
  let previous: readonly number[] | undefined;
  function xyz(values: readonly number[]): boolean {
    return (
      values.length === 3 &&
      !values.some((value: number): boolean => Math.abs(value) === Infinity)
    );
  }
  for (const [index, interval] of path.intervals.entries()) {
    const {
      start,
      end,
      startState,
      endState,
      first,
      last,
    }: IAutoMovieMotionTrajectoryInterval = interval;
    const address: string = `${axis}.intervals[${index}]`;
    if (
      Math.abs(start) === Infinity ||
      Math.abs(end) === Infinity ||
      end <= start ||
      (index !== 0 && cells[index - 1]!.end !== start)
    )
      return pathRefusal(
        address,
        start,
        "Supply contiguous positive finite cells.",
      );
    if (![startState, endState, first, last].every(xyz))
      return pathRefusal(address, index, "Supply finite XYZ states and rates.");
    if (
      previous !== undefined &&
      !previous.every(
        (value: number, i: number): boolean => value === startState[i],
      )
    )
      return pathRefusal(
        address,
        start,
        "Match the shared translation at the knot.",
      );
    previous = endState;
    const p: Vector = vector(asVector(startState));
    const q: Vector = vector(asVector(endState));
    const epoch: Scalar = toMotionKeyFraction(start);
    const duration: Scalar = subtractMotionKeyFractions(toMotionKeyFraction(end), epoch);
    const v: Vector = scaleVector(vector(asVector(first)), duration);
    const w: Vector = scaleVector(vector(asVector(last)), duration);
    const displacement: Vector = difference(q, p);
    cells.push({
      start,
      end,
      epoch,
      duration,
      coefficients: [
        addScaled(p, rotated, MOTION_KEY_ONE),
        v,
        difference(
          scaleVector(displacement, makeMotionKeyFraction(3n)),
          addScaled(w, v, makeMotionKeyFraction(2n)),
        ),
        addScaled(addScaled(v, w, MOTION_KEY_ONE), displacement, makeMotionKeyFraction(-2n)),
      ],
    });
  }
  function at(t: number): Vector {
    const index: number = Math.min(
      cells.length - 1,
      firstEndingAfter(cells, t),
    );
    const cell: IHermiteCell = cells[index]!;
    return evaluateCubic(cell.coefficients, cellFraction(cell, toMotionKeyFraction(t)));
  }
  const readAxis: AxisReader | undefined = prepareTranslatedAxis(
    shape,
    path.rotation,
    at,
  );
  return {
    success: true,
    value: {
      type: "polynomial-translation",
      interval: { start: cells[0]!.start, end: cells.at(-1)!.end },
      cells,
      at,
      ...(readAxis === undefined ? {} : { axis: readAxis }),
    },
  };
}

function cellFraction(cell: IHermiteCell, time: Scalar): Scalar {
  return divideMotionKeyFractions(subtractMotionKeyFractions(time, cell.epoch), cell.duration);
}

function evaluateCubic([a, b, c, d]: Cubic, u: Scalar): Vector {
  return addScaled(a, addScaled(b, addScaled(c, d, u), u), u);
}

function scaleVector(v: Vector, s: Scalar): Vector {
  return [
    multiplyMotionKeyFractions(v[0], s),
    multiplyMotionKeyFractions(v[1], s),
    multiplyMotionKeyFractions(v[2], s),
  ];
}

/** Finds the right owner of a knot or the first possible root after it. */
function firstEndingAfter(
  spans: readonly IAutoMovieMotionInterval[],
  t: number,
): number {
  let lo: number = 0;
  let hi: number = spans.length;
  while (lo < hi) {
    const mid: number = lo + Math.floor((hi - lo) / 2);
    if (spans[mid]!.end <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Expresses a prepared centre on a merged cell's unit fraction. */
function restrictCenter(
  path: AnalyticCenterPath,
  cell: IHermiteCell | undefined,
  start: number,
  epoch: Scalar,
  duration: Scalar,
): Cubic {
  if (path.type === "affine")
    return [
      path.at(start)!,
      scaleVector(path.velocity, duration),
      ZERO_VECTOR,
      ZERO_VECTOR,
    ];
  const source: IHermiteCell = cell!;
  if (source.start === start && compareMotionKeyFractions(source.duration, duration) === 0)
    return source.coefficients;
  // Substitute u = shift + scale * v in the prepared power form.
  const u: Scalar = cellFraction(source, epoch);
  const s: Scalar = divideMotionKeyFractions(duration, source.duration);
  const s2: Scalar = multiplyMotionKeyFractions(s, s);
  const [, b, c, d]: Cubic = source.coefficients;
  const shiftedC: Vector = addScaled(c, d, scaleMotionKeyFraction(u, 3n));
  const shiftedB: Vector = addScaled(
    b,
    addScaled(scaleVector(c, makeMotionKeyFraction(2n)), d, scaleMotionKeyFraction(u, 3n)),
    u,
  );
  return [
    evaluateCubic(source.coefficients, u),
    scaleVector(shiftedB, s),
    scaleVector(shiftedC, s2),
    scaleVector(d, multiplyMotionKeyFractions(s2, s)),
  ];
}

interface IPolynomialEntry extends IAutoMovieMotionInterval {
  readonly contact: "crossing" | "tangent" | "touch" | "resolution";
}

/** Certifies the zero set of the relative Hermite sphere gap at path bind. */
function preparePolynomialEntries(
  a: AnalyticCenterPath,
  b: AnalyticCenterPath,
  start: number,
  end: number,
  radiusSquare: Scalar,
): readonly IPolynomialEntry[] {
  if (start >= end) return [];
  const left: readonly IHermiteCell[] =
    a.type === "polynomial-translation" ? a.cells : [];
  const right: readonly IHermiteCell[] =
    b.type === "polynomial-translation" ? b.cells : [];
  let i: number = firstEndingAfter(left, start);
  let j: number = firstEndingAfter(right, start);
  const entries: IPolynomialEntry[] = [];
  function contact(after: number): IPolynomialEntry["contact"] {
    return after < 0 ? "crossing" : after > 0 ? "tangent" : "touch";
  }
  for (let from: number = start; from < end; ) {
    const to: number = Math.min(left[i]?.end ?? end, right[j]?.end ?? end, end);
    const epoch: Scalar = toMotionKeyFraction(from);
    const duration: Scalar = subtractMotionKeyFractions(toMotionKeyFraction(to), epoch);
    const p: Cubic = restrictCenter(a, left[i], from, epoch, duration);
    const q: Cubic = restrictCenter(b, right[j], from, epoch, duration);
    const delta: readonly Vector[] = q.map((v: Vector, k: number): Vector =>
      difference(v, p[k]!),
    );
    const squaredGap: Scalar[] = new Array<Scalar>(7).fill(MOTION_KEY_ZERO);
    squaredGap[0] = scaleMotionKeyFraction(radiusSquare, -1n);
    for (const [m, v] of delta.entries())
      for (let n: number = m; n < delta.length; ++n) {
        const term: Scalar = dot(v, delta[n]!);
        squaredGap[m + n] = addMotionKeyFractions(
          squaredGap[m + n]!,
          m === n ? term : scaleMotionKeyFraction(term, 2n),
        );
      }
    const roots = encloseUnitPolynomialRoots(
      squaredGap,
      from,
      to,
      epoch,
      duration,
    );
    // The right cell owns a shared knot, including a sustained zero cell.
    if (roots.atStart === 0)
      entries.push({
        start: from,
        end: from,
        contact: contact(roots.afterStart),
      });
    for (const root of roots.interior)
      entries.push({
        start: root.start,
        end: root.end,
        contact: root.count === 1 ? contact(root.after) : "resolution",
      });
    if (to === end && roots.atEnd === 0)
      entries.push({ start: to, end: to, contact: "touch" });
    if (left[i]?.end === to) ++i;
    if (right[j]?.end === to) ++j;
    from = to;
  }
  return entries;
}

function pathRefusal(axis: string, value: number, fix: string): PathRefusal {
  return { success: false, type: "path", axis, value, feasible: null, fix };
}

function invalidTime(
  value: number | IAutoMovieMotionInterval,
): IAutoMovieResolveContactEventsContinuousInvalidTime {
  return {
    success: false,
    type: "times",
    axis: "time",
    value: typeof value === "number" ? value : { ...value },
    feasible: null,
    fix: "Supply finite seconds in ascending order.",
  };
}

function unresolved(
  window: IAutoMovieMotionInterval,
  reason: IAutoMovieResolveContactEvents.IContinuousIssue["reason"],
): Result {
  return {
    success: false,
    type: "unresolved",
    issues: [{ pair: 0, window: { ...window }, reason }],
  };
}

function center(
  pose: IAutoMovieRigidTransform,
  offset: Vector,
): Vector | undefined {
  const q: IAutoMovieQuaternion = pose.rotation;
  if (vectorOverflows(pose.position) || vectorOverflows(q) || Math.abs(q.w) === Infinity)
    return undefined;
  const u: Vector = vector(q);
  const w: Scalar = toMotionKeyFraction(q.w);
  const uu: Scalar = dot(u, u);
  const ww: Scalar = multiplyMotionKeyFractions(w, w);
  const norm: Scalar = addMotionKeyFractions(uu, ww);
  if (norm.numerator === 0n) return undefined;
  if (offset.every((p: Scalar): boolean => p.numerator === 0n))
    return vector(pose.position);
  // Expand q * (0,p) * conjugate(q) / dot(q,q) to keep the represented
  // orientation and authored local offset exact through center construction.
  const radial: Scalar = divideMotionKeyFractions(subtractMotionKeyFractions(ww, uu), norm);
  const parallel: Scalar = divideMotionKeyFractions(scaleMotionKeyFraction(dot(u, offset), 2n), norm);
  const perpendicular: Scalar = divideMotionKeyFractions(scaleMotionKeyFraction(w, 2n), norm);
  return addScaled(
    addScaled(addScaled(vector(pose.position), offset, radial), u, parallel),
    cross(u, offset),
    perpendicular,
  );
}

function vector(p: IAutoMovieVector3): Vector {
  return [toMotionKeyFraction(p.x), toMotionKeyFraction(p.y), toMotionKeyFraction(p.z)];
}

function asVector(v: readonly number[]): IAutoMovieVector3 {
  return { x: v[0]!, y: v[1]!, z: v[2]! };
}

function difference(a: Vector, b: Vector): Vector {
  return [
    subtractMotionKeyFractions(a[0], b[0]),
    subtractMotionKeyFractions(a[1], b[1]),
    subtractMotionKeyFractions(a[2], b[2]),
  ];
}

function addScaled(a: Vector, b: Vector, s: Scalar): Vector {
  return [
    addMotionKeyFractions(a[0], multiplyMotionKeyFractions(b[0], s)),
    addMotionKeyFractions(a[1], multiplyMotionKeyFractions(b[1], s)),
    addMotionKeyFractions(a[2], multiplyMotionKeyFractions(b[2], s)),
  ];
}

function dot(a: Vector, b: Vector): Scalar {
  return addMotionKeyFractions(
    addMotionKeyFractions(multiplyMotionKeyFractions(a[0], b[0]), multiplyMotionKeyFractions(a[1], b[1])),
    multiplyMotionKeyFractions(a[2], b[2]),
  );
}

function cross(a: Vector, b: Vector): Vector {
  return [
    subtractMotionKeyFractions(multiplyMotionKeyFractions(a[1], b[2]), multiplyMotionKeyFractions(a[2], b[1])),
    subtractMotionKeyFractions(multiplyMotionKeyFractions(a[2], b[0]), multiplyMotionKeyFractions(a[0], b[2])),
    subtractMotionKeyFractions(multiplyMotionKeyFractions(a[0], b[1]), multiplyMotionKeyFractions(a[1], b[0])),
  ];
}

/** Find the closest points of two capsule axes, including point axes. */
function closestAxisPoints(a: IAxis, b: IAxis): readonly [Vector, Vector] {
  // FCL's closestPtSegmentSegment uses Ericson's bounded segment minimizer.
  // Use its exact determinant and end tests instead of rounding an axis away.
  // https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/narrowphase/detail/primitive_shape_algorithm/capsule_capsule-inl.h#L79-L155
  const left: Vector = difference(a.end, a.start);
  const right: Vector = difference(b.end, b.start);
  const between: Vector = difference(a.start, b.start);
  const sizeA: Scalar = dot(left, left);
  const sizeB: Scalar = dot(right, right);
  const fromB: Scalar = dot(right, between);
  if (sizeA.numerator === 0n)
    return [
      a.start,
      sizeB.numerator === 0n
        ? b.start
        : addScaled(b.start, right, unit(divideMotionKeyFractions(fromB, sizeB))),
    ];
  const fromA: Scalar = dot(left, between);
  const oppositeA: Scalar = scaleMotionKeyFraction(fromA, -1n);
  if (sizeB.numerator === 0n)
    return [
      addScaled(a.start, left, unit(divideMotionKeyFractions(oppositeA, sizeA))),
      b.start,
    ];

  const coupling: Scalar = dot(left, right);
  const determinant: Scalar = subtractMotionKeyFractions(
    multiplyMotionKeyFractions(sizeA, sizeB),
    multiplyMotionKeyFractions(coupling, coupling),
  );
  let u: Scalar =
    determinant.numerator === 0n
      ? MOTION_KEY_ZERO
      : unit(
          divideMotionKeyFractions(
            subtractMotionKeyFractions(
              multiplyMotionKeyFractions(coupling, fromB),
              multiplyMotionKeyFractions(fromA, sizeB),
            ),
            determinant,
          ),
        );
  let v: Scalar = divideMotionKeyFractions(
    addMotionKeyFractions(multiplyMotionKeyFractions(coupling, u), fromB),
    sizeB,
  );
  if (v.numerator < 0n || v.numerator > v.denominator) {
    v = unit(v);
    u = unit(
      divideMotionKeyFractions(subtractMotionKeyFractions(multiplyMotionKeyFractions(coupling, v), fromA), sizeA),
    );
  }
  return [addScaled(a.start, left, u), addScaled(b.start, right, v)];
}

/** Clamp a line parameter to the closed segment. */
function unit(value: Scalar): Scalar {
  return minMotionKeyFraction(MOTION_KEY_ONE, maxMotionKeyFraction(MOTION_KEY_ZERO, value));
}

function support(
  center: Vector,
  normal: Vector,
  radius: Scalar,
): IAutoMovieVector3 {
  return asVector(
    addScaled(center, normal, radius).map((p: Scalar): number =>
      roundMotionKeyFraction(p),
    ),
  );
}

/** Encloses separation from the exact squared distance between axes. */
function gap(
  state: IRoundState,
  radius: Scalar,
  radiusSquare: Scalar,
): readonly [number, number] {
  if (state.sign === 0) return [0, 0];
  const normLower: number = sqrtMotionKeyFraction(state.square, -1);
  const normUpper: number = sqrtMotionKeyFraction(state.square, 1);
  const lo: number = roundMotionKeyFraction(
    subtractMotionKeyFractions(toMotionKeyFraction(normLower), radius),
    -1,
  );
  const hi: number =
    normUpper === Infinity
      ? Infinity
      : roundMotionKeyFraction(subtractMotionKeyFractions(toMotionKeyFraction(normUpper), radius), 1);
  if (lo > 0 || hi < 0 || normUpper === Infinity) return [lo, hi];

  // Rationalize the difference when the rounded norm conceals its sign.
  const numerator: Scalar = subtractMotionKeyFractions(state.square, radiusSquare);
  const denominatorLower: Scalar = addMotionKeyFractions(toMotionKeyFraction(normLower), radius);
  const denominatorUpper: Scalar = addMotionKeyFractions(toMotionKeyFraction(normUpper), radius);
  return [
    roundMotionKeyFraction(
      divideMotionKeyFractions(
        numerator,
        state.sign > 0 ? denominatorUpper : denominatorLower,
      ),
      -1,
    ),
    roundMotionKeyFraction(
      divideMotionKeyFractions(
        numerator,
        state.sign > 0 ? denominatorLower : denominatorUpper,
      ),
      1,
    ),
  ];
}

interface IAffineEntry {
  readonly bracket: IAutoMovieMotionInterval;
  readonly contact: "crossing" | "tangent" | "touch";
  compare(t: number): number;
}

/** The Jolt sphere cast with exact discriminant, order and endpoint signs. */
function prepareAffineEntry(
  a: IAffineCenterPath,
  b: IAffineCenterPath,
  start: number,
  end: number,
  radiusSquare: Scalar,
): IAffineEntry | undefined {
  if (start >= end) return undefined;
  // Jolt Physics, MIT, Copyright 2021 Jorrit Rouwe, 7f019b736a52,
  // Jolt/Geometry/RaySphere.h. The relative ray meets the radius-sum sphere.
  const delta: Vector = difference(b.at(start)!, a.at(start)!);
  const velocity: Vector = difference(b.velocity, a.velocity);
  const aa: Scalar = dot(velocity, velocity);
  const bb: Scalar = scaleMotionKeyFraction(dot(delta, velocity), 2n);
  const cc: Scalar = subtractMotionKeyFractions(dot(delta, delta), radiusSquare);
  if (aa.numerator === 0n || bb.numerator >= 0n || cc.numerator <= 0n)
    return undefined;
  const bbSquare: Scalar = multiplyMotionKeyFractions(bb, bb);
  const discriminant: Scalar = subtractMotionKeyFractions(
    bbSquare,
    scaleMotionKeyFraction(multiplyMotionKeyFractions(aa, cc), 4n),
  );
  if (discriminant.numerator < 0n) return undefined;
  const epoch: Scalar = toMotionKeyFraction(start);
  const vertex: Scalar = divideMotionKeyFractions(bb, scaleMotionKeyFraction(aa, -2n));
  if (discriminant.numerator === 0n) {
    const root: Scalar = addMotionKeyFractions(epoch, vertex);
    const order: number = compareMotionKeyFractions(root, toMotionKeyFraction(end));
    if (order > 0) return undefined;
    return {
      bracket: { start: roundMotionKeyFraction(root, -1), end: roundMotionKeyFraction(root, 1) },
      contact: order === 0 ? "touch" : "tangent",
      compare: (t: number): number => compareMotionKeyFractions(toMotionKeyFraction(t), root),
    };
  }
  function compare(t: number): number {
    const u: Scalar = subtractMotionKeyFractions(toMotionKeyFraction(t), epoch);
    if (compareMotionKeyFractions(u, vertex) >= 0) return 1;
    const value: Scalar = addMotionKeyFractions(
      cc,
      multiplyMotionKeyFractions(u, addMotionKeyFractions(bb, multiplyMotionKeyFractions(aa, u))),
    );
    return value.numerator > 0n ? -1 : value.numerator < 0n ? 1 : 0;
  }
  const order: number = compare(end);
  if (order < 0) return undefined;
  // Jolt's stable quadratic root c/q, expressed with a bounded radical.
  const radical: Scalar = divideMotionKeyFractions(discriminant, bbSquare);
  const base: Scalar = divideMotionKeyFractions(scaleMotionKeyFraction(cc, -2n), bb);
  function bound(direction: -1 | 1): number {
    const sqrt: Scalar = toMotionKeyFraction(
      sqrtMotionKeyFraction(radical, direction === -1 ? 1 : -1),
    );
    return roundMotionKeyFraction(
      addMotionKeyFractions(epoch, divideMotionKeyFractions(base, addMotionKeyFractions(MOTION_KEY_ONE, sqrt))),
      direction,
    );
  }
  const bracket: IAutoMovieMotionInterval = encloseRoot(
    Math.max(start, bound(-1)),
    Math.min(end, bound(1)),
    compare,
  );
  return { bracket, contact: order === 0 ? "touch" : "crossing", compare };
}

/** Bisects the ordered binary64 grid as AutoMovieEngineCanonicalBoundary64 does. */
function encloseRoot(
  start: number,
  end: number,
  compare: (t: number) => number,
): IAutoMovieMotionInterval {
  if (compare(start) === 0) return { start, end: start };
  if (compare(end) === 0) return { start: end, end };
  const grid = binary64TimeGrid();
  let low: bigint = grid.index(start);
  let high: bigint = grid.index(end);
  while (high - low > 1n) {
    const middle: bigint = (high + low) >> 1n;
    const t: number = grid.time(middle);
    const sign: number = compare(t);
    if (sign === 0) return { start: t, end: t };
    if (sign < 0) {
      low = middle;
      start = t;
    } else {
      high = middle;
      end = t;
    }
  }
  return { start, end };
}

/** Binds the sum of the two material certificates over their common spans. */
function preparePairTravel(
  a: AnalyticCenterPath | IRigidCenterPath,
  b: AnalyticCenterPath | IRigidCenterPath,
  start: number,
  end: number,
): AutoMovieEngineMotionBound.IPrepared | undefined {
  if (a.type === "affine" && b.type === "affine") {
    const velocity: Vector = difference(b.velocity, a.velocity);
    const travel = prepareMotionTravel([
      { start, end, speed: sqrtMotionKeyFraction(dot(velocity, velocity), 1) },
    ]);
    return travel.success ? travel.value : undefined;
  }
  function spans(
    path: AnalyticCenterPath | IRigidCenterPath,
  ): readonly IAutoMovieMotionLinearSpeedBound[] {
    if (path.type === "rigid") return path.bounds;
    if (path.type === "polynomial-translation")
      return path.cells.map(
        (cell: IHermiteCell): IAutoMovieMotionLinearSpeedBound => ({
          start: cell.start,
          end: cell.end,
          speed: cellSpeed(cell),
        }),
      );
    return [
      { start, end, speed: sqrtMotionKeyFraction(dot(path.velocity, path.velocity), 1) },
    ];
  }
  const left: readonly IAutoMovieMotionLinearSpeedBound[] = spans(a);
  const right: readonly IAutoMovieMotionLinearSpeedBound[] = spans(b);
  const bounds: IAutoMovieMotionLinearSpeedBound[] = [];
  let i: number = 0;
  let j: number = 0;
  let from: number = start;
  while (from < end) {
    while (left[i]!.end <= from) ++i;
    while (right[j]!.end <= from) ++j;
    const x: IAutoMovieMotionLinearSpeedBound = left[i]!;
    const y: IAutoMovieMotionLinearSpeedBound = right[j]!;
    if (x.speed === Infinity || y.speed === Infinity) return undefined;
    const to: number = Math.min(x.end, y.end, end);
    const speed: number = roundMotionKeyFraction(
      addMotionKeyFractions(toMotionKeyFraction(x.speed), toMotionKeyFraction(y.speed)),
      1,
    );
    bounds.push({ start: from, end: to, speed });
    from = to;
  }
  const travel = prepareMotionTravel(bounds);
  return travel.success ? travel.value : undefined;
}

/** Bound the three quadratic Bezier velocity controls of a Hermite cell. */
function cellSpeed(cell: IHermiteCell): number {
  // The velocity control vectors are B, B + C, and B + 2C + 3D on
  // the unit cell. The fixed pose orientation makes this a material bound.
  const [, first, quadratic, cubic]: Cubic = cell.coefficients;
  const middle: Vector = addScaled(first, quadratic, MOTION_KEY_ONE);
  const last: Vector = addScaled(
    addScaled(middle, quadratic, MOTION_KEY_ONE),
    cubic,
    makeMotionKeyFraction(3n),
  );
  return sqrtMotionKeyFraction(
    divideMotionKeyFractions(
      maxMotionKeyFraction(
        dot(first, first),
        maxMotionKeyFraction(dot(middle, middle), dot(last, last)),
      ),
      multiplyMotionKeyFractions(cell.duration, cell.duration),
    ),
    1,
  );
}

/** Advance covered samples under the FCL travel inequality. */
function advanceContact(
  travel: AutoMovieEngineMotionBound.IPrepared | undefined,
  read: (t: number) => IRoundState | undefined,
  hit: (
    t: number,
    state: IRoundState,
    contact: Hit["contact"],
    bracket: IAutoMovieMotionInterval,
  ) => Result,
  initial: IRoundState,
  radius: Scalar,
  radiusSquare: Scalar,
  start: number,
  end: number,
): Result {
  if (start === end) return { success: true, type: "clear" };
  const interval: IAutoMovieMotionInterval = { start, end };
  if (travel === undefined) return unresolved(interval, "resolution");
  const window = travel.prepareWindow(interval);
  if (!window.success) return unresolved(interval, "coverage");
  let t: number = start;
  let state: IRoundState = initial;
  for (let evaluations: number = 1; ; ++evaluations) {
    if (state.sign === 0) return hit(t, state, "touch", { start: t, end: t });
    if (window.value.speed === 0) return { success: true, type: "clear" };
    const lower: number = gap(state, radius, radiusSquare)[0];
    if (lower <= 0) return unresolved({ start: t, end }, "resolution");
    const step: number | undefined = window.value.advance(t, lower);
    if (step === Infinity || step === end)
      return { success: true, type: "clear" };
    if (step === undefined) return unresolved({ start: t, end }, "resolution");
    if (evaluations === 64) return unresolved({ start: step, end }, "budget");
    const following: IRoundState | undefined = read(step);
    if (following === undefined || following.sign < 0)
      return unresolved({ start: t, end }, "resolution");
    t = step;
    state = following;
  }
}

interface IContactProbe {
  readonly time: number;
  readonly state: IRoundState;
  readonly lower: number;
}

interface IContactCell {
  readonly first: IContactProbe;
  readonly end: number;
  readonly last: IContactProbe | undefined;
}

/**
 * Bisect in chronological order at each level, as in Wang et al. (2021),
 * Algorithm 1. The inclusion test here uses the admitted material travel
 * instead of triangle-coordinate intervals. A surviving cell is only a
 * possibility. A sampled contact is required in addition to the enclosure.
 * https://cims.nyu.edu/gcl/papers/2021-CCD.pdf
 */
function encloseContact(
  travel: AutoMovieEngineMotionBound.IPrepared | undefined,
  read: (t: number) => IRoundState | undefined,
  hit: (
    t: number,
    state: IRoundState,
    contact: Hit["contact"],
    bracket: IAutoMovieMotionInterval,
  ) => Result,
  initial: IRoundState,
  radius: Scalar,
  radiusSquare: Scalar,
  interval: IAutoMovieMotionInterval,
  maximumBracket: number,
): Result {
  const { start, end }: IAutoMovieMotionInterval = interval;
  if (start === end) return { success: true, type: "clear" };
  if (travel === undefined) return unresolved(interval, "resolution");
  const window = travel.prepareWindow(interval);
  if (!window.success) return unresolved(interval, "coverage");
  const bound: AutoMovieEngineMotionBound.IWindow = window.value;
  if (bound.speed === 0) return { success: true, type: "clear" };
  const width: Scalar = toMotionKeyFraction(maximumBracket);
  let evaluations: number = 1;
  let atomic: number = Infinity;
  let witness: IContactProbe | undefined;
  let cells: IContactCell[] = [
    { first: probe(start, initial), end, last: undefined },
  ];

  while (cells.length !== 0) {
    const next: IContactCell[] = [];
    for (const cell of cells) {
      const from: number = cell.first.time;
      if (witness !== undefined && from >= witness.time) break;
      if (clear(cell)) continue;
      const middle: number = from + (cell.end - from) / 2;
      if (middle <= from || middle >= cell.end) {
        atomic = Math.min(atomic, from);
        continue;
      }
      const pending: number = Math.min(atomic, next[0]?.first.time ?? from);
      if (evaluations === ENCLOSURE_READS)
        return (
          enclosed(pending) ??
          unresolved({ start: pending, end: witness?.time ?? end }, "budget")
        );
      const state: IRoundState | undefined = read(middle);
      ++evaluations;
      if (state === undefined)
        return unresolved(
          { start: pending, end: witness?.time ?? end },
          "resolution",
        );
      const sample: IContactProbe = probe(middle, state);
      if (state.sign <= 0 && (witness === undefined || middle < witness.time))
        witness = sample;
      next.push({ first: cell.first, end: middle, last: sample });
      if (witness === undefined || middle < witness.time)
        next.push({ first: sample, end: cell.end, last: cell.last });
    }
    const result: Result | undefined = enclosed(
      next[0]?.first.time ?? Infinity,
    );
    if (result !== undefined) return result;
    cells = next;
  }
  return atomic === Infinity
    ? { success: true, type: "clear" }
    : unresolved({ start: atomic, end: witness?.time ?? end }, "resolution");

  function probe(time: number, state: IRoundState): IContactProbe {
    return {
      time,
      state,
      lower: state.sign > 0 ? gap(state, radius, radiusSquare)[0] : 0,
    };
  }

  function clear(cell: IContactCell): boolean {
    const left: number = cell.first.lower;
    const right: number = cell.last?.lower ?? 0;
    const limit: number = bound.travel(cell.first.time, cell.end)!;
    if (left > limit || right > limit) return true;
    // An interior contact would require spending both endpoint gaps, one on
    // each side of that second. Compare their exact sum to the upper travel.
    if (
      left > 0 &&
      right > 0 &&
      limit !== Infinity &&
      compareMotionKeyFractions(
        addMotionKeyFractions(toMotionKeyFraction(left), toMotionKeyFraction(right)),
        toMotionKeyFraction(limit),
      ) > 0
    )
      return true;
    // A positive gap exhausted for the first time at the closing endpoint
    // proves clearance on the open span. `advance` handles a zero-speed tail.
    return (
      left > 0 &&
      left === limit &&
      (bound.advance(cell.first.time, left) ?? -Infinity) >= cell.end
    );
  }

  function enclosed(pending: number): Result | undefined {
    if (witness === undefined) return undefined;
    const first: number = Math.min(atomic, pending, witness.time);
    const span: Scalar = subtractMotionKeyFractions(
      toMotionKeyFraction(witness.time),
      toMotionKeyFraction(first),
    );
    return compareMotionKeyFractions(span, width) <= 0
      ? hit(
          witness.time,
          witness.state,
          witness.state.sign === 0 ? "touch" : "crossing",
          { start: first, end: witness.time },
        )
      : undefined;
  }
}

/** Bounds the pose reads of one opt-in rigid enclosure, including the opening. */
const ENCLOSURE_READS: number = 256;
