import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieArchetypeRacket } from "@automovie/archetypes";

import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanForehand,
  IAutoMovieMotionHumanHeader,
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootSockets } from "../../internal/foot-support/prepareHumanFootSockets";
import { prepareHumanFootOffset } from "../../internal/jump/prepareHumanFootOffset";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSport } from "../../templates/activity/sport/AutoMovieMotionHumanSport";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { TouchVerdicts } from "./TouchVerdicts";
import { type BallDeclaration, ballStrikeCaseBall } from "./internal/ballStrikeCaseBall";
import { everydayVerdicts } from "./internal/everydayVerdicts";

interface IEquipment {
  football?: BallDeclaration;
  tennis?: BallDeclaration;
  racket?: Omit<AutoMovieArchetypeRacket.IParams, "kind" | "id"> & { seed?: number };
}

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
 * Parameter bodies: The sweep bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function* ballStrikeCases(
  bodies: readonly string[] = ["m-average"],
  equipment: IEquipment = {},
): Iterable<IMotionCaptureCase> {
  const out: IMotionCaptureCase[] = [];
  for (const id of bodies) {
    const suffix = bodies.length === 1 ? "" : `-${id}`;
    for (const [name, build] of [
      ["ball-forehand", ballForehandCase],
      ["ball-header", ballHeaderCase],
      ["ball-kick", ballKickCase],
    ] as const) {
      const result = FamilyCaseKit.attempt(out, name + suffix, () => build(id, suffix, equipment));
      if (result) out.push(result);
    }
    yield* out.splice(0);
  }
}

function ballKickCase(id: string, suffix: string, equipment: IEquipment): IMotionCaptureCase {
  const name = `ball-kick${suffix}`;
  const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
  const foot: IAutoMovieVector3 =
    who.body.rest[AutoMovieGeometryBoneIndex.rightFoot]!;
  const toe: number =
    foot.z + prepareHumanFootOffset(who.body, "right", "toe")().z;
  const preparedBall = ballStrikeCaseBall(
    (radius: number): IAutoMovieVector3 => ({
      x: foot.x,
      y: radius,
      z: toe + 0.15 + radius,
    }),
    "football",
    equipment.football,
  );
  if (!preparedBall.success) return FamilyCaseKit.declined(name, preparedBall);
  const ball = preparedBall.value;
  const { centre, radius } = ball;
  const params: IAutoMovieMotionHumanKickBall.IParams = {
    ball: "ball",
    backswing: 0.35,
    followThrough: 0.15,
    recovery: 0.45,
    speed: 20,
  };
  const planned = FamilyCaseKit.prepare(
      "ball",
      [{ subject: "a", body: who.body }],
      AutoMovieMotionHumanChain.subject("a").play({
        name: "kickBall",
        template: AutoMovieMotionHumanSport.kickBall,
        params,
      }).node,
      [ball.prop],
    );
  if (!planned.success) return FamilyCaseKit.partial(name, planned, who.man);
  const performance = planned.value;
  const contact: number = FamilyCaseKit.event(performance, "stroke");
  const bonesOf: ReturnType<typeof performance.bones> =
    performance.bones("a");
  const instep: IAutoMovieVector3 = bonesOf(contact)[
    AutoMovieGeometryBoneIndex.rightToes
  ]!.worldPosition;
  const sockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(who.body, "right");
  let under: number = Infinity;
  for (let t: number = 0; t <= performance.end + 1e-9; t += 1 / 24)
    for (const s of sockets(bonesOf(t))) under = Math.min(under, s.point.y);
  return {
    name,
    times: FamilyCaseKit.times(performance, 0.1, [[contact, "contact"]]),
    performers: [FamilyCaseKit.figure(performance, who.man)],
    targets: [{ at: centre, radius, color: 0xe0e0e0 }],
    verdicts: [
      ...everydayVerdicts.standard(performance, "a"),
      everydayVerdicts.within(
        "instep on the ball at contact",
        Math.abs(
          AutoMovieGeometryVector3.length(
            AutoMovieGeometryVector3.subtract(instep, centre),
          ) - radius,
        ),
        0.015,
        "mm",
      ),
      everydayVerdicts.within(
        "kicking foot below the floor",
        Math.max(0, -under),
        0.01,
        "mm",
      ),
    ],
  };
}

/*
 * The header case of one body.
 * Parameter id: The body's population name.
 * Parameter suffix: The case name's body suffix.
 * Returns: The case, or its refusal.
 */
