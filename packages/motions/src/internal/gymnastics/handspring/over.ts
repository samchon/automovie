import { AutoMovieEngineMotionSampling, AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanHandspring, IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanBody, IAutoMovieResolveCenterOfMass, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanExerciseKey, AutoMovieHumanoidBone, IAutoMovieResolvedBones, IAutoMovieMotionHumanContactWindow, IAutoMovieMotionHumanGymnasticsWheel, IAutoMovieVector3, IAutoMovieMotionEvent } from "@automovie/interface";
import { JUMP_ABSORB } from "../../jump/JUMP_ABSORB";
import { JUMP_RISE } from "../../jump/JUMP_RISE";
import { standEntry } from "../../locomotion/standEntry";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { exerciseKeyMirror } from "../../exercise-keys/exerciseKeyMirror";
import { exerciseKeyStanding } from "../../exercise-keys/exerciseKeyStanding";
import { exerciseKeyPosed } from "../../exercise-keys/exerciseKeyPosed";
import { prepareExerciseKeyMean } from "../../exercise-keys/prepareExerciseKeyMean";
import { prepareExerciseKeyBlend } from "../../exercise-keys/prepareExerciseKeyBlend";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareStrikingTrunkBones } from "../../striking-body/prepareStrikingTrunkBones";
import { prepareGymnasticsRollingWheel } from "../../gymnastics-wheel/prepareGymnasticsRollingWheel";
import { readGymnasticsWheelContacts } from "../../gymnastics-wheel/readGymnasticsWheelContacts";
import { readGymnasticsWheelLaidHeight } from "../../gymnastics-wheel/readGymnasticsWheelLaidHeight";
import { handspringLanding } from "../handspringLanding";
import { prepareGymnasticsPlacement } from "../../gymnastics-support/prepareGymnasticsPlacement";

import { model as gymnasticsFlightModel } from "../../airborne-motion/gymnastics-flight/model";
import { lunged as handspringKeysLunged } from "../handspring-keys/lunged";
import { arched as handspringKeysArched } from "../handspring-keys/arched";
import { REACH as HANDSPRING_REACH } from "./REACH";
import { RELEASE as HANDSPRING_RELEASE } from "./RELEASE";
import { STEP as HANDSPRING_STEP } from "./STEP";
import { prepareCentre as gymnasticsFlightPrepareCentre } from "../../airborne-motion/gymnastics-flight/prepareCentre";
import { LAND as HANDSPRING_LAND } from "./LAND";
import { fall as gymnasticsFlightFall } from "../../airborne-motion/gymnastics-flight/fall";
import { RATE as SALTO_RATE } from "../salto/RATE";
import { prepareAt as gymnasticsFlightPrepareAt } from "../../airborne-motion/gymnastics-flight/prepareAt";
import type { OverContactsPart } from "./OverContactsPart";

/*
 * A front handspring: from standing, the body reaches forward into a lunge,
 * turns head over heels in pitch over its hands, leaves them and flies to its
 * feet, landing arched and rising to stand.
 *
 * Two phases, each turning about one axis, the body's left one:
 *
 * 1. Supported: the body rolls as a wheel (`GymnasticsWheel`) over its feet, its
 *    leading foot and its two hands, its shape going from standing to the lunge
 *    `lunged` by the angle `REACH` and from there to the arched line `arched`
 *    by `RELEASE`, where the hands leave. The angle grows with constant angular
 *    acceleration from rest, so it arrives at the release with the rate the
 *    flight keeps.
 * 2. Flight: the centre of mass follows the parabola of the velocity the wheel
 *    gave it at the release, and the arched body keeps turning at the release's
 *    rate, its kept angular momentum, until the centre comes down to the height
 *    it has standing arched at `LAND`. That rate is the one whose turn over
 *    that flight time brings the body from `RELEASE` to `LAND`, found by
 *    bisection, since the flight time itself grows with the rate the wheel
 *    throws the centre at.
 *
 * Landing, the feet are planted where they came down, the body absorbs and
 * rises to stand over the jump's `ABSORB` and `RISE` seconds while its tip
 * comes up from `LAND`, the arched landing of the skill, with the root carrying
 * the touchdown velocity out.
 *
 * A rate past the salto's bound (`salto.RATE`) is refused. With the hands on a
 * prop's `surface` the same law is the vault (`vault`).
 *
 * First pass: the body is rigid through the flight (no repulsion from the
 * shoulders, no change of shape), so its pitch rate and its centre's speed are
 * tied by the wheel's radius and the flight is longer and faster than a
 * gymnast's, who shortens the body and pushes off the hands; the hands and feet
 * are carried by the shape and not laid flat by a solve.
 *
 * Events: `handsDown`, `release` (the hands leave), `touchdown`, `settled` and
 * `relax`.
 */

