import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanThrowing } from "../../templates/activity/sport/AutoMovieMotionHumanThrowing";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { THROW_CASE_BALL } from "./THROW_CASE_BALL";
import { VariationSeries } from "./VariationSeries";
import { everydayVerdicts } from "./internal/everydayVerdicts";

const BALL = THROW_CASE_BALL;

/*
 * The skill levels a variation series compares, and the takes per level.
 */
const LEVELS = ["novice", "elite"] as const;
/**
 * Capture how a planted overarm throw varies by take seed and skill.
 *
 * `throw-variation[-<body>]`: one thrower throws the held ball overarm at a
 * chest-high point 6 m ahead in eight takes of different seeds at novice and
 * at elite skill. The first novice take is drawn, with every take's right wrist
 * path as a trail (novice red, elite blue). Verdicts: each level's release
 * angles and release seconds spread, the novice's spread at least
 * `VariationSeries.RATIO` times the elite's for both (Bril et al. 2010: trial
 * scatter falls with skill); one seed replays the same release; every take's
 * displayed ball passes within 10 mm of the target, so variation keeps the
 * throw's outcome.
 */
export function* throwVariationCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  for (const id of bodies) {
    const out: IMotionCaptureCase[] = [];
    const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
    const name: string = "throw-variation" +
      (bodies.length === 1 ? "" : "-" + id);
    const capture: IMotionCaptureCase | null = FamilyCaseKit.attempt(
      out,
      name,
      (): IMotionCaptureCase => buildVariation(name, who),
    );
    if (capture !== null) out.push(capture);
    yield* out;
  }
}

const TAKES: number = 8;

/*
 * One take: its performance, release second, release angle, wrist path and
 * nearest pass of the displayed ball to the target.
 */
interface ITake {
  performance: IAutoMovieMotionHumanPerformance.IView;
  release: number;
  elevation: number;
  wrist: IAutoMovieVector3[];
  miss: number;
}

function buildVariation(
  name: string,
  who: FamilyCaseKit.IBody,
): IMotionCaptureCase {
  const arm: number = who.body.measure.upperArm + who.body.measure.forearm;
  const target: IAutoMovieVector3 = {
    x: 0,
    y: who.body.measure.chestHeight,
    z: 6 - 0.67 * arm,
  };
  function take(
    level: (typeof LEVELS)[number],
    seed: string,
  ): ITake {
    const performance: IAutoMovieMotionHumanPerformance.IView =
      FamilyCaseKit.perform(
        seed,
        [{ subject: "a", body: who.body, level }],
        AutoMovieMotionHumanChain.subject("a").play({
          name: "throwObject",
          template: AutoMovieMotionHumanThrowing.throwBall,
          params: { style: "overarm", ball: BALL.subject, target },
        }).node,
        [BALL],
      );
    const release: number = FamilyCaseKit.event(performance, "release", "a");
    const { x, y, z }: IAutoMovieVector3 =
      performance.flights(BALL.subject)[0]!.published.velocity;
    const bones: ReturnType<typeof performance.bones> = performance.bones("a");
    const wrist: IAutoMovieVector3[] = [];
    for (let t: number = 0; t <= release + 0.3; t += 1 / 48)
      wrist.push(bones(t)[AutoMovieGeometryBoneIndex.rightHand]!.worldPosition);
    const shown: ReturnType<typeof performance.prop> = performance.prop(
      BALL.subject,
    );
    let miss: number = Infinity;
    for (let t: number = release; t <= performance.end; t += 1 / 480)
      miss = Math.min(
        miss,
        AutoMovieGeometryVector3.distance(shown(t).position, target),
      );
    return {
      performance,
      release,
      elevation: (Math.atan2(y, Math.hypot(x, z)) * 180) / Math.PI,
      wrist,
      miss,
    };
  }
  const takes: Record<(typeof LEVELS)[number], ITake[]> = {
    novice: [],
    elite: [],
  };
  for (const level of LEVELS)
    for (let k: number = 0; k < TAKES; ++k)
      takes[level].push(take(level, `${name}-${k}`));
  const replay: ITake = take("novice", `${name}-0`);
  const spread = (
    level: (typeof LEVELS)[number],
    read: (t: ITake) => number,
  ): number => VariationSeries.deviation(takes[level].map(read));
  const verdicts: IMotionCaptureCase.IVerdict[] = [];
  for (const [quantity, read, unit] of [
    ["release angle", (t: ITake): number => t.elevation, "deg"],
    ["release second", (t: ITake): number => t.release, "s"],
  ] as const) {
    const novice: number = spread("novice", read);
    const elite: number = spread("elite", read);
    verdicts.push({
      name: `${quantity} spreads, the novice's at least ${VariationSeries.RATIO} times the elite's`,
      passed: elite > 0 && novice >= VariationSeries.RATIO * elite,
      detail: `novice ${novice.toFixed(4)} ${unit}, elite ${elite.toFixed(4)} ${unit}`,
    });
  }
  const first: ITake = takes.novice[0]!;
  verdicts.push({
    name: "one seed replays the same release",
    passed:
      replay.release === first.release && replay.elevation === first.elevation,
    detail: `${first.release.toFixed(4)} s at ${first.elevation.toFixed(3)} deg, replayed ${replay.release.toFixed(4)} s at ${replay.elevation.toFixed(3)} deg`,
  });
  const worst: number = Math.max(
    ...LEVELS.flatMap((level) => takes[level].map((t: ITake): number => t.miss)),
  );
  verdicts.push(
    everydayVerdicts.within(
      "every take's displayed ball passes the target",
      worst,
      0.01,
      "mm",
    ),
  );
  return {
    name,
    times: FamilyCaseKit.times(first.performance, 0.1, [
      [0, "entry"],
      [first.release, "release"],
    ]),
    performers: [FamilyCaseKit.figure(first.performance, who.man, "a")],
    trails: [
      ...takes.novice.map((t: ITake) => ({ color: 0xd04040, points: t.wrist })),
      ...takes.elite.map((t: ITake) => ({ color: 0x3a6ea5, points: t.wrist })),
    ],
    targets: [{ at: target, radius: 0.03, color: 0x40a040 }],
    verdicts,
  };
}
