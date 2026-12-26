import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometrySolidTraceSolve } from "../../geometry/solid/AutoMovieGeometrySolidTraceSolve";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { AutoMovieSolidChartVector4 } from "../../geometry/solid/AutoMovieSolidChartVector4";
import type { IAutoMovieSolidAtlas } from "../../geometry/solid/IAutoMovieSolidAtlas";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { IAutoMovieSolidTraceLaw } from "../../geometry/solid/IAutoMovieSolidTraceLaw";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidTraceOperations from "../../operations/AutoMovieGeometrySolidTraceOperations";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import type { ISolidIntersectionWalk } from "./ISolidIntersectionWalk";
import type { ISolidIntersectionWalkAdaptiveWalk } from "./ISolidIntersectionWalkAdaptiveWalk";
import { SOLID_INTERSECTION_WALK_CLOSING } from "./SOLID_INTERSECTION_WALK_CLOSING";
import { SOLID_TRACE_SOLVE_HALVINGS } from "./SOLID_TRACE_SOLVE_HALVINGS";
import { formatSolidTraceFailure } from "./formatSolidTraceFailure";
import { recordSolidTraceFailure } from "./recordSolidTraceFailure";
import { solidDomainJet1 } from "./solidDomainJet1";
import { solidTraceLawArc } from "./solidTraceLawArc";
import { solidTraceSolveSolve } from "./solidTraceSolveSolve";
import { hypotBinary64 } from "../binary64/binary64Operations";

const mapGeometryFailureReason = AutoMovieGeometryResultOperations.mapGeometryFailureReason;
const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const solidDomainJet = AutoMovieGeometrySolidTraceOperations.solidDomainJet;

