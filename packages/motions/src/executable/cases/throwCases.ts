import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieHumanInput,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanThrowing } from "../../templates/activity/sport/AutoMovieMotionHumanThrowing";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { THROW_CASE_BALL as BALL } from "./THROW_CASE_BALL";
import { captureBody } from "./captureBody";
import { captureFigures } from "./captureFigures";
import { capturePerformance } from "./capturePerformance";
import { requireValue } from "./requireValue";
import { captureTimes } from "./captureTimes";
import { judgeMotionFeaturePromise } from "./feature/judgeMotionFeaturePromise";
import { readMotionFeatureInstant } from "./feature/readMotionFeatureInstant";
import { THROW_CASE_SPHERE } from "./internal/THROW_CASE_SPHERE";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { throwDelivery } from "./throwDelivery";

const RADIUS = THROW_CASE_SPHERE.radius;
const STYLES = [["overarm", 6], ["underarm", 4], ["toss", 2.5]] as const;
type Stage = Partial<Record<(typeof STYLES)[number][0], { swing: throwDelivery.ISwing; give: number }>>;
const palms: Reader.IFrameRequest[] = ["palmLeft", "palmRight"].map((socket) => ({
  type: "site", performer: "b", path: [socket],
}));

/**
 * Capture three planted deliveries and catches on each selected body.
 *
 * The performance drives both people and the same rigid ball from entry to
 * receipt. The seek grid includes the native frames around release and
 * contact. The measured target and receipt come from the displayed prop,
 * and the release-rate estimate comes from the incoming grip samples.
 */
export function* throwCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  stage: Stage = {},
): Generator<IMotionCaptureCase> {
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const suffix = bodies.length === 1 ? "" : "-" + id;
    for (const [style, distance] of STYLES) {
      const name = "throw-" + style + suffix;
      const compiler = new AutoMovieCompiler();
      try {
        const settings = stage[style];
        if (!settings) {
          yield {
            name, times: [], performers: [],
            verdicts: [{
              name: "missing authored input", passed: false,
              detail: `Missing ${style} swing, elevation, approach, recovery and catch give duration.`,
            }],
          };
          continue;
        }
        const location = { file: "packages/motions/src/executable/cases/throwCases.ts", line: 61, column: 11 };
        const body = captureBody(input, location);
        const { target, delivery } = throwDelivery(compiler, body, distance, settings.swing);
        const receiver = AutoMovieMotionHumanChain.subject("b").play({
          id: "catchObject", location,
          ...AutoMovieMotionHumanThrowing.catchObject({
            partner: { performer: "a", action: "delivery" }, ball: BALL.id, give: settings.give,
            intercept: { type: "crossing", point: target },
          }),
        });
        const { source, bodies: cast } = capturePerformance({
          name, location, seed: name, props: [BALL], composition: [delivery, receiver],
          performers: [
            { subject: "a", body },
            { subject: "b", body, at: { x: 0, y: 0, z: distance }, yaw: 180 },
          ],
        });
        const ids = ["a", "b"];
        const played = compiler.motion.author.prepare(source, { frames: palms, shapes: ids, keypoints: ids, polygon: ids });
        const reader = requireValue(played);
        yield captureFigures(compiler, reader, cast, {
          ...observe(compiler.motion, reader, name, target), diagnostics: played.warnings ?? [],
        });
      } catch (error) {
        yield {
          name, times: [], performers: [],
          verdicts: [{ name: "planned", passed: false, detail: String(error) }],
          ...(error instanceof AggregateError ? { diagnostics: error.errors } : {}),
        };
      } finally {
        compiler.close();
      }
    }
  }
}

