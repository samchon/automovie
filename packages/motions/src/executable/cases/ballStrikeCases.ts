import { AutoMovieArchetypeRacket } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieHumanInput,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSport } from "../../templates/activity/sport/AutoMovieMotionHumanSport";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { captureBody } from "./captureBody";
import { captureFigures } from "./captureFigures";
import { capturePerformance } from "./capturePerformance";
import { requireValue } from "./requireValue";
import { captureTimes } from "./captureTimes";
import { MissingMotionFeatureInput } from "./feature/MissingMotionFeatureInput";
import { readMotionFeatureInstant } from "./feature/readMotionFeatureInstant";
import { ballStrikeCaseBall } from "./internal/ballStrikeCaseBall";
import { everydayVerdicts } from "./internal/everydayVerdicts";

/*
 * Capture cases of the ball-strike family.
 *
 * - `ball-kick`: a standing instep kick of a football lying before the right
 *   foot, 0.15 m ahead of the toes, launched at 20 m/s along the heading. It
 *   reports at `stroke` the kicking foot's toes' joint (the instep's middle)
 *   within 15 mm of the ball's surface (the issue's foot-within-15-mm bound),
 *   and no sole socket of the kicking foot below the floor by more than 10 mm
 *   at any frame.
 * - `ball-forehand`: the tennis rally's receiver set apart: a tennis racket
 *   taken up from the bench height as the gallery's receiver takes it, then a
 *   forehand return of a still tennis ball at the feed's arrival point,
 *   0.55 s in, toward the gallery's return point at 8.9 m/s. It reports at
 *   `stroke` the racket face's centre within 15 mm of the ball's surface (the
 *   kick's bound), the strings' palm side (the face's +Y, the grip being taken
 *   from the racket's -Z) facing along the return, the face's +Z (head toward
 *   handle) running across the line toward the body, so the head lies out on
 *   the racket side, and the ball leaving at the authored speed along the
 *   return (below).
 * - `ball-header`: a football hanging a quarter metre before the head's joint
 *   at its height, as the header's plan test places it, headed 0.4 s in toward
 *   a point 8 m ahead at 8 m/s, with a 0.5 s recovery (the case's choices; no
 *   study times a header). It reports at `stroke` the forehead region's point
 *   within 15 mm of the ball's surface (the kick's bound) and the ball leaving
 *   at the authored speed along the line to the point (below).
 *
 * A forehand and a header launch the ball level along the line at `speed`
 * (`Custody.strike`'s velocity aim), and a launch's path is drag-free, so the
 * ball's centre travels `speed` times 0.1 s along the line in the 0.1 s after
 * the contact; gravity moves it only off the line. Each reports that travel
 * within 10 mm (the court releases' aim bound).
 *
 * Each reports the support foot's slip at most 5 mm and no range-of-motion
 * overshoot.
 */
export function* ballStrikeCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  equipment: ballStrikeCases.IStage = {},
): Generator<IMotionCaptureCase> {
  for (const body of bodies) {
    const id = typeof body === "string" ? body : body.id;
    for (const stroke of ["forehand", "header", "kick"] as const) {
      const name = `ball-${stroke}${bodies.length === 1 ? "" : `-${id}`}`;
      const compiler = new AutoMovieCompiler();
      try {
        yield strike(compiler, body, name, stroke, equipment);
      } catch (error) {
        yield {
          name, times: [], performers: [],
          verdicts: [{ name: error instanceof MissingMotionFeatureInput ? "missing authored input" : "planned", passed: false, detail: String(error) }],
          ...(error instanceof AggregateError ? { diagnostics: error.errors } : {}),
        };
      } finally {
        compiler.close();
      }
    }
  }
}

const soles = ["heelRight", "ballRight", "toeRight", "soleRight"] as const;

function site(performer: string, key: string): Reader.IFrameRequest {
  return { type: "site", performer, path: [key] };
}

