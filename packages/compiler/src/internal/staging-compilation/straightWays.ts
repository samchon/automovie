import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieStagingOutcome,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IApproachPlan } from "./IApproachPlan";
import type { IMovement } from "./IMovement";
import type { IMoving } from "./IMoving";
import type { IPasses } from "./IPasses";
import type { IPosedTarget } from "./IPosedTarget";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { IStraightHalf } from "./IStraightHalf";
import type { ITimed } from "./ITimed";
import { OPEN_DIRECTIONS } from "./OPEN_DIRECTIONS";
import { answerWith } from "./answerWith";
import { askFrames } from "./askFrames";
import { directionsBetween } from "./directionsBetween";
import { findingsOf } from "./findingsOf";
import { frameMotion } from "./frameMotion";
import { halfwaySecond } from "./halfwaySecond";
import { placeFinding } from "./placeFinding";
import { readPose } from "./readPose";
import { relativeTo } from "./relativeTo";
import { solveSecond } from "./solveSecond";
import { stagingFinding } from "./stagingFinding";

/** Everything that goes to one target by the approach of one statement. */
interface IRun {
  readonly target: number;
  readonly statement: number;
  readonly time: IApproachPlan.IMeet["time"];

  /** The second at which it was last decided. */
  readonly before: number;
  readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];
}

/**
 * Pose the middle of every way whose approach asks for a straight one in space.
 *
 * The wanted frame is drawn from where it is when half of the way is done to the middle of the line
 * between both ends of the way, by the stated share. Both are seen from the frame in which the wish is
 * stated, so the line goes along with a target that moves. `KApproachLaying` takes the pose as `half`,
 * so the way keeps its one rise and one fall of the speed and both its ends.
 *
 * All that holds at that second goes on holding. Behind every wish the frame keeps the attitude that it
 * has on the way. A way that is straight already within the tolerance gets no pose, and one that no
 * pose draws so far is told with the metres that are missing.
 *
 * @param movement The movement with the ways to all targets as they are without this.
 * @param targets In order of time.
 */