function observe(
  motion: Motion,
  reader: Reader,
  name: string,
  target: IAutoMovieVector3,
): Omit<IMotionCaptureCase, "performers"> {
  const launch = throwDelivery.release(reader);
  const release = launch.filmSecond;
  function received(event: string): number {
    const time = readMotionFeatureInstant(reader, { type: "event", subject: "b", action: "catchObject", event });
    if (typeof time === "string") throw new Error(time);
    return time;
  }
  const contact = received("contact");
  const secured = received("secured");
  const held = received("held");
  const centre = (filmSecond: number) => requireValue(reader.prop(BALL.id, { filmSecond })).position;
  const ball = { type: "root", entity: BALL.id } as const;
  const { start, end } = reader.interval;
  const checks: IMotionCaptureCase.IVerdict[] = [
    ...everydayVerdicts.standard({ motion, reader }, "a"),
    ...everydayVerdicts.standard({ motion, reader }, "b"),
    {
      name: "release, contact, secured and held in order",
      passed: release < contact && contact <= secured && secured <= held,
      detail: `${release}, ${contact}, ${secured}, ${held} s`,
    },
    judgeMotionFeaturePromise(motion, reader, {
      type: "custody", subject: "b", prop: BALL.id,
      during: { type: "at", instants: [{ type: "event", subject: "b", action: "catchObject", event: "held" }] },
    }, ["a", "b"]),
  ];
  const actual = motion.audit.compareFrames(reader, {
    first: ball, second: { type: "point", point: target }, at: { filmSecond: contact }, measure: "distance",
  });
  const actualGate = "displayed ball reaches the target at contact";
  checks.push(actual.success
    ? everydayVerdicts.within(actualGate, actual.value.value, 0.01, "mm")
    : { name: actualGate, passed: false, detail: JSON.stringify(actual.errors) });
  const planned = motion.audit.release(reader, {
    interaction: launch.id, incoming: { step: 1 / 480, until: contact, target },
  });
  const prediction = "displayed release reaches the target";
  const speed = "displayed release speed within 10 % of the plan";
  if (planned.success && planned.value.incoming) {
    const shown = planned.value.incoming;
    checks.push(
      everydayVerdicts.within(prediction, shown.miss, 0.01, "mm"),
      {
        name: speed, passed: Math.abs(shown.speed - planned.value.speed) <= 0.1 * planned.value.speed,
        detail: `${shown.speed} m/s against ${planned.value.speed} m/s`,
      },
    );
  } else {
    const detail = planned.success ? "No incoming release observation." : JSON.stringify(planned.errors);
    for (const name of [prediction, speed]) checks.push({ name, passed: false, detail });
  }
  // Both extrema are required. A gap and an intrusion violate the same shell.
  for (const first of palms) {
    const distance = (at: Motion.IFrameComparison["at"], extremum: "minimum" | "maximum", when: string) => {
      const result = motion.audit.compareFrames(reader, { first, second: ball, measure: "distance", at, extremum });
      const gate = `${first.path[0]} on the ball ${when}`;
      checks.push(result.success
        ? everydayVerdicts.within(gate, Math.abs(result.value.value - RADIUS), 0.015, "mm")
        : { name: gate, passed: false, detail: JSON.stringify(result.errors) });
    };
    distance({ filmSecond: contact }, "maximum", "at contact");
    for (const side of ["minimum", "maximum"] as const)
      distance({ interval: { start: contact, end: held }, rate: { numerator: 48, denominator: 1 } }, side, `through held (${side})`);
    distance({ filmSecond: secured }, "maximum", "at secured");
    distance({ filmSecond: held }, "maximum", "at held");
  }
  const times: IMotionCaptureCase.ITime[] = captureTimes(reader.interval, 0.075, [
    [start, "entry"],
    [(start + release) / 2, "wind-up"],
    [release, "release"],
    [(release + contact) / 2, "flight"],
    [contact, "contact"],
    [secured, "secured"],
    [held, "held"],
    ...(held < end ? [[end, "end"] as [number, string]] : []),
  ]);
  for (const event of [release, contact]) {
    for (
      let frame: number = Math.floor(event * 32) -
      1;
      frame <= Math.ceil(event * 32) + 1;
      ++frame
    ) {
      const time: number = frame / 32;
      if (
        time >= start &&
        time <= end &&
        !times.some((item) => item.time === time)
      )
        times.push({ time, label: frame + "f" });
    }
  }
  times.sort((a, b): number => a.time - b.time);
  return {
    name,
    times,
    spheres: [{ id: BALL.id, radius: RADIUS, color: 0xe88e26, centre }],
    targets: [{ at: target, radius: 0.03, color: 0xd04040 }],
    verdicts: checks,
  };
}
