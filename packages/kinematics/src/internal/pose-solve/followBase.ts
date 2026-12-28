import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import type { ISolvedSteps } from "./ISolvedSteps";
import { comparePoses } from "./comparePoses";
import { isMet } from "./isMet";
import { keepPosture } from "./keepPosture";
import { leaveSaddle } from "./leaveSaddle";
import { readState } from "./readState";
import { rowError } from "./rowError";
import { solveSteps } from "./solveSteps";
import { tryDirect } from "./tryDirect";

/** Greatest way of a place in one part as a part of the reach, and greatest turn in radians. */
const PART: number = 0.04;

const RADIAN: number = Math.PI / 180;

/**
 * Follow a far target from the pose where it starts, in parts.
 *
 * One long way can end in another one of several separate poses. So each equation first asks
 * only for a part of what it lacks, and each part starts at the answer of the part before. The
 * departure is counted from `near` in all of them, so the last part is the problem that was
 * asked. Bounded wishes and ranges stay as they are. A part may miss a wish, because only
 * the last one counts.
 *
 * A stretched chain that has to bend shows no way even to the first part. It leaves that pose along
 * the curve of what it misses, and the parts are counted again from there. Where nothing tells to which side it
 * has to bend and one side leads to no pose, the other one is followed as well.
 *
 * All parts before the last share half of the rounds, and what they leave belongs to it. A part that comes fast to its
 * end may pass this half, since the rounds that it has taken would be lost otherwise.
 */
