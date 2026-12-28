import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { statementInterval } from "../schedule-setting/statementInterval";
import { sweepEdge } from "../way-playing/sweepEdge";
import { trackEdge } from "../way-playing/trackEdge";

/**
 * Write the cuts and the new shapes of loose parts as their simulation takes them.
 *
 * A line is passed at an even speed, so each of its places gets the second that its length up to
 * there gives. An edge is followed through the finished movement of what carries it. A cord and a sheet meet it
 * wherever they are then. A volume and a part of joints are divided before they move, so they get the surface that it
 * sweeps against the root of their body. A new shape is handed on as it is.
 *
 * Two shapes of one part at one time contradict each other. The later one in the text is left out.
 * What follows it leads from the shape that is there.
 *
 * @param pieces The finished movement.
 * @param parts The parts that are moved together.
 */
export function changesOfLoose(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  parts: readonly Pick<AutoMoviePhysicsLooseSimulation.IBody, "body" | "loose">[],
): IChanges {
  const { staging, schedule } = timed;
  const { distance } = staging.staging.tolerance;
  const changes: AutoMoviePhysicsLooseSimulation.IChange[] = [];
  const findings: IPasses.IFinding[] = [];
  const partsByBody: Map<number, Set<number>> = new Map();
  for (const one of parts) {
    let set = partsByBody.get(one.body);
    if (set === undefined) {
      set = new Set();
      partsByBody.set(one.body, set);
    }
    for (const loose of one.loose) set.add(loose);
  }
  for (let statement: number = 0; statement < staging.statements.length; ++statement) {
    const resolved = staging.statements[statement]!;
    const change = resolved.statement;
    if (change.type !== "cut" && change.type !== "shape") continue;
    const body: number = resolved.bodies[0]!;
    const asked: Set<number> | undefined = partsByBody.get(body);
    if (asked === undefined) continue;
    const { rig, from, to } = staging.bodies[body]!;
    const loose: number = (rig.rig.loose ?? []).findIndex(
      ({ id }) => id === change.loose,
    );
    if (!asked.has(loose)) continue;
    const tell = (finding: IPasses.IFinding): void => {
      findings.push(placeFinding(staging, statement, finding));
    };
    const whole: IAutoMovieMotionInterval = statementInterval(
      staging,
      schedule.seconds,
      statement,
    );
    // Nothing changes a part that does not exist.
    if (
      whole.end < schedule.seconds[from]! ||
      schedule.seconds[to]! < whole.start
    )
      continue;
    const part: AutoMoviePhysicsLooseSimulation.IPart = {
      body,
      link: null,
      loose,
    };

    if (change.type === "shape") {
      const other = changes.find(
        (one) => one.type === "shape" && one.part.body === body && one.part.loose === loose && overlapInTime(one.during, whole),
      );
      if (other === undefined)
        changes.push({ type: "shape", statement, part, rest: Float64Array.from(change.rest), during: whole });
      else
        tell(
          stagingFinding({
            kind: "conflict",
            segments: ["during"],
            value: change.loose,
            expected: "One new shape at a time",
            reason: `"${change.loose}" is already on the way to another shape between ${whole.start} s and ${whole.end} s. This one is left out.`,
            fix: "Let it begin when the other one has ended.",
          }),
        );
    } else if (change.along.type === "line") {
      const line: ReturnType<typeof timeLine> = timeLine(
        change.along.places,
        whole,
        distance,
      );
      if (line !== null)
        changes.push({
          type: "cut",
          statement,
          part,
          ...line,
          ...(change.along.into ? { into: change.along.into } : {}),
        });
      else tellNoLength(tell, change.loose);
    } else {
      const [a, b] = resolved.frames;
      const { type } = rig.rig.loose![loose]!;
      const divides: boolean = type === "volume" || type === "joints";
      const during: IAutoMovieMotionInterval | null = lifeOfFrames(
        staging,
        schedule.seconds,
        [a!, b!],
        whole,
      );
      if (during === null) {
        tell(
          stagingFinding({
            kind: "missing",
            segments: ["along"],
            value: change.loose,
            expected: "An edge that exists while it cuts",
            reason: `What carries the edge does not exist between ${whole.start} s and ${whole.end} s, so nothing cuts "${change.loose}".`,
            fix: "Let the body of the edge exist in that time, or state a line.",
          }),
        );
        continue;
      }
      if (divides) {
        const swept: ReturnType<typeof sweepEdge> = sweepEdge(
          timed,
          pieces,
          body,
          [a!, b!],
          {
            start: Math.max(during.start, schedule.seconds[from]!),
            end: Math.min(during.end, schedule.seconds[to]!),
          },
        );
        if (!swept.success) swept.errors.forEach(tell);
        else if (swept.value === null) tellNoLength(tell, change.loose);
        else {
          const { off, ...cut } = swept.value;
          changes.push({ type: "cut", statement, part, ...cut });
          if (off > distance)
            tell(
              stagingFinding({
                kind: "missed",
                segments: ["along"],
                value: off,
                expected: "An edge that stays parallel to itself while it cuts",
                reason: `The edge turns or changes its length against "${change.loose}" while it cuts. The cut goes along the edge as it stands in the middle of the time, which one end of it leaves by up to ${off} m.`,
                fix: "Lead the edge without a turn, or state a cut for each part of the way.",
              }),
            );
        }
        continue;
      }
      const edge: ReturnType<typeof trackEdge> = trackEdge(
        timed,
        pieces,
        [a!, b!],
        during,
        tell,
      );
      if (!edge.success) edge.errors.forEach(tell);
      else if (edge.value === null) tellNoLength(tell, change.loose);
      else changes.push({ type: "edge", statement, part, from: { x: 0, y: 0, z: 0 }, to: edge.value.to, move: edge.value.move, during });
    }
  }
  return { changes, findings };
}

/** The changes of some loose parts, with what of them cannot be made. */
interface IChanges {
  readonly changes: readonly AutoMoviePhysicsLooseSimulation.IChange[];

  /** To be told once, however often the parts are moved. */
  readonly findings: readonly IPasses.IFinding[];
}

/** Give each place of a line its second. A place no farther than the tolerance from the one before it adds nothing. */
function timeLine(
  places: readonly IAutoMovieVector3[],
  { start, end }: IAutoMovieMotionInterval,
  near: number,
): Pick<AutoMoviePhysicsLooseSimulation.ICut, "path" | "seconds"> | null {
  const kept: IAutoMovieVector3[] = [];
  for (const place of places)
    if (
    kept.length === 0 ||
    AutoMovieGeometryVector3.distance(place, kept.at(-1)!) > near
  )
    kept.push(place);
  if (kept.length < 2) return null;
  const ways: number[] = [0];
  for (const [index, place] of kept.slice(1).entries())
    ways.push(ways[index]! + AutoMovieGeometryVector3.distance(kept[index]!, place));
  const length: number = ways.at(-1)!;
  return {
    path: Float64Array.from(kept.flatMap(({ x, y, z }) => [x, y, z])),
    // Both ends have their very seconds, whatever rounding does between them.
    seconds: Float64Array.from(ways, (way) => (way === length ? end : start + ((end - start) * way) / length)),
  };
}

function tellNoLength(tell: IPasses["tell"], loose: string): void {
  tell(
    stagingFinding({
      kind: "range",
      segments: ["along"],
      value: loose,
      expected: "A cut with a length",
      reason: `All places of the cut are one place within the tolerance, so it divides nothing of "${loose}".`,
      fix: "State two places apart from each other.",
    }),
  );
}