function strike(
  compiler: AutoMovieCompiler,
  body: string | IAutoMovieHumanInput,
  name: string,
  stroke: "forehand" | "header" | "kick",
  equipment: ballStrikeCases.IStage,
): IMotionCaptureCase {
  const { motion } = compiler;
  const { stage, ball, frames, touch, launch } = ballStrikeCases.stage(compiler, body, name, stroke, equipment);
  const { source, bodies } = capturePerformance(stage);
  const played = motion.author.prepare(source, { frames, shapes: ["a"], keypoints: ["a"], polygon: ["a"] });
  const reader = requireValue(played);
  const contact = readMotionFeatureInstant(reader, {
    type: "event", subject: "a", action: stroke === "kick" ? "kickBall" : stroke, event: "stroke",
  });
  if (typeof contact === "string") throw new Error(contact);
  const verdicts = everydayVerdicts.standard({ motion, reader }, "a");
  const { centre, radius } = ball;
  function check(
    name: string, request: Motion.IFrameComparison,
    judge: (value: number) => IMotionCaptureCase.IVerdict,
  ): void {
    const result = motion.audit.compareFrames(reader, request);
    verdicts.push(result.success ? judge(result.value.value)
      : { name, passed: false, detail: JSON.stringify(result.errors) });
  }
  const at = { filmSecond: contact };
  const part = stroke === "header" ? "forehead" : stroke === "kick" ? "instep" : "racket face";
  const touchName = `${part} on the ball at contact`;
  check(touchName, { first: touch, second: { type: "point", point: centre }, measure: "distance", at },
    (gap) => everydayVerdicts.within(touchName, Math.abs(gap - radius), 0.015, "mm"));
  if (stroke === "kick") {
    for (const key of soles) {
      const label = `kicking foot below the floor at ${key}`;
      check(label, {
        first: site("a", key), second: { type: "point", point: { x: 0, y: 0, z: 0 } },
        measure: "rise", at: { interval: reader.interval, rate: { numerator: 24, denominator: 1 } },
      }, (depth) => everydayVerdicts.within(label, depth, 0.01, "mm"));
    }
  }
  if (launch) {
    const { goal, speed } = launch;
    const along: Motion.IBearing = { type: "bearing", from: centre, to: goal, direction: "along" };
    if (stroke === "forehand") {
      const face = "strings' palm side along the return at contact";
      check(face, { first: touch, second: along, measure: "tilt", at },
        (angle) => ({ name: face, passed: angle < 90, detail: `${angle} deg from the return line` }));
      const shaft = "racket head out on the racket side at contact";
      check(shaft, { first: touch, second: { ...along, direction: "across" }, measure: "elevation", at },
        (angle) => ({ name: shaft, passed: angle > 0, detail: `${angle} deg toward the body` }));
    }
    const label = "ball off the authored speed along the line 0.1 s after the contact";
    check(label, {
      first: along, second: site(ball.prop.id, "grip"), measure: "projection",
      at: { filmSecond: contact + 0.1 },
    }, (distance) => everydayVerdicts.within(label, Math.abs(distance - speed * 0.1), 0.01, "mm"));
  }
  return captureFigures(compiler, reader, bodies, {
    name, times: captureTimes(reader.interval, 0.1, [[contact, "contact"]]),
    targets: [{ at: centre, radius, color: stroke === "forehand" ? 0xd8e04a : 0xe0e0e0 }],
    verdicts, diagnostics: played.warnings ?? [],
  });
}

export namespace ballStrikeCases {
  export interface IStage {
    kick?: AutoMovieMotionHumanSport.IDelivery;
    forehand?: AutoMovieMotionHumanSport.IDelivery;
    football?: ballStrikeCaseBall.Declaration;
    tennis?: ballStrikeCaseBall.Declaration;
    racket?: Omit<AutoMovieArchetypeRacket.IParams, "kind" | "id"> & { seed?: number };
  }

  export interface IStaged {
    stage: capturePerformance.IStage & { props: readonly IAutoMovieMotionPerformance.IProp[] };
    ball: ballStrikeCaseBall.IProp;
    frames: readonly Reader.IFrameRequest[];
    touch: Reader.IFrameRequest;
    launch?: { goal: IAutoMovieVector3; speed: number };
  }