export function straightWays(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  targets: readonly IPosedTarget[],
  plans: readonly IApproachPlan[],
): IAutoMovieStagingResult<readonly IStraightHalf[], readonly IStraightHalf[]> {
  const { passes, staging, schedule: { seconds } } = timed;
  const { tolerance } = staging.staging;
  const halves: IStraightHalf[] = [];
  const findings: IPasses.IFinding[] = [];
  for (const { target, statement, time, before, unknowns } of runsOf()) {
    const { second } = targets[target]!;
    const resolved: IAutoMovieResolvedStatement = staging.statements[statement]!;
    const straight: number = straightOf(resolved);
    const [within, frame] = resolved.frames;
    if (within === undefined || frame === undefined) continue;
    const tell = (found: IAutoMovieStagingResult<unknown, unknown>): void => {
      findings.push(...findingsOf(found).map((finding) => placeFinding(staging, statement, finding)));
    };
    const half: IAutoMovieStagingResult<number> = halfwaySecond(passes, time, second, tolerance.time);
    if (!half.success) {
      tell(half);
      continue;
    }
    // Half of a way that began long before the last target can be done before it. Nothing is left to draw then.
    if (half.value <= before || half.value >= second) continue;
    const seen: IAutoMovieRigidTransform[] = [];
    for (const at of [before, second, half.value]) {
      const placed: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(timed, pieces, [within, frame], at, at === seconds[0] ? "right" : "left");
      if (!placed.success) {
        tell(placed);
        break;
      }
      seen.push(relativeTo(placed.value[0]!.at, placed.value[1]!.at));
    }
    const [first, last, played] = seen;
    if (first === undefined || last === undefined || played === undefined) continue;
    const { add, scale, subtract, length } = AutoMovieGeometryVector3;
    const middle: IAutoMovieVector3 = scale(add(first.position, last.position), 1 / 2);
    const shift: IAutoMovieVector3 = scale(subtract(middle, played.position), straight);
    if (length(shift) <= tolerance.distance) continue;

    const wanted: IAutoMovieVector3 = add(played.position, shift);
    const [, , , turnX, turnY, turnZ] = directionsBetween({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, played);
    const held = (value: number): { readonly type: "held"; readonly value: number } => ({ type: "held", value });
    const asked: number = staging.statements.length;
    const wished: IAutoMovieStagingResult<ITimed> = askFrames(timed, half.value, [
      { statement, in: within, frame, hold: { ...OPEN_DIRECTIONS, x: held(wanted.x), y: held(wanted.y), z: held(wanted.z) }, rank: resolved.rank },
      { statement, in: within, frame, hold: { ...OPEN_DIRECTIONS, turnX: held(turnX!), turnY: held(turnY!), turnZ: held(turnZ!) }, rank: null },
    ], "straight");
    if (!wished.success) {
      tell(wished);
      continue;
    }
    const near: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes, staging, pieces, bodies: staging.bodies.keys(), second: half.value, side: "left",
    });
    if (!near.success) {
      tell(near);
      continue;
    }
    const solved: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(wished.value, {
      unit: `${staging.staging.id}/${half.value}/straight`,
      second: half.value,
      pieces,
      open: unknowns,
      stated: () => true,
      solved: targets.map(({ knot }) => knot),
      needed: [asked],
      near: near.value,
    });
    if (!solved.success) {
      tell(solved);
      continue;
    }
    halves.push({ target, statement, second: half.value, pose: solved.value.pose });
    const outcome: IAutoMovieStagingOutcome | undefined = solved.value.parts
      .flatMap(({ answers }) => answers)
      .find((answer) => answer.statement === asked)?.outcome;
    if (outcome?.type === "met") continue;
    const missing: number = outcome !== undefined && "remains" in outcome ? outcome.remains.value : length(shift);
    findings.push(
      placeFinding(staging, statement, stagingFinding({
        kind: "missed",
        segments: [...(resolved.statement.type === "relation" ? ["begin"] : []), "approach", "straight"],
        value: missing,
        expected: `A share of ${straight} of the straight line half way, at ${Number(half.value.toPrecision(6))} s`,
        reason: `The frame stays ${Number(missing.toPrecision(6))} m beside it, because nothing that may move for the wish reaches it. The nearest pose is played.`,
        fix: "Ask for a smaller share, or let more joints move for the wish.",
      })),
    );
  }
  return answerWith(halves, findings);

  /** What goes to each target together, for the approaches that ask for a straighter way. */
  function runsOf(): readonly IRun[] {
    const runs: Map<string, IRun> = new Map();
    // The time of a root counts for all that goes with it.
    for (const { body, freedom, start, meets, paced } of [...plans].sort((a, b) => Number(b.freedom === "root") - Number(a.freedom === "root")))
      for (const [index, { target, statement, time }] of meets.entries()) {
        if (paced !== null || straightOf(staging.statements[statement]!) === 0) continue;
        const key: string = `${target}/${statement}`;
        const run: IRun = runs.get(key) ?? {
          target, statement, time, unknowns: [],
          before: index === 0 ? start : targets[meets[index - 1]!.target]!.second,
        };
        const own: IAutoMovieResolvedPart.IUnknown = run.unknowns.find((one) => one.body === body) ?? { body, root: false, coordinates: new Int32Array(0) };
        runs.set(key, {
          ...run,
          unknowns: [
            ...run.unknowns.filter((one) => one !== own),
            {
              body,
              root: own.root || freedom === "root",
              coordinates: freedom === "root" ? own.coordinates : Int32Array.from([...own.coordinates, freedom]).sort(),
            },
          ].sort((a, b) => a.body - b.body),
        });
      }
    return [...runs.values()].sort((a, b) => a.target - b.target || a.statement - b.statement);
  }
}

/** The share of the straight line that the approach of a statement asks for. */
function straightOf({ statement }: IAutoMovieResolvedStatement): number {
  if (statement.type === "goal") return statement.approach?.straight ?? 0;
  return statement.type === "relation" ? (statement.begin?.approach?.straight ?? 0) : 0;
}