function ballHeaderCase(id: string, suffix: string, equipment: IEquipment): IMotionCaptureCase {
  const name: string = `ball-header${suffix}`;
  const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
  const head: IAutoMovieVector3 =
    who.body.rest[AutoMovieGeometryBoneIndex.head]!;
  const preparedBall = ballStrikeCaseBall(
    (): IAutoMovieVector3 => ({ x: head.x, y: head.y, z: head.z + 0.25 }),
    "football",
    equipment.football,
  );
  if (!preparedBall.success) return FamilyCaseKit.declined(name, preparedBall);
  const ball = preparedBall.value;
  const { centre, radius } = ball;
  const goal: IAutoMovieVector3 = { x: head.x, y: 0, z: head.z + 8 };
  const params: IAutoMovieMotionHumanHeader.IParams = {
    ball: "ball",
    target: { kind: "point", frame: "world", at: goal },
    impact: 0.4,
    recovery: 0.5,
    speed: 8,
  };
  let performance: IAutoMovieMotionHumanPerformance.IView;
  // Process boundary: a case that throws is reported as that case's refusal, and the remaining cases still run.
  try {
    const planned = FamilyCaseKit.prepare(
      "ball",
      [{ subject: "a", body: who.body }],
      AutoMovieMotionHumanChain.subject("a").play({
        name: "header",
        template: AutoMovieMotionHumanSport.header,
        params,
      }).node,
      [ball.prop],
    );
    if (!planned.success) return FamilyCaseKit.partial(name, planned, who.man);
    performance = planned.value;
  } catch (error) {
    return FamilyCaseKit.refused(name, error);
  }
  const contact: number = FamilyCaseKit.event(performance, "stroke");
  const forehead: IAutoMovieVector3 = TouchVerdicts.preparePlace(performance, {
    subject: "a",
    body: who.body,
    region: "forehead",
  })(contact).point;
  const line: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({
    x: goal.x - centre.x,
    y: 0,
    z: goal.z - centre.z,
  });
  return {
    name,
    times: FamilyCaseKit.times(performance, 0.1, [[contact, "contact"]]),
    performers: [FamilyCaseKit.figure(performance, who.man)],
    targets: [{ at: centre, radius, color: 0xe0e0e0 }],
    verdicts: [
      ...everydayVerdicts.standard(performance, "a"),
      everydayVerdicts.within(
        "forehead on the ball at contact",
        Math.abs(
          AutoMovieGeometryVector3.length(
            AutoMovieGeometryVector3.subtract(forehead, centre),
          ) - radius,
        ),
        0.015,
        "mm",
      ),
      launchVerdict(performance, ball, line, params.speed!, contact),
    ],
  };
}

/*
 * The forehand case of one body.
 * Parameter id: The body's population name.
 * Parameter suffix: The case name's body suffix.
 * Returns: The case, or its refusal.
 */