export function followBase(
  problem: IPoseProblem,
  start: IPoseState,
  limit: number,
): ISolvedSteps {
  const { bodies, statements, additions, ranks } = problem;
  // Homotopy parts protect articulated chains against jumping between IK branches;
  // a rigid body's world translation is linear, so a small coupled rigid body must not collapse the scale.
  const articulatedReach: number = bodies.reduce(
    (least: number, body): number =>
      body.columns.some((column: number): boolean => column >= 0)
        ? Math.min(least, body.reach)
        : least,
    Infinity,
  );
  const reach: number = articulatedReach < Infinity
    ? articulatedReach
    : bodies.reduce(
        (most: number, body): number => Math.max(most, body.reach),
        0,
      );

  type StageResult =
    | { readonly done: true; readonly result: ISolvedSteps }
    | {
        readonly done: false;
        readonly rounds: number;
        readonly leftState: IPoseState;
        readonly leftEven: boolean;
      };

  const runStage = (stageStart: IPoseState, stageLimit: number): StageResult => {
    const lacks: Map<number, number[]> = new Map(
      [...statements, ...additions].map((number: number): [number, number[]] => [
        number,
        [],
      ]),
    );
    let parts: number = 1;
    for (const [rank, own] of stageStart.rows.entries()) {
      const { phase } = ranks[rank]!;
      if (phase !== 1 && phase !== 2) continue;
      // Pairs of solids and common masses count in every part as they are.
      for (
        const row of
        own.filter((one: IPoseRow): boolean => one.statement >= 0 && one.pair < 0)
      ) {
        const lack: number = row.lower === row.upper
          ? rowError(row) * row.tolerance
          : 0;
        lacks.get(row.statement)!.push(lack);
        parts =
          Math.max(parts, Math.ceil(Math.abs(row.unit === "deg" ? lack * RADIAN : lack / reach) / PART));
      }
    }

    const half: number = Math.floor(stageLimit / 2);
    let state: IPoseState = stageStart;
    let rounds: number = 0;
    let followed: boolean = false;
    /** Whether what is left of the way is one part at most. */
    let isNear: boolean = parts === 1;
    /** What is asked, with the joints counted whole once a part has shown that wishes for them contradict stronger ones. */
    let asked: IPoseProblem = problem;
    if (parts > 1) {
      // Adaptive homotopy continuation: double step size on easy direct steps, halve back to 1/parts on bends.
      const minStep: number = 1 / parts;
      let progress: number = 0;
      let stepSize: number = Math.min(1, parts > 4 ? 2 * minStep : minStep);
      let ceiling: number = 1;
      // Stop continuation within dimensionless 1e-9 of unit progress (well below 1/parts step granularity).
      while (progress < 1 - 1e-9 && rounds < half) {
        const nextProgress: number =
          progress + stepSize >= 1 - 0.5 * minStep ? 1 : progress + stepSize;
        if (nextProgress >= 1) break;
        const remain: number = 1 - nextProgress;
        // The number of parts can overflow, or two fractions can leave
        // exactly the same remainder. A solve at the old target can cost
        // zero rounds forever. Keep the full miss if no part was possible.
        if (remain >= 1 - progress) {
          if (progress === 0)
            return {
              done: true,
              result: { state: stageStart, rounds, stopped: "stalled", eased: false },
            };
          break;
        }
        const spared: ReadonlyMap<number, readonly number[]> = new Map(
          Array.from(
            lacks,
            ([number, own]) => [number, own.map((lack: number): number => remain * lack)] as const,
          ),
        );
        const here: IPoseState = readState(asked, state.pose, spared, true);
        const tried = tryDirect(
          asked,
          here,
          stageLimit - rounds,
          spared,
          half - rounds,
        );
        rounds += tried.rounds;
        followed = tried.state !== null;
        const reached: IPoseState | null = tried.state ?? tried.nearest ?? null;
        if (reached !== null) {
          state = reached;
          if (tried.state === null && asked === problem)
            asked = keepPosture(problem, reached);
          progress = nextProgress;
          if (tried.rounds <= 4)
            stepSize = Math.min(1 - progress, ceiling * 0.99, stepSize * 2);
          continue;
        }
        if (stepSize > minStep * 1.01) {
          ceiling = Math.min(ceiling, stepSize);
          stepSize = Math.max(minStep, stepSize * 0.5);
          continue;
        }
        if (progress === 0) {
          // Not even the shortest part has a way from here, as in a stretched chain that has to bend.
          const left = leaveSaddle(problem, stageStart, half - rounds);
          rounds += left.rounds;
          if (left.state !== null)
            return {
              done: false,
              rounds,
              leftState: left.state,
              leftEven: left.even === true,
            };
        }
        if (rounds >= half) break;
        // A part is short enough for its slopes to tell whether stronger wishes contradict those for joints.
        const stepped: ISolvedSteps = solveSteps(
          asked,
          here,
          half - rounds,
          spared,
          asked !== problem,
          asked === problem,
        );
        asked = stepped.shared ?? asked;
        ({ state } = stepped);
        rounds += stepped.rounds;
        progress = nextProgress;
      }
      isNear = 1 - progress <= 1.5 * minStep;
    }

    const last: IPoseState = readState(asked, state.pose, undefined, true);
    // Retry the direct solve only after a direct step succeeded. Otherwise
    // the same conflicting wishes can consume every round before ranks count.
    if (followed) {
      const { state: settled, met, nearest, fixed, rounds: more } = tryDirect(
        asked,
        last,
        stageLimit - rounds,
      );
      rounds += more;
      const shared: Pick<ISolvedSteps, "shared"> = asked === problem
        ? {}
        : { shared: asked };
      if (settled !== null)
        return {
          done: true,
          result: { state: settled, rounds, stopped: "settled", eased: true, ...shared },
        };
      if (met !== undefined) {
        const eased: ISolvedSteps = solveSteps(asked, met, stageLimit - rounds);
        return {
          done: true,
          result: { ...shared, ...eased, rounds: rounds + eased.rounds },
        };
      }
      if (nearest !== undefined)
        return {
          done: true,
          result: { state: nearest, rounds, stopped: "rounds", eased: false, contradicts: true, ...(fixed && { fixed }), ...shared },
        };
    }
    const stepped: ISolvedSteps = solveSteps(
      asked,
      last,
      stageLimit - rounds,
      undefined,
      asked !== problem,
      isNear && asked === problem,
    );
    return {
      done: true,
      result: {
        ...(asked === problem ? {} : { shared: asked }),
        ...stepped,
        rounds: rounds + stepped.rounds,
      },
    };
  };

  interface IFrame {
    readonly start: IPoseState;
    readonly limit: number;
    phase: "start" | "afterFirst" | "afterSecond";
    rounds: number;
    leftEven: boolean;
    first?: ISolvedSteps;
  }

  const stack: IFrame[] = [{ start, limit, phase: "start", rounds: 0, leftEven: false }];
  let returned: ISolvedSteps | null = null;
  while (stack.length > 0) {
    const frame: IFrame = stack[stack.length - 1]!;
    if (frame.phase === "start") {
      const stage: StageResult = runStage(frame.start, frame.limit);
      if (stage.done) {
        stack.pop();
        returned = stage.result;
      } else {
        frame.phase = "afterFirst";
        frame.rounds = stage.rounds;
        frame.leftEven = stage.leftEven;
        stack.push({
          start: stage.leftState,
          limit: frame.limit - stage.rounds,
          phase: "start",
          rounds: 0,
          leftEven: false,
        });
      }
    } else if (frame.phase === "afterFirst") {
      const next: ISolvedSteps = returned!;
      returned = null;
      const rounds: number = frame.rounds + next.rounds;
      const found: boolean = next.state.misses.every(
        ({ most }, rank) => ranks[rank]!.phase > 2 || isMet(most),
      );
      if (found || !frame.leftEven || rounds >= frame.limit) {
        stack.pop();
        returned = { ...next, rounds };
      } else {
        // Nothing told the side, and behind this one there is no pose.
        const back = leaveSaddle(problem, frame.start, frame.limit - rounds, true);
        const afterBack: number = rounds + back.rounds;
        if (back.state === null || afterBack >= frame.limit) {
          stack.pop();
          returned = { ...next, rounds: afterBack };
        } else {
          frame.phase = "afterSecond";
          frame.rounds = afterBack;
          frame.first = next;
          stack.push({
            start: back.state,
            limit: frame.limit - afterBack,
            phase: "start",
            rounds: 0,
            leftEven: false,
          });
        }
      }
    } else {
      const other: ISolvedSteps = returned!;
      returned = null;
      const next: ISolvedSteps = frame.first!;
      stack.pop();
      returned = {
        ...(comparePoses(other.state, next.state, 0) ? other : next),
        rounds: frame.rounds + other.rounds,
      };
    }
  }
  return returned!;
}
