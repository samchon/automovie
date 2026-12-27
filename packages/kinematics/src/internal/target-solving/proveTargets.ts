import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { sameContent } from "../frame-reading/sameContent";
import type { IPasses } from "../leg-solving/IPasses";
import { boundTranslations } from "../reach/boundTranslations";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { askStatement } from "../statement-measuring/askStatement";

/**
 * Prove that simultaneous scalar ranges or places of a chain cannot all be reached.
 *
 * Compare the distance of the targets in a common rigid frame with the reach of the entire
 * chain, allowing every joint to move. Each of the three axes may miss by its own tolerance.
 * The nearest pose is still solved because a contradiction does not bound its best error.
 */
export function proveTargets(
  { passes, staging: full }: { readonly staging?: IAutoMovieResolvedStaging; readonly passes: Pick<IPasses, "boundReach" | "tell"> },
  asked: AutoMovieKinematicsPoseSolve.IProps,
  second: number = asked.second,
): boolean {
  const { staging, part: { statements } } = asked;
  // narrowPose preserves each address, but omits the original tree and normalizes time.
  const sourceOf = (): IAutoMovieResolvedStaging => full === undefined
    ? staging
    : { ...staging, staging: full.staging };
  if (statements.length < 2) return false;
  const places: IPlace[] = [];
  const limits = new Map<string, { low: IBound; high: IBound }>();
  for (const number of statements) {
    const { statement, frames } = staging.statements[number]!;
    if (statement.type !== "goal") continue;
    if (
      statement.aim.type === "measure" &&
      statement.aim.measure.type === "coordinate"
    ) {
      const findings: StagedFinding[] = [];
      const [one] = askStatement(asked, number, findings);
      if (
        findings.length > 0 ||
        one?.type !== "measure" ||
        one.reader.type !== "coordinate"
      )
        continue;
      const { body, coordinates, shares } = one.reader.use;
      if (
        coordinates.length !== 1 ||
        (shares !== null &&
        (shares.length !== 1 ||
        shares[0] !== 1))
      )
        continue;
      const coordinate = coordinates[0]!;
      const key = `${body}/${coordinate}`;
      const low = { number, value: one.asked.least - one.tolerance };
      const high = { number, value: one.asked.most + one.tolerance };
      const bounds = limits.get(key);
      if (bounds === undefined) limits.set(key, { low, high });
      else {
        if (low.value > bounds.low.value) bounds.low = low;
        if (high.value < bounds.high.value) bounds.high = high;
        if (bounds.low.value <= bounds.high.value) continue;
        const { unit, of } = staging.bodies[body]!.rig.coordinates[coordinate]!;
        const names = [bounds.low, bounds.high].map(
          (bound) => staging.statements[bound.number]!.statement.id,
        );
        const reason = `At ${second} s, "${names[0]}" requires at least ${bounds.low.value} ${unit} of ${of} and "${names[1]}" allows at most ${bounds.high.value} ${unit}, including both tolerances.`;
        for (
          const source of
          [bounds.low.number, bounds.high.number].sort((
          a,
          b,
        ) => a - b)
        )
          passes.tell(placeFinding(sourceOf(), source, stagingFinding({
            kind: "conflict", severity: "warning", segments: ["aim"], value: bounds.low.value - bounds.high.value,
            expected: "A common value of the coordinate", reason,
            fix: "Let the ranges overlap or ask for them at different moments.",
          })), second);
        return true;
      }
      continue;
    }
    if (statement.aim.type !== "frame") continue;
    const [inFrame, end] = frames;
    if (
      inFrame?.type !== "fixed" ||
      end?.type !== "fixed" ||
      end.body < 0 ||
      end.link < 0
    )
      continue;
    const findings: StagedFinding[] = [];
    const [hold] = askStatement(asked, number, findings);
    if (findings.length > 0 || hold?.type !== "hold") continue;
    const [x, y, z] = hold.directions;
    if (x?.type !== "range" || y?.type !== "range" || z?.type !== "range" ||
      x.least !== x.most || y.least !== y.most || z.least !== z.most) continue;
    const local = { x: x.least, y: y.least, z: z.least };
    const point = AutoMovieGeometryVector3.add(
      inFrame.transform.position,
      AutoMovieGeometryQuaternion.rotateVector(
        inFrame.transform.rotation,
        local,
      ),
    );
    for (const other of places) {
      if (
        other.end.body !== end.body ||
        other.inFrame.body !== inFrame.body ||
        other.inFrame.link !== inFrame.link
      )
        continue;
      const shared = sameContent(other.inFrame.transform, inFrame.transform);
      const distance: number = shared
        ? AutoMovieGeometryVector3.distance(other.local, local)
        : AutoMovieGeometryVector3.distance(other.point, point);
      const slack: number = Math.sqrt(3) *
        (hold.tolerance.distance +
        other.tolerance);
      const { rig } = staging.bodies[end.body]!;
      const reach = passes.boundReach({
        rig,
        from: other.end,
        to: end,
        free: null,
        values: new Float64Array(0),
      });
      if (!reach.success) continue;
      let most = reach.value.most;
      if (!(distance > most + slack || distance < reach.value.least - slack)) {
        // The swept bound includes the error of every rotation. A single
        // component in shared axes can prove a miss without those rotations.
        if (!shared || distance <= slack) continue;
        const gap = Math.max(
          Math.abs(local.x - other.local.x),
          Math.abs(local.y - other.local.y),
          Math.abs(local.z - other.local.z),
        );
        most = boundTranslations(rig, other.end, end);
        if (!(gap > most + slack)) continue;
      }
      const reason: string = `At ${second} s, "${other.id}" and "${statement.id}" ask for places ${distance} m apart. The chain spans ${reach.value.least} to ${most} m, and the two tolerances together allow at most ${slack} m of difference.`;
      for (const one of [other.number, number])
        passes.tell(placeFinding(sourceOf(), one, stagingFinding({
          kind: "conflict", severity: "warning", segments: ["aim"], value: distance,
          expected: "Two places within reach of the same chain", reason,
          fix: "Bring the two places within the reach of the chain or ask for them at different moments.",
        })), second);
      return true;
    }
    places.push({
      number,
      id: statement.id,
      inFrame,
      end,
      local,
      point,
      tolerance: hold.tolerance.distance,
    });
  }
  return false;
}

interface IBound {
  readonly number: number;
  readonly value: number;
}

interface IPlace {
  readonly number: number;
  readonly id: string;
  readonly inFrame: IAutoMovieResolvedFrameFixed;
  readonly end: IAutoMovieResolvedFrameFixed;
  readonly local: IAutoMovieVector3;
  readonly point: IAutoMovieVector3;
  readonly tolerance: number;
}