function ballForehandCase(id: string, suffix: string, equipment: IEquipment): IMotionCaptureCase {
  const name: string = `ball-forehand${suffix}`;
  const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
  // The gallery's receiver meets the feed here (`tennis-rally`'s throw `at`).
  const preparedBall = ballStrikeCaseBall(
    (): IAutoMovieVector3 => ({ x: -0.81, y: 1.28, z: 0.55 }),
    "tennis",
    equipment.tennis,
  );
  if (!preparedBall.success) return FamilyCaseKit.declined(name, preparedBall);
  const ball = preparedBall.value;
  const { centre, radius } = ball;
  if (!equipment.racket)
    throw new Error("The tennis racket requires its own thickness, handle length and dimensions or seed.");
  const { seed, ...settings } = equipment.racket;
  const subject = AutoMovieArchetypeRacket.create({ ...settings, id: "racket", kind: "tennis" }, seed);
  const compiler = new AutoMovieCompiler();
  let face: IAutoMovieAffordance | undefined;
  try {
    const sites = compiler.model.product(subject, { type: "affordances" });
    if (!sites.success) return FamilyCaseKit.declined(name, sites);
    face = sites.value.find((site) => site.id === "face");
  } finally {
    compiler.close();
  }
  // Laid as the gallery's `ana-racket` lies on its bench, the head ahead and
  // the grip taken from above.
  const racket: IAutoMovieMotionPerformance.IProp = {
    id: "racket", location: settings.location, subject,
    frame: {
      position: { x: -0.36, y: 0.452, z: 0.19 },
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    },
    points: {},
  };
  if (face === undefined) throw new Error("The tennis racket has no face");
  const goal: IAutoMovieVector3 = { x: 0.8, y: 0, z: 5.6 };
  const params: IAutoMovieMotionHumanForehand.IParams = {
    tool: "racket",
    ball: "ball",
    target: { kind: "point", frame: "world", at: goal },
    impact: 0.55,
    recovery: 0.4,
    speed: 8.9,
  };
  let performance: IAutoMovieMotionHumanPerformance.IView;
  // Process boundary: a case that throws is reported as that case's refusal, and the remaining cases still run.
  try {
    const planned = FamilyCaseKit.prepare(
      "ball",
      [{ subject: "a", body: who.body }],
      AutoMovieMotionHumanChain.subject("a")
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.3 },
        })
        .play({
          name: "pickUp",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: {
            prop: "racket",
            handle: "grip",
            lift: 0.11,
            use: { tip: "sweetSpot", line: "oblique" },
          },
        })
        .play({
          name: "forehand",
          template: AutoMovieMotionHumanSport.forehand,
          params,
        }).node,
      [ball.prop, racket],
    );
    if (!planned.success) return FamilyCaseKit.partial(name, planned, who.man);
    performance = planned.value;
  } catch (error) {
    return FamilyCaseKit.refused(name, error);
  }
  const contact: number = FamilyCaseKit.event(performance, "stroke");
  const held: IAutoMovieRigidTransform = performance.prop("racket")(contact);
  const at: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    held.position,
    AutoMovieGeometryQuaternion.rotateVector(held.rotation, face.frame.translation),
  );
  const turn: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    held.rotation,
    face.frame.rotation,
  );
  const normal: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(turn, {
    x: 0,
    y: 1,
    z: 0,
  });
  const shaft: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(turn, {
    x: 0,
    y: 0,
    z: 1,
  });
  const line: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({
    x: goal.x - centre.x,
    y: 0,
    z: goal.z - centre.z,
  });
  // Across the line toward the body, the side away from the right hand.
  const across: IAutoMovieVector3 = { x: line.z, y: 0, z: -line.x };
  const degrees = (a: IAutoMovieVector3, b: IAutoMovieVector3): string =>
    (
      (Math.acos(
        Math.max(-1, Math.min(1, AutoMovieGeometryVector3.dot(a, b))),
      ) *
        180) /
      Math.PI
    ).toFixed(1);
  return {
    name,
    times: FamilyCaseKit.times(performance, 0.1, [[contact, "contact"]]),
    performers: [FamilyCaseKit.figure(performance, who.man)],
    targets: [{ at: centre, radius, color: 0xd8e04a }],
    verdicts: [
      ...everydayVerdicts.standard(performance, "a"),
      everydayVerdicts.within(
        "racket face on the ball at contact",
        Math.abs(
          AutoMovieGeometryVector3.length(
            AutoMovieGeometryVector3.subtract(at, centre),
          ) - radius,
        ),
        0.015,
        "mm",
      ),
      {
        name: "strings' palm side along the return at contact",
        passed: AutoMovieGeometryVector3.dot(normal, line) > 0,
        detail: `${degrees(normal, line)} deg from the return line`,
      },
      {
        name: "racket head out on the racket side at contact",
        passed: AutoMovieGeometryVector3.dot(shaft, across) > 0,
        detail: `head-to-handle ${degrees(shaft, across)} deg from across the line toward the body`,
      },
      launchVerdict(performance, ball, line, params.speed!, contact),
    ],
  };
}

/*
 * The verdict that a struck ball leaves at the authored speed along the level
 * line: its centre's travel along the line in the 0.1 s after the contact,
 * against `speed` times 0.1 s, within 10 mm. The centre is read through the
 * ball's turn, since its root lies off the centre.
 * Parameter performance: The performance.
 * Parameter ball: The struck ball, still until the contact.
 * Parameter line: The level unit line of the launch.
 * Parameter speed: The authored launch speed, metres per second.
 * Parameter contact: The contact second.
 * Returns: The verdict.
 */
function launchVerdict(
  performance: IAutoMovieMotionHumanPerformance.IView,
  ball: Extract<ReturnType<typeof ballStrikeCaseBall>, { success: true }>["value"],
  line: IAutoMovieVector3,
  speed: number,
  contact: number,
): IMotionCaptureCase.IVerdict {
  const offset: IAutoMovieVector3 = ball.shapes[0].transform.position;
  const after: IAutoMovieRigidTransform = performance.prop(ball.prop.id)(
    contact + 0.1,
  );
  const centre: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    after.position,
    AutoMovieGeometryQuaternion.rotateVector(after.rotation, offset),
  );
  const moved: number = AutoMovieGeometryVector3.dot(
    AutoMovieGeometryVector3.subtract(centre, ball.centre),
    line,
  );
  return everydayVerdicts.within(
    "ball off the authored speed along the line 0.1 s after the contact",
    Math.abs(moved - speed * 0.1),
    0.01,
    "mm",
  );
}
