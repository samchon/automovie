import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometrySolidTraceSolve } from "../../geometry/solid/AutoMovieGeometrySolidTraceSolve";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidAtlas } from "../../geometry/solid/IAutoMovieSolidAtlas";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryNumericSearchOperations from "../../operations/AutoMovieGeometryNumericSearchOperations";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidTraceOperations from "../../operations/AutoMovieGeometrySolidTraceOperations";
import type { ISolidTraceTrial1 } from "../solid-construction/ISolidTraceTrial1";
import type { ISolidTraceTrialWarning } from "../solid-construction/ISolidTraceTrialWarning";
import { solidTraceTrial1 } from "../solid-construction/solidTraceTrial1";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solve2 } from "../vectors/tuple3/solve2";
import type { ISolidRailAtlasJet } from "./ISolidRailAtlasJet";
import type { ISolidRailSolve } from "./ISolidRailSolve";
import type { ISolidRailSolveAtlasSection } from "./ISolidRailSolveAtlasSection";
import { solidRailSolveProject } from "./solidRailSolveProject";
import { hypotBinary64 } from "../binary64/binary64Operations";

const readGeometryFailureReason = AutoMovieGeometryResultOperations.readGeometryFailureReason;
const searchBracketedCrossing = AutoMovieGeometryNumericSearchOperations.searchBracketedCrossing;
const solidDomainContains = AutoMovieGeometrySolidTraceOperations.solidDomainContains;
const solidDomainJet = AutoMovieGeometrySolidTraceOperations.solidDomainJet;