/**
 * Plan a front handspring whose hands land on a surface.
 * Parameter context: The action's context.
 * Parameter surface: What the hands land on.
 * Parameter landingSurface: Where the feet land. Omitted uses the entry's ground
 * height.
 * Returns: The plan.
 * When the hands do not come down before the release,
 * come down off the surface, or no rate up to the bound lands the body.
 */
export function over(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandspring.IParams>,
  surface: IAutoMovieMotionHumanHandspring.ISurface,
  landingSurface?: IAutoMovieMotionHumanHandspring.ISurface,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const model: IAutoMovieResolveCenterOfMass.IModel =
    gymnasticsFlightModel(body);
  const left: boolean = context.params.lead !== "right";
  const standing: IAutoMovieMotionHumanPosture = standEntry(context);
  const yaw: number = standing.yaw;
  const makeKey = prepareExerciseKeyFrom(body);
  const lunge: IAutoMovieMotionHumanExerciseKey.IKey =
    handspringKeysLunged(makeKey);
  const reached: IAutoMovieMotionHumanExerciseKey.IKey = left
    ? lunge
    : exerciseKeyMirror(lunge);
  const line: IAutoMovieMotionHumanExerciseKey.IKey =
    handspringKeysArched(makeKey);
  const stood: IAutoMovieMotionHumanExerciseKey.IKey =
    exerciseKeyStanding(body);
  const entering = prepareExerciseKeyBlend(stood, reached);
  const arching = prepareExerciseKeyBlend(reached, line);
  const rising = prepareExerciseKeyBlend(line, stood);
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();

  // The shape at an angle of forward tip.
  function shaped(angle: number): IAutoMovieMotionHumanPosture {
    return {
      ...exerciseKeyPosed(
        angle <= HANDSPRING_REACH
          ? entering(share(angle / HANDSPRING_REACH))
          : arching(share((angle - HANDSPRING_REACH) / (HANDSPRING_RELEASE - HANDSPRING_REACH))),
        yaw,
      ),
      pitch: angle,
    };
  }

  // The spokes: both feet, the leading foot, the other, both hands.
  const footBones: readonly AutoMovieHumanoidBone[] = [
    "leftFoot",
    "rightFoot",
  ];
  const entered: IAutoMovieResolvedBones = preparePoseBones(
    body,
    footBones,
  )(context.entry.pose);
  const ankle: number =
    (entered[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition.y +
      entered[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition.y) /
    2;
  const ground: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "ground",
  };
  const riseOfMat: number =
    landingSurface === undefined
      ? 0
      : landingSurface.height - (ankle - body.measure.ankleHeight);
  const spokes: IAutoMovieMotionHumanGymnasticsWheel.ISpoke[] = [
    { bones: ["leftFoot", "rightFoot"], height: ankle, support: ground },
    {
      bones: [left ? "leftFoot" : "rightFoot"],
      height: ankle,
      support: ground,
    },
    {
      bones: [left ? "rightFoot" : "leftFoot"],
      height: ankle,
      support: ground,
    },
    {
      bones: ["leftHand", "rightHand"],
      height: surface.height + readGymnasticsWheelLaidHeight(body),
      support: surface.support,
    },
  ];
  const hands: number = 3;
  const wheel: IAutoMovieMotionHumanGymnasticsWheel.IWheel =
    prepareGymnasticsRollingWheel({
      body,
      shaped,
      spokes,
      start: standing.root,
      until: HANDSPRING_RELEASE,
      step: HANDSPRING_STEP,
    });
  function placedAt(angle: number): IAutoMovieMotionHumanPosture {
    return {
      ...shaped(angle),
      root: wheel.root(angle),
    };
  }

  // The hands must bear by the release, on the surface.
  const down: IAutoMovieMotionHumanGymnasticsWheel.IRow | undefined =
    wheel.rows.find(
      (row: IAutoMovieMotionHumanGymnasticsWheel.IRow): boolean =>
        row.bears === hands,
    );
  if (down === undefined || wheel.rows.at(-1)!.bears !== hands)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "hands",
      value: surface.height,
      reason: `the hands do not bear on a surface ${surface.height.toFixed(2)} m high by the release at ${HANDSPRING_RELEASE} degrees of tip`,
      fix: "lower the surface, or place the hands' support where the lunge reaches",
    });
  const placing: IAutoMovieResolvedBones = prepareStrikingTrunkBones(body, [
    "leftHand",
    "rightHand",
  ])(placedAt(down.angle));
  surface.within(
    AutoMovieEngineVector3.prepareLerp(
      placing[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
      placing[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
    )(0.5),
  );

  // The release: the centre and its change with the angle, per degree.
  const centre = gymnasticsFlightPrepareCentre(body, model);
  const cr: IAutoMovieVector3 = centre(placedAt(HANDSPRING_RELEASE));
  const slope: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    cr,
    centre(placedAt(HANDSPRING_RELEASE - 1)),
  );

  // The landing's centre height: the arched body at `LAND` stood on its
  // ankles.
  const landing: IAutoMovieMotionHumanPosture = {
    ...exerciseKeyPosed(line, yaw),
    pitch: HANDSPRING_LAND,
  };
  const feet: IAutoMovieVector3 = prepareExerciseKeyMean(
    body,
    footBones,
  )(landing);
  const standingOn: IAutoMovieMotionHumanPosture = {
    ...landing,
    root: { x: 0, y: ankle + riseOfMat - feet.y, z: 0 },
  };
  const height: number = centre(standingOn).y;

  // The rate, degrees a second, whose turn over the fall time reaches the
  // landing tip.
  const turn: number = HANDSPRING_LAND - HANDSPRING_RELEASE;
  function miss(rate: number): number {
    const t: number | null = gymnasticsFlightFall(
      cr.y,
      slope.y * rate,
      height,
    );
    return t === null ? -turn : rate * t - turn;
  }
  // No rate the body can turn at (the salto's bound) lands it: the turn it
  // makes at the bound falls short. A higher top to push from gives the
  // flight more time; the floor has no other surface, so a floor
  // handspring is refused on the base it is thrown from.
  const bound: number = SALTO_RATE * 360;
  const boundMiss: number = miss(bound);
  if (boundMiss < 0) {
    const reached: number = boundMiss + turn;
    const prop: boolean = surface.support.kind === "prop";
    throw new AutoMovieMotionHumanRefusal({
      kind: prop ? "reach" : "base",
      axis: prop ? "on" : "base",
      value: prop ? surface.height : reached,
      feasible: prop
        ? {
            kind: "range",
            minimum: surface.height,
            maximum: null,
            unit: "m",
            open: "minimum",
          }
        : { kind: "range", minimum: turn, maximum: null, unit: "degrees" },
      reason: `turning at its fastest, ${bound} degrees a second, the body turns ${reached.toFixed(0)} of the ${turn} degrees from ${HANDSPRING_RELEASE} to ${HANDSPRING_LAND} before its centre comes down${prop ? `, pushing from a top ${surface.height.toFixed(2)} m high` : " from the floor"}`,
      fix: prop
        ? "vault from a higher top, whose push gives the flight the time to turn"
        : "throw it over a vault's top (`vault`), whose push gives the flight the time to turn, or answer with a round-off or a salto",
    });
  }
  let low: number = 1;
  let high: number = bound;
  for (let i: number = 0; i < 40; i++) {
    const middle: number = (low + high) / 2;
    if (miss(middle) < 0) low = middle;
    else high = middle;
  }
  const rate: number = high;
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    slope,
    rate,
  );
  const flight: number = gymnasticsFlightFall(cr.y, velocity.y, height)!;

  // Timing: constant angular acceleration from rest to the release's rate.
  const support: number = (2 * HANDSPRING_RELEASE) / rate;
  const touchdown: number = support + flight;
  const settled: number = touchdown + JUMP_ABSORB;
  const duration: number = settled + JUMP_RISE;
  function angleAt(t: number): number {
    return HANDSPRING_RELEASE * Math.min(1, t / support) ** 2;
  }
  function ratio(angle: number): number {
    return (support * Math.sqrt(angle / HANDSPRING_RELEASE)) / duration;
  }

  // The flight posture at the seconds since the release.
  const placeFlight: ReturnType<typeof prepareGymnasticsPlacement> =
    prepareGymnasticsPlacement(body, model, exerciseKeyPosed(line, yaw));
  const flightAt = gymnasticsFlightPrepareAt(cr, velocity);
  function flying(t: number): IAutoMovieMotionHumanPosture {
    return placeFlight(
      { yaw: yaw + line.yaw, pitch: HANDSPRING_RELEASE + rate * t, roll: line.roll },
      flightAt(t),
    );
  }

  const after: ReturnType<typeof handspringLanding> = handspringLanding({
    body,
    standing,
    entered,
    footBones,
    landingSurface,
    riseOfMat,
    yaw,
    flying,
    flight,
    rising,
    land: HANDSPRING_LAND,
  });

  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    ...readGymnasticsWheelContacts(wheel, spokes, ratio),
    ...(["leftFoot", "rightFoot"] as const).map(
      (part: OverContactsPart): IAutoMovieMotionHumanContactWindow => ({
        part,
        kind: "plant",
        start: touchdown / duration,
        end: 1,
        support: landingSurface?.support ?? ground,
      }),
    ),
  ];
  const events: IAutoMovieMotionEvent[] = [
    { name: "handsDown", time: (ratio(down.angle)) * duration },
    { name: "release", time: support },
    { name: "touchdown", time: touchdown },
    { name: "settled", time: settled },
    { name: "relax", time: duration },
  ];
  return {
    end: duration,
    events,
    contacts,
    contact: "touchdown",
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.min(duration, Math.max(0, t));
      if (clamped < support) return placedAt(angleAt(clamped));
      if (clamped < touchdown) return flying(clamped - support);
      return after(clamped - touchdown);
    },
  };
}
