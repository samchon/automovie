import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { BALL_SPORT_INTERRUPTS } from "../../sport/internal/BALL_SPORT_INTERRUPTS";
import { prepareBallCourtHand } from "./prepareBallCourtHand";
import { ballCourtClock } from "./ballCourtClock";
import type { BallCourtInstant } from "./BallCourtInstant";
import type { BallCourtHandKind } from "./BallCourtHandKind";
import type { IBallCourtHandTarget } from "./IBallCourtHandTarget";
import { ballCourtSphere } from "./ballCourtSphere";
import type { IBallCourtSphere } from "./IBallCourtSphere";

/** Prepare the selected court release, including its hand paths and launch. */
export function ballCourt(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IParams>,
  kind: Kind,
): IAutoMovieMotionHumanPrepared {
  const { body, params }: typeof context = context;
  const row: (typeof PHRASES)[Kind] = PHRASES[kind];
  const dribble: boolean = kind === "dribbleRelease";
  const one: boolean = dribble || kind === "handballThrow";
  const hands: readonly AutoMovieHumanSide[] = one
    ? [params.hand ?? "right"]
    : ["left", "right"];
  const phases: IAutoMovieMotionHumanPhases<BallCourtInstant> =
    ballCourtClock(context, row);
  const target: IAutoMovieVector3 | undefined = params.at;
  const prop: string | undefined = params.prop;
  if (prop === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "prop",
      value: prop,
      reason: `${kind} releases a real prop`,
      fix: "name the ball the performer is holding",
    });
  if (!dribble && target === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: target,
      reason: `${kind} needs an aim point`,
      fix: "give a world point for the flight or its first floor contact",
    });
  const ball: IBallCourtSphere = ballCourtSphere(context, prop, hands);
  const radius: number = ball.sphere.radius;
  const arm: number = body.measure.upperArm + body.measure.forearm;

  // The body's own frame at the entry: the shoulders' midpoint, held from
  // the chest the crouch carries, and the heading turned about the vertical.
  const at0 = (frame: IAutoMovieMotionFrameTarget): IAutoMovieVector3 =>
    AutoMovieMotionHumanFrame.prepareAt(context, { target: frame })(0).position;
  const chest: IAutoMovieMotionFrameTarget = { type: "link", link: "chest" };
  const shoulders: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.prepareLerp(
      at0({ type: "place", name: "shoulder", side: "left" }),
      at0({ type: "place", name: "shoulder", side: "right" }),
    )(0.5),
    at0(chest),
  );
  const heading: IAutoMovieQuaternion = headingTurn(context.entry.posture.yaw);
  // A key in the body's frame (+X left, +Y up, +Z ahead, from the shoulders'
  // midpoint), carried with the chest.
  function key(
    local: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion = IDENTITY,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "offset",
      of: chest,
      axes: "world",
      transform: {
        position: AutoMovieEngineVector3.add(
          shoulders,
          AutoMovieEngineQuaternion.rotateVector(heading, local),
        ),
        rotation,
      },
    };
  }
  // The ball's centre at a key: on the midline between two palms, or one
  // radius off a lone palm along its facing.
  const reach: Readonly<
    Record<AutoMovieHumanSide, ReturnType<typeof prepareBallCourtHand>>
  > = {
    left: prepareBallCourtHand(
      kind,
      "left",
      body.measure.shoulderHalfWidth,
      arm,
      radius,
    ),
    right: prepareBallCourtHand(
      kind,
      "right",
      body.measure.shoulderHalfWidth,
      arm,
      radius,
    ),
  };
  function centre(u: number, follow: number): IAutoMovieVector3 {
    const { offset, facing }: IBallCourtHandTarget = reach[hands[0]!](
      u,
      follow,
    );
    return one
      ? AutoMovieEngineVector3.add(
          offset,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.normalize(facing),
            radius,
          ),
        )
      : { x: 0, y: offset.y, z: offset.z };
  }
  // The open palm at a key, facing the phrase's way.
  function palm(
    side: AutoMovieHumanSide,
    u: number,
    follow: number,
  ): IAutoMovieMotionHumanEffectorGoal {
    const { offset, facing }: IBallCourtHandTarget = reach[side](u, follow);
    return {
      effector: { type: "hand", side },
      target: key(
        offset,
        AutoMovieEngineQuaternion.multiply(
          heading,
          facingUp(AutoMovieEngineVector3.normalize(facing)),
        ),
      ),
      track: "live",
    };
  }
  function held(u: number, follow: number): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector: { type: "held", prop: prop! },
      // The ball is placed, held as the hands took it, and the hands turn as
      // the arms need: its own turn is no part of the phrase.
      tolerance: { rotation: { type: "angle", degrees: 180 } },
      target: key(centre(u, follow)),
      track: "live",
    };
  }
  // A hand that holds the ball carries it to the chamber and the release. A
  // free hand lays its open palm on the ball's side there.
  const stages = (
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanReach.IStage<BallCourtInstant>[] =>
    !holding(side)
      ? [
          { type: "goal", goal: palm(side, 0, 0), start: "ready" },
          { type: "goal", goal: palm(side, 1, 0), start: "stroke" },
          {
            type: "goal",
            goal: palm(side, 1, 1),
            start: "strokeEnd",
            end: "relax",
          },
        ]
      : [
          { type: "goal", goal: held(0, 0), start: "ready" },
          { type: "goal", goal: held(1, 0), start: "stroke" },
          {
            type: "goal",
            goal: palm(side, 1, 1),
            start: "strokeEnd",
            end: "relax",
          },
        ];

  // The hands that hold the ball as the phrase enters carry it; a hand that
  // does not takes the ball's grip site by the chamber and opens on it at the
  // release, so a ball picked up in one hand is passed with two.
  const holding = (side: AutoMovieHumanSide): boolean =>
    context.entry.holds[side] === prop;
  const carriers: readonly AutoMovieHumanSide[] = hands.filter(holding);
  const extend: boolean = kind === "setShot" || kind === "handballThrow";
  const arms: IAutoMovieMotionHumanPreparedPart[] = hands.map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedPart =>
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side,
        stages: stages(side),
        back: "end",
        shape: "flat",
        recourse: [],
      }),
  );
  const parts: IAutoMovieMotionHumanPreparedPart[] = [
    // The knees give over the preparation and rise at the throw or return.
    AutoMovieMotionHumanTrunk.crouch(context, {
      phases,
      start: "start",
      end: extend ? "stroke" : "end",
      rise: phases.time("ready"),
      fall: extend
        ? phases.time("stroke") - phases.time("strokeStart")
        : phases.end - phases.time("relax"),
      depth: row.depth * body.measure.stature,
      pitch: row.lean,
    }),
    ...arms,
  ];
  if (target !== undefined)
    parts.push(
      AutoMovieMotionHumanLook.at(context, {
        phases,
        start: "start",
        end: "end",
        target: { type: "world", transform: { position: target, rotation: IDENTITY } },
        recruit: "head",
        track: "frozen",
      }),
    );
  parts.push(
    AutoMovieMotionHumanCustody.launch(context, {
      phases,
      prop,
      sides: carriers,
      time: "stroke",
      aim: aim(context, ball, kind, row, target),
    }),
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts,
    decisive: "stroke",
    interrupts: BALL_SPORT_INTERRUPTS,
  });
}

