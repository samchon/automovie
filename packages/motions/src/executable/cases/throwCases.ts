import {
  AutoMovieEngineAir,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropLaunch,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { ORIGIN } from "../../internal/reference-frames/ORIGIN";
import { AutoMovieMotionHumanThrowing } from "../../sport/AutoMovieMotionHumanThrowing";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { VariationSeries } from "./VariationSeries";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { prepareMotionCaseSocket } from "./internal/prepareMotionCaseSocket";

const RADIUS: number = 0.085;
const BALL: IAutoMovieMotionHumanProp = {
  subject: "ball",
  frame: ORIGIN,
  points: {},
  held: { subject: "a", side: "right", site: "grip" },
  affordances: [
    {
      id: "grip",
      kind: "handle",
      frame: AutoMovieEngineTransform.identity(),
      extent: null,
      grip: "power",
      aperture: 2 * RADIUS,
    },
  ],
  shapes: [
    {
      id: "ball",
      kind: "sphere",
      material: "rubber",
      transform: ORIGIN,
      radius: RADIUS,
    },
  ],
  body: { mass: 0.29, centerOfMass: null, restitution: 0.6 },
};

const STYLES: readonly [AutoMovieMotionHumanThrowing.IStyledThrow["style"], number][] = [
  ["overarm", 6],
  ["underarm", 4],
  ["toss", 2.5],
];

/**
 * Capture three planted deliveries and catches on each selected body.
 *
 * The performance drives both people and the same rigid ball from entry to
 * receipt. The seek grid includes the native frames around release and
 * contact. The measured target and receipt come from the displayed prop,
 * and the release-rate estimate comes from the incoming grip samples.
 */
export function* throwCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  const out: IMotionCaptureCase[] = [];
  for (const id of bodies) {
    const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
    const suffix: string = bodies.length === 1 ? "" : "-" + id;
    for (const [style, distance] of STYLES) {
      const name: string = "throw-" + style + suffix;
      const capture: IMotionCaptureCase | null = FamilyCaseKit.attempt(
        out,
        name,
        (): IMotionCaptureCase => build(name, who, style, distance),
      );
      if (capture !== null) out.push(capture);
    }
    // Release this body's performances before the next body is built.
    yield* out.splice(0);
  }
  yield* out;
}