export function solidRailSolveAtlas(
  host: IAutoMovieSolidAtlas,
  face: number,
  start: readonly [number, number],
  from: Readonly<AutoMovieVector3Tuple>,
  m: Readonly<AutoMovieVector3Tuple>,
  direction: Readonly<AutoMovieVector3Tuple>,
  width: number,
  steps: number,
  rounding: number,
  switches: number,
  report?: ISolidRailSolve.IAtlasReport,
  outJet?: ISolidRailAtlasJet,
): ISolidRailSolveAtlasSection | null {
  const visited: number[] = [face];
  let triedErrors: readonly IAutoMovieGeometryError[] | undefined;
  const trialWarning: ISolidTraceTrialWarning | undefined =
    outJet === undefined ? undefined : { warned: false };
  const observation: AutoMovieGeometrySolidTraceSolve.IObservation = {
    failure: null,
    trial: null,
    meeting: null,
    step: null,
  };
  /** Read a trial and preserve its refusal if no valid alternative settles. */
  function trialAt(
    face: number,
    u: number,
    v: number,
    canCross: boolean,
  ): ISolidTraceTrial1 | null {
    const read: ISolidTraceTrial1 | null = solidTraceTrial1(
      host,
      face,
      u,
      v,
      canCross,
      observation,
      trialWarning,
    );
    triedErrors ??= observation.trial?.errors;
    return read;
  }
  /** Record a failure in the report, then return null. */
  function fail(
    reason: string,
    numbers: Record<string, number> = {},
    errors?: readonly IAutoMovieGeometryError[],
  ): null {
    if (report !== undefined) {
      report.reason = reason;
      const findings = errors ?? triedErrors;
      if (findings === undefined) delete report.errors;
      else report.errors = findings;
      report.numbers = {
        ...numbers,
        ...Object.fromEntries(
          visited.map((f: number, k: number): [string, number] => [
            "visit" + k,
            f,
          ]),
        ),
      };
    }
    return null;
  }
  if (width <= 0 || AutoMovieGeometrySolidVector.norm(m) <= 0)
    return fail("no positive chord or no section plane");
  let left: number = switches;
  let current: ISolidTraceTrial1 | null = trialAt(
    face,
    start[0],
    start[1],
    left > 0,
  );
  if (current === null)
    return fail("the start chart lies on no face", {
      face,
      startU: start[0],
      startV: start[1],
    });
  if (current.crossed) left--;
  // The face the last crossing left: a step is not taken straight back across that seam.
  let came: number | null = current.crossed ? face : null;
  const from0: number = from[0];
  const from1: number = from[1];
  const from2: number = from[2];
  const m0: number = m[0];
  const m1: number = m[1];
  const m2: number = m[2];
  const widthSq: number = width * width;
  const twoWidth: number = 2 * width;
  const scale: number = width + hypotBinary64(from0, from1, from2);
  // A trial accepted from a kept point has already passed this face's trim.
  // An untrimmed chart step or a mapped foot still needs classification.
  let classifiedKept: boolean = false;

  /** Measure an admitted trial's plane-and-chord residual, in mm. */
  function residual(trial: { readonly jet: ISolidSurfaceJet1 }): number {
    const p: AutoMovieVector3Tuple = trial.jet.p;
    const q0: number = p[0] - from0;
    const q1: number = p[1] - from1;
    const q2: number = p[2] - from2;
    return hypotBinary64(
      q0 * m0 + q1 * m1 + q2 * m2,
      (q0 * q0 + q1 * q1 + q2 * q2 - widthSq) / twoWidth,
    );
  }

  /** Whether a chart point stays in the step's region. */
  function insideRegion(
    face0: number,
    held: boolean,
    u: number,
    v: number,
  ): IAutoMovieResult<boolean, IAutoMovieGeometryError, null> {
    if (!solidDomainContains(host.faces[face0]!, u))
      return { success: true, value: false };
    return held ? host.kept(face0, u, v) : { success: true, value: true };
  }

  /** Build the diagnostic snapshot lazily on convergence or failure. */
  function snapshotAt(
    step: number,
    trial: ISolidTraceTrial1,
    f1: number,
    f2: number,
  ): Record<string, number> {
    return {
      step,
      face: trial.face,
      u: trial.u,
      v: trial.v,
      planeResidual: f1,
      chordResidual: f2,
      switchesLeft: left,
    };
  }

  /**
   * Find the foot or a halved Newton step from it with residual below bound.
   *
   * The step stays in the face's region (kept when the foot is kept); null
   * when none qualifies.
   */
  function onward(
    foot: ISolidTraceTrial1,
    bound: number,
  ): IAutoMovieResult<ISolidTraceTrial1 | null, IAutoMovieGeometryError, null> {
    if (residual(foot) < bound) return { success: true, value: foot };
    const j: ISolidSurfaceJet1 = foot.jet;
    const r0: number = j.p[0] - from0;
    const r1: number = j.p[1] - from1;
    const r2: number = j.p[2] - from2;
    const a: number = j.u[0] * m0 + j.u[1] * m1 + j.u[2] * m2;
    const b: number = j.v[0] * m0 + j.v[1] * m1 + j.v[2] * m2;
    const c: number = 2 * (r0 * j.u[0] + r1 * j.u[1] + r2 * j.u[2]);
    const d: number = 2 * (r0 * j.v[0] + r1 * j.v[1] + r2 * j.v[2]);
    const move: [number, number] | null = solve2(a, b, c, d, [
      -(r0 * m0 + r1 * m1 + r2 * m2),
      -(r0 * r0 + r1 * r1 + r2 * r2 - widthSq),
    ]);
    if (move === null) return { success: true, value: null };
    const [dx0, dx1] = move;
    const surface: IAutoMovieSolidSurface = host.faces[foot.face]!;
    const held = host.kept(foot.face, foot.u, foot.v);
    if (!held.success) return held;
    let k: number = 1;
    for (let trial: number = 0; trial < 20; trial++, k /= 2) {
      const u1: number = foot.u + k * dx0;
      const v1: number = foot.v + k * dx1;
      if (!solidDomainContains(surface, u1)) continue;
      if (held.value) {
        const inside = host.kept(foot.face, u1, v1);
        if (!inside.success) return inside;
        if (!inside.value) continue;
      }
      const next: ISolidTraceTrial1 | null = trialAt(foot.face, u1, v1, false);
      if (next !== null && residual(next) < bound) {
        classifiedKept = held.value;
        return { success: true, value: next };
      }
    }
    return { success: true, value: null };
  }
  const tolF1: number = rounding * scale;
  const tolF2: number = twoWidth * tolF1;
  for (let step: number = 0; step < steps; step++) {
    const j: ISolidSurfaceJet1 = current.jet;
    const r0: number = j.p[0] - from0;
    const r1: number = j.p[1] - from1;
    const r2: number = j.p[2] - from2;
    const f1: number = r0 * m0 + r1 * m1 + r2 * m2;
    const f2: number = r0 * r0 + r1 * r1 + r2 * r2 - widthSq;
    const done: boolean = Math.abs(f1) <= tolF1 && Math.abs(f2) <= tolF2;
    if (visited[visited.length -
      1] !== current.face)
      visited.push(current.face);
    let held: boolean = classifiedKept;
    classifiedKept = false;
    if (!held) {
      const kept = host.kept(current.face, current.u, current.v);
      if (!kept.success)
        return fail(
          readGeometryFailureReason(kept),
          snapshotAt(step, current, f1, f2),
          kept.errors,
        );
      held = kept.value;
    }
    if (done) {
      if (held) {
        const d: [number, number] | null = solidRailSolveProject(j, direction);
        if (d !== null && report !== undefined) {
          report.reason = "solved";
          delete report.errors;
          report.numbers = {
            ...snapshotAt(step, current, f1, f2),
            ...Object.fromEntries(
              visited.map((f: number, k: number): [string, number] => [
                "visit" + k,
                f,
              ]),
            ),
          };
        }
        if (d === null)
          return fail(
            "the outward direction does not project onto the solved face",
            snapshotAt(step, current, f1, f2),
          );
        if (outJet !== undefined) {
          const solvedSurface: IAutoMovieSolidSurface | undefined =
            host.faces[current.face];
          const fullJet: ReturnType<typeof solidDomainJet> | undefined =
            solvedSurface === undefined
              ? undefined
              : solidDomainJet(solvedSurface, current.u, current.v);
          outJet.jet =
            fullJet !== undefined && fullJet.success ? fullJet.value : null;
          outJet.warned =
            trialWarning?.warned === true ||
            (fullJet?.warnings !== undefined && fullJet.warnings.length > 0);
        }
        return {
          face: current.face,
          chart: [current.u, current.v],
          direction: d,
        };
      }
      if (left === 0)
        return fail(
          "solved on a trimmed-away part of a face with no chart switch left",
          snapshotAt(step, current, f1, f2),
        );
      const crossing = host.across(current.face, current.u, current.v);
      if (!crossing.success)
        return fail(
          readGeometryFailureReason(crossing),
          snapshotAt(step, current, f1, f2),
          crossing.errors,
        );
      const next = crossing.value;
      if (next === null)
        return fail(
          "solved on a trimmed-away part of a face with no neighbour across",
          snapshotAt(step, current, f1, f2),
        );
      const previousFace: number = current.face;
      current = trialAt(next.face, next.u, next.v, false);
      if (current === null)
        return fail("the neighbour's foot lies on no face", {
          step,
          face: previousFace,
          u: next.u,
          v: next.v,
          planeResidual: f1,
          chordResidual: f2,
          switchesLeft: left,
          nextFace: next.face,
          nextU: next.u,
          nextV: next.v,
        });
      came = previousFace;
      left--;
      continue;
    }
    const a: number = j.u[0] * m0 + j.u[1] * m1 + j.u[2] * m2;
    const b: number = j.v[0] * m0 + j.v[1] * m1 + j.v[2] * m2;
    const c: number = 2 * (r0 * j.u[0] + r1 * j.u[1] + r2 * j.u[2]);
    const d: number = 2 * (r0 * j.v[0] + r1 * j.v[1] + r2 * j.v[2]);
    const move: [number, number] | null = solve2(a, b, c, d, [-f1, -f2]);
    if (move === null)
      return fail(
        "the plane-and-chord Jacobian is singular",
        snapshotAt(step, current, f1, f2),
      );
    const [dx0, dx1] = move;
    const merit: number = hypotBinary64(f1, f2 / twoWidth);
    const face0: number = current.face;
    let accepted: boolean = false;
    let k: number = 1;
    for (let trial: number = 0; trial < 20; trial++, k /= 2) {
      const u1: number = current.u + k * dx0;
      const v1: number = current.v + k * dx1;
      const within = insideRegion(face0, held, u1, v1);
      if (!within.success)
        return fail(
          readGeometryFailureReason(within),
          snapshotAt(step, current, f1, f2),
          within.errors,
        );
      if (!within.value) {
        const { u: fromU, v: fromV }: { u: number; v: number } = current;
        const edge = searchBracketedCrossing<IAutoMovieGeometryError>({
          f: (share: number) => {
            const probe = insideRegion(
              face0,
              held,
              fromU + share * dx0,
              fromV + share * dx1,
            );
            return probe.success
              ? { ...probe, value: probe.value ? 0 : 1 }
              : probe;
          },
          past: (value: number): boolean => value > 0,
          low: 0,
          high: k,
          known: { low: 0, high: 1 },
          tolerance: 1e-15 * k,
        });
        if (!edge.success)
          return fail(
            readGeometryFailureReason(edge),
            snapshotAt(step, current, f1, f2),
            edge.errors,
          );
        const lo: number = edge.value.low;
        if (lo > 0) {
          const clipped: ISolidTraceTrial1 | null = trialAt(
            face0,
            current.u + lo * dx0,
            current.v + lo * dx1,
            false,
          );
          const reduced: number =
            clipped === null ? Infinity : residual(clipped);
          if (
            clipped !== null &&
            reduced < merit &&
            (merit - reduced > tolF1 || reduced <= Math.SQRT2 * tolF1)
          ) {
            current = clipped;
            classifiedKept = held;
            accepted = true;
            break;
          }
        }
        if (left === 0) continue;
        const crossing = solidDomainContains(host.faces[face0]!, u1)
          ? host.across(face0, u1, v1)
          : null;
        if (crossing !== null && !crossing.success)
          return fail(
            readGeometryFailureReason(crossing),
            snapshotAt(step, current, f1, f2),
            crossing.errors,
          );
        const beyond = crossing?.value ?? null;
        const reached: ISolidTraceTrial1 | null =
          beyond === null
            ? null
            : trialAt(beyond.face, beyond.u, beyond.v, false);
        const crossed: ISolidTraceTrial1 | null =
          reached !== null
            ? { ...reached, crossed: true }
            : trialAt(face0, u1, v1, true);
        if (crossed !== null && !crossed.crossed) continue;
        if (crossed === null || crossed.face === came) continue;
        const sampled = onward(crossed, merit);
        if (!sampled.success)
          return fail(
            readGeometryFailureReason(sampled),
            snapshotAt(step, current, f1, f2),
            sampled.errors,
          );
        const settled = sampled.value;
        if (settled !== null) {
          left--;
          came = face0;
          current = settled;
          accepted = true;
          break;
        }
        continue;
      }
      const next: ISolidTraceTrial1 | null = trialAt(face0, u1, v1, false);
      if (next === null) continue;
      if (residual(next) < merit) {
        current = next;
        classifiedKept = held;
        accepted = true;
        break;
      }
    }
    if (!accepted)
      return fail(
        "no Newton trial lowered the residual in twenty halvings",
        snapshotAt(step, current, f1, f2),
      );
  }
  return fail("the Newton iterations ran out", { steps });
}