  /** Shared blocking for the individual capture and the feature promises. */
  export function stage(
    compiler: AutoMovieCompiler,
    body: string | IAutoMovieHumanInput,
    name: string,
    stroke: "forehand" | "header" | "kick",
    equipment: IStage,
  ): IStaged {
    if (stroke === "forehand" && (!equipment.tennis || !equipment.racket || !equipment.forehand))
      throw new MissingMotionFeatureInput("Forehand needs tennis ball, racket, face speed and follow distance.");
    if (stroke !== "forehand" && !equipment.football)
      throw new MissingMotionFeatureInput("Missing football grip and dimensions or seed.");
    if (stroke === "kick" && !equipment.kick)
      throw new MissingMotionFeatureInput("Kick needs instep speed and follow distance.");
    const { motion } = compiler;
    const location = { file: "packages/motions/src/executable/cases/ballStrikeCases.ts", line: 108, column: 17 };
    const track = AutoMovieMotionHumanChain.subject("a");
    const actor = { subject: "a", body: captureBody(body, location) };
    const blocking = { name, location, seed: "ball", performers: [actor] };
    const props: IAutoMovieMotionPerformance.IProp[] = [];
    const frames: Reader.IFrameRequest[] = [];
    const joint = (bone: string): Reader.IFrameRequest =>
      ({ type: "joint", performer: "a", path: [bone] });
    function entry(...requests: Reader.IFrameRequest[]) {
      const rehearsal = capturePerformance({ ...blocking, name: name + "-entry", composition: track });
      const reader = requireValue(motion.author.prepare(rehearsal.source, { frames: requests }));
      const sample = requireValue(reader.read({ filmSecond: reader.interval.start }));
      const performer = sample.performers.find((row) => row.id === "a");
      return requests.map((request) => {
        const frame = performer?.frames.find((row) =>
          row.type === request.type && row.path.length === 1 && row.path[0] === request.path[0]);
        if (!frame) throw new Error(`Missing entry frame ${request.path[0]}.`);
        return frame.world.translation;
      });
    }
    let composition = track;
    let launch: { goal: IAutoMovieVector3; speed: number } | undefined;
    let touch: Reader.IFrameRequest;
    let ball: ballStrikeCaseBall.IProp;
    if (stroke === "kick") {
      const [foot, toe] = entry(joint("rightFoot"), site("a", "toeRight"));
      ball = requireValue(ballStrikeCaseBall((radius) => ({
        x: foot!.x, y: radius, z: toe!.z + 0.15 + radius,
      }), "football", equipment.football));
      composition = track.play({
        id: "kickBall", location,
        ...AutoMovieMotionHumanSport.kickBall({
          ...equipment.kick!, ball: ball.prop.id, foot: "right", backswing: 0.35, followThrough: 0.15, recovery: 0.45, speed: 20,
        }),
      });
      touch = joint("rightToes");
      frames.push(touch, ...soles.map((key) => site("a", key)));
    } else if (stroke === "header") {
      const [head] = entry(joint("head"));
      ball = requireValue(ballStrikeCaseBall(() => ({
        x: head!.x, y: head!.y, z: head!.z + 0.25,
      }), "football", equipment.football));
      launch = { goal: { x: head!.x, y: 0, z: head!.z + 8 }, speed: 8 };
      composition = track.play({
        id: "header", location,
        ...AutoMovieMotionHumanSport.header({
          ball: ball.prop.id, target: { kind: "point", frame: "world", at: launch.goal },
          impact: 0.4, recovery: 0.5, speed: launch.speed,
        }),
      });
      touch = site("a", "forehead");
      frames.push(touch);
    } else {
      ball = requireValue(ballStrikeCaseBall(() => ({ x: -0.81, y: 1.28, z: 0.55 }), "tennis", equipment.tennis));
      const { seed, ...settings } = equipment.racket!;
      props.push({
        id: "racket", location: settings.location,
        subject: AutoMovieArchetypeRacket.create({ ...settings, id: "racket", kind: "tennis" }, seed),
        frame: {
          position: { x: -0.36, y: 0.452, z: 0.19 },
          rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
        },
        points: {},
      });
      launch = { goal: { x: 0.8, y: 0, z: 5.6 }, speed: 8.9 };
      composition = track.play({
        id: "stand", location, ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
      }).play({
        id: "pickUp", location,
        ...AutoMovieMotionHumanHandling.pickUp({
          prop: "racket", hand: "right", handle: "grip", lift: 0.11,
          reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35,
          use: { tip: "sweetSpot", line: "oblique" },
        }),
      }).play({
        id: "forehand", location,
        ...AutoMovieMotionHumanSport.forehand({
          ...equipment.forehand!, tool: "racket", hand: "right", ball: ball.prop.id,
          target: { kind: "point", frame: "world", at: launch.goal },
          impact: 0.55, recovery: 0.4, speed: launch.speed,
        }),
      });
      touch = site("racket", "face");
    }
    if (launch) frames.push(site(ball.prop.id, "grip"));
    if (stroke === "forehand") frames.push(touch);
    return { stage: { ...blocking, composition, props: [ball.prop, ...props] }, ball, frames, touch, launch };
  }
}