function build(
  name: string,
  who: FamilyCaseKit.IBody,
  style: AutoMovieMotionHumanThrowing.IStyledThrow["style"],
  distance: number,
): IMotionCaptureCase {
  const arm: number = who.body.measure.upperArm + who.body.measure.forearm;
  const target: IAutoMovieVector3 = {
    x: 0,
    y: who.body.measure.chestHeight,
    z: distance - 0.67 * arm,
  };
  const delivery: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "throwObject",
      anchor: "delivery",
      template: AutoMovieMotionHumanThrowing.throwBall,
      params: { style, ball: BALL.subject, target, side: "right" },
    });
  const receiver: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject("b")
    .play({
      name: "catchObject",
      template: prepareReception,
      params: { target },
      catching: { prop: BALL.subject, hands: ["left", "right"] },
    });
  const performance: IAutoMovieMotionHumanPerformance.IView = FamilyCaseKit.perform(
    name,
    [
      { subject: "a", body: who.body },
      {
        subject: "b",
        body: who.body,
        at: { x: 0, y: 0, z: distance },
        yaw: 180,
      },
    ],
    delivery.with(receiver).node,
    [BALL],
  );

  const flight = performance.flights(BALL.subject)[0]!;
  const release: number = FamilyCaseKit.event(performance, "release", "a");
  const contact: number = FamilyCaseKit.event(performance, "contact", "b");
  const held: number = FamilyCaseKit.event(performance, "held", "b");
  const shown: ReturnType<typeof performance.prop> = performance.prop(
    BALL.subject,
  );
  const centre = (t: number): IAutoMovieVector3 => shown(t).position;
  const palms: readonly ((t: number) => IAutoMovieVector3)[] =
    (["palmLeft", "palmRight"] as const).map((socket) =>
      prepareMotionCaseSocket(who.body, performance, "b", socket),
    );
  function palmGap(t: number): number {
    const at: IAutoMovieVector3 = centre(t);
    return Math.max(...palms.map((palm): number =>
      Math.abs(AutoMovieEngineVector3.distance(palm(t), at) - RADIUS),
    ));
  }

  // Use the three incoming displayed ball positions to estimate the grip's
  // release rate without reading the published launch's velocity.
  const h: number = 1 / 480;
  const point: IAutoMovieVector3 = centre(release);
  const recent: IAutoMovieVector3 = centre(release - h);
  const earlier: IAutoMovieVector3 = centre(release - 2 * h);
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(point, recent),
        3,
      ),
      AutoMovieEngineVector3.subtract(earlier, recent),
    ),
    1 / (2 * h),
  );
  const displayed: ReturnType<typeof AutoMovieEngineAir.prepareProjectile> =
    AutoMovieEngineAir.prepareProjectile({
      origin: point,
      velocity,
      gravity: AutoMovieEngineGravity.DOWN,
    });
  const planned: number = AutoMovieEngineVector3.length(
    flight.published.velocity,
  );
  const shownSpeed: number = AutoMovieEngineVector3.length(velocity);
  let kept: number = palmGap(held);
  for (let t: number = contact; t < held; t += 1 / 48)
    kept = Math.max(kept, palmGap(t));

  const times: IMotionCaptureCase.ITime[] = FamilyCaseKit.times(performance, 0.075, [
    [0, "entry"],
    [release / 2, "wind-up"],
    [release, "release"],
    [(release + contact) / 2, "flight"],
    [contact, "contact"],
    [FamilyCaseKit.event(performance, "secured", "b"), "secured"],
    [held, "held"],
    ...(held < performance.end ? [[performance.end, "end"] as [number, string]] : []),
  ]);
  for (const event of [release, contact]) {
    for (let frame: number = Math.floor(event * 32) - 1; frame <= Math.ceil(event * 32) + 1; ++frame) {
      const time: number = frame / 32;
      if (time >= 0 && time <= performance.end && !times.some((item) => item.time === time))
        times.push({ time, label: frame + "f" });
    }
  }
  times.sort((a, b): number => a.time - b.time);
  return {
    name,
    times,
    performers: [
      FamilyCaseKit.figure(performance, who.man, "a"),
      FamilyCaseKit.figure(performance, who.man, "b"),
    ],
    spheres: [{ id: BALL.subject, radius: RADIUS, color: 0xe88e26, centre }],
    targets: [{ at: target, radius: 0.03, color: 0xd04040 }],
    verdicts: [
      ...everydayVerdicts.standard(performance, "a", who.body),
      ...everydayVerdicts.standard(performance, "b", who.body),
      everydayVerdicts.within(
        "displayed release reaches the target",
        AutoMovieEngineVector3.distance(
          displayed(contact - release).position,
          target,
        ),
        0.01,
        "mm",
      ),
      everydayVerdicts.within(
        "displayed ball reaches the target at contact",
        AutoMovieEngineVector3.distance(centre(contact), target),
        0.01,
        "mm",
      ),
      {
        name: "displayed release speed within 10 % of the plan",
        passed: Math.abs(shownSpeed - planned) <= 0.1 * planned,
        detail: shownSpeed.toFixed(2) + " m/s against " + planned.toFixed(2) + " m/s",
      },
      everydayVerdicts.within(
        "palms on the ball at contact",
        palmGap(contact),
        0.015,
        "mm",
      ),
      everydayVerdicts.within(
        "palms on the ball through held",
        kept,
        0.015,
        "mm",
      ),
    ],
  };
}

interface IReception {
  target: IAutoMovieVector3;
}

function prepareReception(
  context: IAutoMovieMotionHumanActionContext<IReception>,
): IAutoMovieMotionHumanPrepared {
  const source: IAutoMovieMotionHumanPlacedAction = context.action("delivery");
  const launch: IAutoMovieMotionPropLaunch = source.motion.launches[0]!;
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    context.params.target,
    launch.point,
  );
  const { x, z }: IAutoMovieVector3 = launch.velocity;
  // The fixture's sphere is centred on its origin and its horizontal
  // velocity is constant. Use the instant of crossing the target plane.
  const intercept: number = (delta.x * x + delta.z * z) / (x * x + z * z);
  return AutoMovieMotionHumanThrowing.catchObject({
    ...context,
    params: { partner: "delivery", ball: BALL.subject, intercept },
  });
}

/*
 * The skill levels a variation series compares, and the takes per level.
 */
const LEVELS = ["novice", "elite"] as const;
const TAKES: number = 8;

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
    const name: string = "throw-variation" + (bodies.length === 1 ? "" : "-" + id);
    const capture: IMotionCaptureCase | null = FamilyCaseKit.attempt(
      out,
      name,
      (): IMotionCaptureCase => buildVariation(name, who),
    );
    if (capture !== null) out.push(capture);
    yield* out;
  }
}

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
      wrist.push(bones(t)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition);
    const shown: ReturnType<typeof performance.prop> = performance.prop(
      BALL.subject,
    );
    let miss: number = Infinity;
    for (let t: number = release; t <= performance.end; t += 1 / 480)
      miss = Math.min(
        miss,
        AutoMovieEngineVector3.distance(shown(t).position, target),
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
