import { AutoMovieGeometryNumericSearchOperations } from "../../operations/AutoMovieGeometryNumericSearchOperations";
import { AutoMovieGeometryResultOperations } from "../../operations/AutoMovieGeometryResultOperations";
import { AutoMovieGeometrySolidTraceOperations } from "../../operations/AutoMovieGeometrySolidTraceOperations";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidAtlas,
  IAutoMovieSolidRailSolve,
  IAutoMovieSolidRailSolveAtlasSection,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { AutoMovieGeometrySolidTraceSolve } from "../../geometry/solid/AutoMovieGeometrySolidTraceSolve";

import type { ISolidTraceTrial1 } from "../solid-construction/ISolidTraceTrial1";
import type { ISolidTraceTrialWarning } from "../solid-construction/ISolidTraceTrialWarning";
import { solidTraceTrial1 } from "../solid-construction/solidTraceTrial1";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";

import type { ISolidRailAtlasJet } from "./ISolidRailAtlasJet";
import { solidRailSolveProject } from "./solidRailSolveProject";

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
  report?: IAutoMovieSolidRailSolve.IAtlasReport,
  outJet?: ISolidRailAtlasJet,
): IAutoMovieSolidRailSolveAtlasSection | null {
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
  const scale: number = width + AutoMovieGeometrySolidVector.norm(from);
  // A trial accepted from a kept point has already passed this face's trim.
  // An untrimmed chart step or a mapped foot still needs classification.
  let classifiedKept: boolean = false;

  /** Measure an admitted trial's plane-and-chord residual, in mm. */
  function residual(trial: { readonly jet: ISolidSurfaceJet1 }): number {
    const q: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      trial.jet.p,
      from,
    );
    return Math.hypot(
      AutoMovieGeometrySolidVector.dot(q, m),
      (AutoMovieGeometrySolidVector.dot(q, q) - width * width) / (2 * width),
    );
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
    const r: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(j.p, from);
    const dx: [number, number] | null = AutoMovieGeometrySolidVector.solve2(
      AutoMovieGeometrySolidVector.dot(j.u, m),
      AutoMovieGeometrySolidVector.dot(j.v, m),
      2 * AutoMovieGeometrySolidVector.dot(r, j.u),
      2 * AutoMovieGeometrySolidVector.dot(r, j.v),
      [
        -AutoMovieGeometrySolidVector.dot(r, m),
        -(AutoMovieGeometrySolidVector.dot(r, r) - width * width),
      ],
    );
    if (dx === null) return { success: true, value: null };
    const surface: IAutoMovieSolidSurface = host.faces[foot.face]!;
    const held = host.kept(foot.face, foot.u, foot.v);
    if (!held.success) return held;
    let k: number = 1;
    for (let trial: number = 0; trial < 20; trial++, k /= 2) {
      const [u1, v1]: [number, number] = [
        foot.u + k * dx[0],
        foot.v + k * dx[1],
      ];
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
  for (let step: number = 0; step < steps; step++) {
    const j: ISolidSurfaceJet1 = current.jet;
    const r: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(j.p, from);
    const f1: number = AutoMovieGeometrySolidVector.dot(r, m);
    const f2: number = AutoMovieGeometrySolidVector.dot(r, r) - width * width;
    const done: boolean =
      Math.abs(f1) <= rounding * scale &&
      Math.abs(f2) <= 2 * width * rounding * scale;
    if (visited.at(-1) !== current.face) visited.push(current.face);
    const here: Record<string, number> = {
      step,
      face: current.face,
      u: current.u,
      v: current.v,
      planeResidual: f1,
      chordResidual: f2,
      switchesLeft: left,
    };
    let held: boolean = classifiedKept;
    classifiedKept = false;
    if (!held) {
      const kept = host.kept(current.face, current.u, current.v);
      if (!kept.success)
        return fail(readGeometryFailureReason(kept), here, kept.errors);
      held = kept.value;
    }
    if (done) {
      if (held) {
        const d: [number, number] | null = solidRailSolveProject(j, direction);
        if (d !== null && report !== undefined) {
          report.reason = "solved";
          delete report.errors;
          report.numbers = {
            ...here,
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
            here,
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
          here,
        );
      const crossing = host.across(current.face, current.u, current.v);
      if (!crossing.success)
        return fail(readGeometryFailureReason(crossing), here, crossing.errors);
      const next = crossing.value;
      if (next === null)
        return fail(
          "solved on a trimmed-away part of a face with no neighbour across",
          here,
        );
      current = trialAt(next.face, next.u, next.v, false);
      if (current === null)
        return fail("the neighbour's foot lies on no face", {
          ...here,
          nextFace: next.face,
          nextU: next.u,
          nextV: next.v,
        });
      came = here.face!;
      left--;
      continue;
    }
    const dx: [number, number] | null = AutoMovieGeometrySolidVector.solve2(
      AutoMovieGeometrySolidVector.dot(j.u, m),
      AutoMovieGeometrySolidVector.dot(j.v, m),
      2 * AutoMovieGeometrySolidVector.dot(r, j.u),
      2 * AutoMovieGeometrySolidVector.dot(r, j.v),
      [-f1, -f2],
    );
    if (dx === null)
      return fail("the plane-and-chord Jacobian is singular", here);
    const merit: number = Math.hypot(f1, f2 / (2 * width));
    /** Whether a trial's residual is below the current merit. */
    function lower(trial: { readonly jet: ISolidSurfaceJet1 }): boolean {
      return residual(trial) < merit;
    }
    // The region a step stays in: the face's kept chart when the iterate is kept, else its owned chart. A first-order start or a mapped
    // foot can stand on a trimmed-away part of its face (the operator body test's beam starts on the column's trimmed part), and from
    // there no step is kept; it moves in the chart as before and leaves by the solved-but-not-kept crossing.
    const face0: number = current.face;
    /** Whether a chart point stays in the step's region. */
    function inside(
      u: number,
      v: number,
    ): IAutoMovieResult<boolean, IAutoMovieGeometryError, null> {
      if (!solidDomainContains(host.faces[face0]!, u))
        return { success: true, value: false };
      return held ? host.kept(face0, u, v) : { success: true, value: true };
    }
    let accepted: boolean = false;
    let k: number = 1;
    for (let trial: number = 0; trial < 20; trial++, k /= 2) {
      const [u1, v1]: [number, number] = [
        current.u + k * dx[0],
        current.v + k * dx[1],
      ];
      const within = inside(u1, v1);
      if (!within.success)
        return fail(readGeometryFailureReason(within), here, within.errors);
      if (!within.value) {
        // A projected Newton step: the step is first clipped at the face's kept boundary (bisected on the step's share), so an iterate near a
        // seam stays on its face; it crosses only when the clipped point does not lower the residual, a switch is left, and the face
        // across is not the one it just left. At a tangent seam each face's linearization overshoots onto the other, and crossing on
        // every overshoot alternated between the two faces until the switches ran out.
        // The reading only tells the two sides apart, so the known zero at
        // the inner end keeps the search on bisection.
        const { u: fromU, v: fromV }: { u: number; v: number } = current;
        const edge = searchBracketedCrossing<IAutoMovieGeometryError>({
          f: (share: number) => {
            const probe = inside(fromU + share * dx[0], fromV + share * dx[1]);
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
          return fail(readGeometryFailureReason(edge), here, edge.errors);
        const lo: number = edge.value.low;
        if (lo > 0) {
          const clipped: ISolidTraceTrial1 | null =
            trialAt(
              face0,
              current.u + lo * dx[0],
              current.v + lo * dx[1],
              false,
            );
          // At a trim the normal coordinate can round back to its old
          // value while the tangential coordinate still moves by a few
          // ulps. Give the neighbour a turn when that decrease is below
          // the solve's rounding scale. Preserve a last step to a root.
          const reduced: number = clipped === null
            ? Infinity
            : residual(clipped);
          if (
            clipped !== null &&
            reduced < merit &&
            (merit - reduced > rounding * scale ||
              reduced <= Math.SQRT2 * rounding * scale)
          ) {
            current = clipped;
            classifiedKept = held;
            accepted = true;
            break;
          }
        }
        if (left === 0) continue;
        // Past the domain the trial crosses at its foot; inside the domain but past the kept region (a trimmed part of the chart) the
        // neighbour across that trim is read explicitly, since the chart itself still evaluates there.
        const crossing =
          solidDomainContains(host.faces[face0]!, u1)
            ? host.across(face0, u1, v1)
            : null;
        if (crossing !== null && !crossing.success)
          return fail(readGeometryFailureReason(crossing), here, crossing.errors);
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
        // The crossing is judged by where the solve goes on the neighbour, not by its foot: the foot is mapped by the boundary's chord
        // share, a different world point from the iterate's (on f1's arm past its armpit band it stood 0.0035 to 0.0113 mm off the
        // section plane, so every foot's residual exceeded the band end's and the crossing was refused though the arm kept a root).
        // It is taken when one Newton step on the neighbour from the foot, backtracked within the neighbour's region, lowers the
        // residual below this iterate's.
        const sampled = onward(crossed, merit);
        if (!sampled.success)
          return fail(readGeometryFailureReason(sampled), here, sampled.errors);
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
      if (lower(next)) {
        current = next;
        classifiedKept = held;
        accepted = true;
        break;
      }
    }
    if (!accepted)
      return fail(
        "no Newton trial lowered the residual in twenty halvings",
        here,
      );
  }
  return fail("the Newton iterations ran out", { steps });
}