/**
 * Where the released ball goes. A pass, a shot or a throw passes the aim
 * point the phrase's flight seconds after the release (a bounce pass's centre
 * one radius above its floor point), exactly: the launch's tolerance is 0. A
 * dribble's push sends the ball straight down hard enough that its rebound
 * comes back to the hand: from e² (v² + 2 g d) = 2 g d over the held centre's
 * drop d to the floor, v = √(2 g d (1 / e² − 1)); a ball that declares no
 * restitution takes the provisional push of 1.3 √(g arm).
 */
function aim(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IParams>,
  ball: IBallCourtSphere,
  kind: Kind,
  row: (typeof PHRASES)[Kind],
  target: IAutoMovieVector3 | undefined,
): IAutoMovieMotionHumanCustody.IAim<BallCourtInstant> {
  if (kind === "dribbleRelease" || target === undefined) {
    const g: number = AutoMovieEngineGravity.STANDARD;
    const point: IAutoMovieVector3 = ball.reader.frame(context.offset).position;
    const drop: number = point.y + ball.sphere.centre.y - ball.sphere.radius;
    const restitution: number | undefined = ball.reader.prop.body?.restitution;
    const arm: number =
      context.body.measure.upperArm + context.body.measure.forearm;
    const push: number =
      restitution !== undefined && restitution > 0 && restitution < 1
        ? Math.sqrt(2 * g * drop * (1 / restitution ** 2 - 1))
        : 1.3 * Math.sqrt(g * arm);
    return { type: "velocity", velocity: { x: 0, y: -push, z: 0 } };
  }
  return {
    type: "target",
    target: {
      type: "world",
      transform: {
        position:
          kind === "bouncePass"
            ? { ...target, y: target.y + ball.sphere.radius }
            : target,
        rotation: IDENTITY,
      },
    },
    duration: context.params.flightDuration ?? row.flight,
    tolerance: 0,
  };
}

/**
 * The turn that lays a palm's outward +Y along a unit facing.
 */
function facingUp(facing: IAutoMovieVector3): IAutoMovieQuaternion {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(up, facing);
  const sine: number = AutoMovieEngineVector3.length(axis);
  const cosine: number = AutoMovieEngineVector3.dot(up, facing);
  if (sine < 1e-9)
    return cosine > 0
      ? IDENTITY
      : DOWNWARD;
  return AutoMovieEngineQuaternion.prepareAxisAngle(
    AutoMovieEngineVector3.scale(axis, 1 / sine),
  )((Math.atan2(sine, cosine) * 180) / Math.PI);
}

/**
 * The identity rotation.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * The court phrases handled by this planner.
 */
type Kind = BallCourtHandKind;



const headingTurn = AutoMovieEngineQuaternion.prepareAxisAngle({
  x: 0,
  y: 1,
  z: 0,
});



const DOWNWARD: IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(180);

/**
 * The record of `IPHRASESEntryItem`'s site.
 */
type IPHRASESEntryItem = {
  depth: number;
  lean: number;
  prepare: number;
  attack: number;
  flight: number;
};

/**
 * Planted motion parameters. Depth scales by stature; lean is forward degrees.
 * Durations are provisional seconds.
 */
const PHRASES: Readonly<Record<Kind, IPHRASESEntryItem>> = {
  dribbleRelease: {
    depth: 0.04,
    lean: 14,
    prepare: 0.36,
    attack: 0.21,
    flight: 0,
  },
  chestPass: {
    depth: 0.025,
    lean: 6,
    prepare: 0.37,
    attack: 0.24,
    flight: 0.42,
  },
  bouncePass: {
    depth: 0.04,
    lean: 11,
    prepare: 0.39,
    attack: 0.25,
    flight: 0.28,
  },
  setShot: { depth: 0.06, lean: 6, prepare: 0.45, attack: 0.35, flight: 0.88 },
  handballThrow: {
    depth: 0.035,
    lean: 12,
    prepare: 0.48,
    attack: 0.22,
    flight: 0.33,
  },
};