export function solidIntersectionWalkCreate(
  part: IAutoMovieSolidSurface,
  host: IAutoMovieSolidAtlas,
  input: IAutoMovieSolidIntersection.IInput,
  count: number,
  tolerance: number,
  walkSteps: number,
  walkPoints: number,
): IAutoMovieResult<ISolidIntersectionWalk.IWalk, IAutoMovieGeometryError, null> {
  /*
   * Tangent of the curve, square to both normals and turned to the side of
   * `along`.
   */
  function tangent(
    p: IAutoMovieSolidIntersection.IPoint,
    along: AutoMovieVector3Tuple | null,
    observation?: AutoMovieGeometrySolidTraceSolve.IObservation,
  ): AutoMovieVector3Tuple | null {
    if (observation === undefined) {
      const a1: ISolidSurfaceJet1 | null = solidDomainJet1(
        part,
        p.s,
        p.phi,
      ).value;
      const b1: ISolidSurfaceJet1 | null = solidDomainJet1(
        host.faces[p.face]!,
        p.y,
        p.theta,
      ).value;
      if (a1 === null || b1 === null) return null;
      const na0: number = a1.u[1] * a1.v[2] - a1.u[2] * a1.v[1];
      const na1: number = a1.u[2] * a1.v[0] - a1.u[0] * a1.v[2];
      const na2: number = a1.u[0] * a1.v[1] - a1.u[1] * a1.v[0];
      const nb0: number = b1.u[1] * b1.v[2] - b1.u[2] * b1.v[1];
      const nb1: number = b1.u[2] * b1.v[0] - b1.u[0] * b1.v[2];
      const nb2: number = b1.u[0] * b1.v[1] - b1.u[1] * b1.v[0];
      const cx: number = na1 * nb2 - na2 * nb1;
      const cy: number = na2 * nb0 - na0 * nb2;
      const cz: number = na0 * nb1 - na1 * nb0;
      const len: number = hypotBinary64(cx, cy, cz);
      if (len <= 0) return null;
      let tx: number = cx / len;
      let ty: number = cy / len;
      let tz: number = cz / len;
      if (along !== null && tx * along[0] + ty * along[1] + tz * along[2] < 0) {
        tx = -tx;
        ty = -ty;
        tz = -tz;
      }
      return [tx, ty, tz];
    }
    /*
     * Part partials at this accepted preimage.
     */
    const a: IAutoMovieSolidSurface.IJet | null = solidDomainJet(
      part,
      p.s,
      p.phi,
    ).value;

    /*
     * Current host-face partials at the same meeting.
     */
    const b: IAutoMovieSolidSurface.IJet | null = solidDomainJet(
      host.faces[p.face]!,
      p.y,
      p.theta,
    ).value;
    if (a === null || b === null)
      return recordSolidTraceFailure(
        observation,
        a === null ? "part-jet-unavailable" : "host-jet-unavailable",
        [p.s, p.phi, p.y, p.theta],
        p.face,
        { part: a, host: b },
      );

    /*
     * Unit tangent, absent where the two surfaces touch.
     */
    const t: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
      AutoMovieGeometrySolidVector.cross(
        AutoMovieGeometrySolidVector.cross(a.u, a.v),
        AutoMovieGeometrySolidVector.cross(b.u, b.v),
      ),
    );
    if (t === null)
      return recordSolidTraceFailure(
        observation,
        "singular-tangent",
        [p.s, p.phi, p.y, p.theta],
        p.face,
        { part: a, host: b },
      );
    return along !== null && AutoMovieGeometrySolidVector.dot(t, along) < 0
      ? AutoMovieGeometrySolidVector.scale(t, -1)
      : t;
  }

  /*
   * Law of the plane through `c` square to `m`, on which a step is corrected.
   */
  function across(
    c: AutoMovieVector3Tuple,
    m: AutoMovieVector3Tuple,
  ): IAutoMovieSolidTraceLaw.ILaw {
    const cx: number = c[0];
    const cy: number = c[1];
    const cz: number = c[2];
    const mx: number = m[0];
    const my: number = m[1];
    const mz: number = m[2];
    const gradTuple: [AutoMovieVector3Tuple, number] = [m, 0];
    return {
      g: (p: AutoMovieVector3Tuple): number =>
        (p[0] - cx) * mx + (p[1] - cy) * my + (p[2] - cz) * mz,
      grad: (): [AutoMovieVector3Tuple, number] => gradTuple,
      gt: (): number => 0,
      extra: (): number => 0,
      angle: (): number => 0,
    };
  }

  // The seed refined on the plane through it square to the curve.

  /*
   * The caller's starting host-face identity.
   */
  const face0: number = input.seed.face ?? 0;

  /*
   * Chart coordinates of the seed: part, then host.
   */
  const x0: AutoMovieSolidChartVector4 = [
    input.seed.s,
    input.seed.phi,
    input.seed.y,
    input.seed.theta,
  ];

  /*
   * Part jet at the seed, for its plane and the first chord.
   */
  const a0: ISolidSurfaceJet1 | null = solidDomainJet1(
    part,
    x0[0],
    x0[1],
  ).value;

  /*
   * Host jet used by the seed-plane tangent.
   */
  const b0: ISolidSurfaceJet1 | null = solidDomainJet1(
    host.faces[face0]!,
    x0[2],
    x0[3],
  ).value;
  if (a0 === null || b0 === null)
    return refuseGeometry("mesh", "the seed has no owned regular surface chart");

  /*
   * Tangent at the seed before it is corrected.
   */
  const t0: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    AutoMovieGeometrySolidVector.cross(
      AutoMovieGeometrySolidVector.cross(a0.u, a0.v),
      AutoMovieGeometrySolidVector.cross(b0.u, b0.v),
    ),
  );
  if (t0 === null)
    return refuseGeometry("mesh", "the surfaces touch at the seed");

  /*
   * Seed corrected on the plane square to that tangent.
   */
  const seed: IAutoMovieSolidIntersection.IPoint | null = solidTraceSolveSolve(
    part,
    host,
    across(a0.p, t0),
    0,
    x0,
    face0,
    tolerance,
    undefined,
    true,
  );
  if (seed === null) return refuseGeometry("mesh", "no meeting near the seed");
  // Bound after the refusal, so the hoisted walks below see a present start.
  const start: IAutoMovieSolidIntersection.IPoint = seed;

  /*
   * Tangent at the corrected seed, or that of the seed where it has none.
   */
  const T0: AutoMovieVector3Tuple = tangent(start, t0) ?? t0;

  // One step of length h from a point along its tangent.

  /*
   * Predict along the tangent, correct on the plane there, and drop a point
   * that lies too far from its prediction to be on the same branch.
   */
  function step(
    p: IAutoMovieSolidIntersection.IPoint,
    T: AutoMovieVector3Tuple,
    h: number,
    previous: IAutoMovieSolidIntersection.IPoint | null,
    observation?: AutoMovieGeometrySolidTraceSolve.IObservation,
    halving: number = 0,
  ): IAutoMovieSolidIntersection.IPoint | null {
    /*
     * World tangent prediction at the requested mm chord.
     */
    const predicted: AutoMovieVector3Tuple = [
      p.point[0] + T[0] * h,
      p.point[1] + T[1] * h,
      p.point[2] + T[2] * h,
    ];

    /** Previous accepted world chord, which may differ from the new step. */
    const previousChord: number =
      previous === null || previous.face !== p.face
        ? 0
        : hypotBinary64(
            p.point[0] - previous.point[0],
            p.point[1] - previous.point[1],
            p.point[2] - previous.point[2],
          );
    const advance: number = previousChord === 0 ? 0 : h / previousChord;

    /** Same-face secant in the requested chord's scale. */
    const guess: AutoMovieSolidChartVector4 =
      previous === null || previousChord === 0
        ? [p.s, p.phi, p.y, p.theta]
        : [
            p.s + (p.s - previous.s) * advance,
            p.phi + (p.phi - previous.phi) * advance,
            p.y + (p.y - previous.y) * advance,
            p.theta + (p.theta - previous.theta) * advance,
          ];

    if (observation !== undefined)
      observation.step = {
        h,
        predicted,
        tangent: T,
        guess,
        halving,
        distance: null,
        allowance: null,
      };

    /*
     * Meeting on the plane through the prediction.
     */
    const next: IAutoMovieSolidIntersection.IPoint | null = solidTraceSolveSolve(
      part,
      host,
      across(predicted, T),
      0,
      guess,
      p.face,
      tolerance,
      observation,
      observation === undefined,
    );
    if (next === null) return null;
    const distance: number = hypotBinary64(
      next.point[0] - predicted[0],
      next.point[1] - predicted[1],
      next.point[2] - predicted[2],
    );
    const allowance: number = 0.25 * h + 10 * tolerance;
    if (observation?.step !== undefined && observation.step !== null) {
      observation.step.distance = distance;
      observation.step.allowance = allowance;
    }
    return distance <= allowance
      ? next
      : recordSolidTraceFailure(
          observation,
          "branch-distance",
          [next.s, next.phi, next.y, next.theta],
          next.face,
        );
  }

  // The walk and its accumulated physical length.

  /*
   * First chord, as long as one phase step of the part. Only a step that fails
   * halves it.
   */
  const n: number = walkPoints * count;
  const stride: number = (AutoMovieGeometrySolidVector.norm(a0.v) *
    2 *
    Math.PI) /
    count;

  /*
   * The walk round the loop from the seed, along `T0` times `sense`: its
   * accepted points and their accumulated chord distances, or why it failed.
   * A closed loop is the same curve walked either way, and a point where the
   * two surfaces nearly touch can be passed from one side when it loses the
   * walk from the other: an ear's mirrored hollow lost its walk at the point
   * its twin passes, the twin walking it the other way round.
   */
  const directions: AutoMovieGeometrySolidTraceSolve.IDirection[] = [];
  function around(
    sense: 1 | -1,
  ): IAutoMovieResult<ISolidIntersectionWalkAdaptiveWalk, IAutoMovieGeometryError, null> {
    let h: number = stride;
    const points: AutoMovieVector3Tuple[] = [start.point];
    const distances: number[] = [0];

    /*
     * Current accepted point of the first length walk.
     */
    let p: IAutoMovieSolidIntersection.IPoint = start;

    /*
     * Current consistently directed tangent.
     */
    let T: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
      T0,
      sense,
    );

    /*
     * Point before the current one, for the secant of the prediction.
     */
    let previous: IAutoMovieSolidIntersection.IPoint | null = null;

    /*
     * Accumulated world chords of the first walk, mm.
     */
    let length: number = 0;
    let attempt: AutoMovieGeometrySolidTraceSolve.IObservation | null = null;

    /*
     * Detach only a terminal accepted/attempted pair before the other
     * direction runs.
     */
    function retain(reason: AutoMovieGeometrySolidTraceSolve.Reason): void {
      const tried: AutoMovieGeometrySolidTraceSolve.IDirection["step"] =
        attempt?.step ?? null;
      directions.push({
        sense,
        reason,
        length,
        last: {
          chart: [p.s, p.phi, p.y, p.theta],
          point: [...p.point],
          face: p.face,
        },
        step:
          tried === null
            ? null
            : {
                ...tried,
                predicted: [...tried.predicted],
                tangent: [...tried.tangent],
                guess: [...tried.guess],
              },
        solve: attempt?.failure ?? null,
      });
    }
    for (let k: number = 0; k < walkSteps * count; k++) {
      /*
       * Displacement from the current point back toward its start.
       */
      const ahead: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
        start.point,
        p.point,
      );
      const closing: number = AutoMovieGeometrySolidVector.norm(ahead);
      if (
        k > 2 &&
        closing <= SOLID_INTERSECTION_WALK_CLOSING * h &&
        AutoMovieGeometrySolidVector.dot(ahead, T) > 0 &&
        AutoMovieGeometrySolidVector.dot(T0, T) * sense > 0
      ) {
        points.push(start.point);
        distances.push(length + closing);
        return { success: true, value: { points, distances } };
      }

      /*
       * Next point, tried again with half the step while it fails.
       * Run without observation on the hot path so D1 Newton runs; replay
       * only the last failing halving with observation if all halvings fail.
       */
      let next: IAutoMovieSolidIntersection.IPoint | null = null;
      let lastTriedH: number = h;
      let lastHalving: number = 0;
      for (
        let halving: number = 0;
        halving < SOLID_TRACE_SOLVE_HALVINGS && next === null;
        halving++
      ) {
        lastTriedH = h;
        lastHalving = halving;
        next = step(p, T, h, previous, undefined, halving);
        if (next === null) h /= 2;
      }
      if (next === null) {
        attempt = { failure: null, trial: null, meeting: null, step: null };
        step(p, T, lastTriedH, previous, attempt, lastHalving);
        retain(attempt.failure?.reason ?? "walk-step-failed");
        return refuseGeometry(
          "mesh",
          `lost after ${length} mm of the walk, at [${p.point.map((x: number): string => x.toFixed(1)).join(", ")}] mm on host face ${p.face}`,
        );
      }
      length +=
        AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(next.point, p.point));
      points.push(next.point);
      distances.push(length);
      previous = p;
      p = next;

      // A step that was halved to pass a tight turn grows back once it is
      // past: kept halved, the walk ran out of steps before it came round.
      h = Math.min(stride, 2 * h);

      /*
       * Continue the first walk with the same tangent orientation.
       */
      const t: AutoMovieVector3Tuple | null = tangent(p, T);
      if (t === null) {
        attempt = { failure: null, trial: null, meeting: null, step: null };
        tangent(p, T, attempt);
        retain(attempt.failure?.reason ?? "singular-tangent");
        return refuseGeometry(
          "mesh",
          `the surfaces touch ${length} mm along the walk`,
        );
      }
      T = t;
    }
    retain("walk-step-limit");
    return refuseGeometry(
      "mesh",
      `the walk does not return to its start in ${walkSteps * count} steps`,
    );
  }

  /*
   * The way round the loop the walks go: along `T0`, or against it where the
   * walk along it was lost and the other way round closes.
   */
  let sense: 1 | -1 = 1;
  const forth: IAutoMovieResult<ISolidIntersectionWalkAdaptiveWalk, IAutoMovieGeometryError, null> = around(
    1,
  );
  let adaptive: ISolidIntersectionWalkAdaptiveWalk;
  if (!forth.success) {
    const back: IAutoMovieResult<ISolidIntersectionWalkAdaptiveWalk, IAutoMovieGeometryError, null> = around(
      -1,
    );
    if (!back.success)
      return mapGeometryFailureReason(forth, (reason) => formatSolidTraceFailure(reason, directions));
    sense = -1;
    adaptive = back.value;
  } else adaptive = forth.value;

  // Interpolate the accepted loop by length. Each spline plane then
  // determines its own point on the actual surface intersection.
  const points: AutoMovieVector3Tuple[] = adaptive.points;
  const distances: number[] = adaptive.distances;
  const length: number = distances.at(-1)!;
  let edge: number = 1;
  const p0: AutoMovieVector3Tuple[] = Array.from(
    { length: n },
    (_: unknown, k: number): AutoMovieVector3Tuple => {
      const target: number = (length * k) / n;
      while (distances[edge]! <= target && edge + 1 < distances.length) edge++;
      const share: number =
        (target - distances[edge - 1]!) /
        (distances[edge]! - distances[edge - 1]!);
      return AutoMovieGeometrySolidVector.add(
        points[edge - 1]!,
        AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(points[edge]!, points[edge - 1]!), share),
      );
    },
  );

  // Walked against `T0`, the points are read back in its order from the seed, so the parameter still increases along `n_part x n_host`.
  const ordered: AutoMovieVector3Tuple[] =
    sense === 1 ? p0 : [p0[0]!, ...p0.slice(1).reverse()];
  return {
    success: true,
    value: {
      law: solidTraceLawArc(ordered),
      x: [start.s, start.phi, start.y, start.theta],
      face: start.face,
    },
  };
}
