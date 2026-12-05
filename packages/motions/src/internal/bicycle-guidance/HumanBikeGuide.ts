import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBikeGuide,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { prepareCheckHumanReach } from "../reach-placement/prepareCheckHumanReach";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanTrunkReachLower } from "../trunk-pose/prepareHumanTrunkReachLower";
import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../pool-transitions/prepareLiveHumanLegGoal";
import { trajectoryArmGoal } from "../arm-placement/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BONES_HIPS } from "../body-kinematics/HUMAN_BONES_HIPS";
import { listResolvedBones } from "../prop-interception/listResolvedBones";
import { prepareHumanCollidersCast } from "../collider-distance/prepareHumanCollidersCast";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareOmitHumanLimbs } from "../limb-chain-placement/prepareOmitHumanLimbs";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import {
  BIKE_GUIDE_REACH_SECONDS,
  BIKE_GUIDE_FLANK_BONES,
  BIKE_GUIDE_SAMPLE_RATE,
  BIKE_GUIDE_APPROACH_SECONDS,
} from "./HumanBikeGuideData";
import { humanFrameHeading } from "../reference-frames/humanFrameHeading";
import {
  BIKE_GUIDE_SWING_SECONDS,
  type IHumanBikeGuidePath,
  type IHumanBikeGuideStep,
  findBikeGuideStops,
  planBikeGuideSteps,
  prepareBikeGuideIndexAt,
} from "./HumanBikeGuidePath";
import { HumanBikeGuidePrint } from "./HumanBikeGuidePrint";
import type { IHumanBikeGuidePrint } from "./IHumanBikeGuidePrint";
import { prepareHumanBikeGuidePlace } from "./prepareHumanBikeGuidePlace";
import { prepareContacts } from "../aquatic-support/aquatic-prop/prepareContacts";
import type { IGrip as IAquaticPropGrip } from "../aquatic-support/aquatic-prop/IGrip";
import { prepareGrip as aquaticPropPrepareGrip } from "../aquatic-support/aquatic-prop/prepareGrip";

/**
 * Wheel a bicycle by hand beside it, as a triathlete does through the
 * transition lane. The scene's trajectory rolls the bicycle, with any stop it
 * makes. The athlete walks it as a bicycle is walked beside one (Modeo, "Bike
 * Tip: How to Walk Your Bike", 2014: "position yourself about halfway between
 * the seat and the handlebars", the hand nearer the bicycle on the bars to
 * "control your bike while you're walking"), mirrored by side, steering by the
 * bars as Bikeability teaches a pushed cycle (UK National Standard 2.1.1,
 * "Pushing your cycle and balancing": "walk and turn by using the handlebars
 * rather than leaning the cycle or lifting it"): the hand nearer the bicycle
 * holds the walking side's handlebar grip, its arm running forward on its own
 * side, and the outer hand is free, keeping its entered angles. The station is
 * read off the body and the bicycle. Across, the body's inner side, read on its
 * pelvis and thigh colliders, stands half the saddle's width out from the
 * saddle's middle. Along, the root stands halfway between the saddle and the
 * grip. There the hips sink by the least upright drop that brings the grip
 * within the reach the elbow's least flexion leaves (`reach.margin`), so the
 * arm holds the bars with its elbow bent. The root then follows the bicycle's frame at that station. The path is stepped
 * run by run between the bicycle's stops, each run closed with the feet
 * together. Steps are laid along the root's path: a normal walking step of 0.41
 * stature, lengthened to keep a running cadence where the bicycle is faster at
 * the step's start, then a closing step that brings the feet together where the
 * bicycle stops. A foot lands when the root has come half a step short of its
 * print and swings for at most the swing time before that, after the other foot
 * has landed, so a foot stays planted while the bicycle pauses. The pelvis
 * lowers only as far as the longer leg needs to reach its foot.
 *
 * Events: `take` when the hand closes on the grip, `step{k}` at each landing and
 * `release` at the end.
 */
export const HumanBikeGuide: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBikeGuide> =
  {
    name: "bikeGuide",
    interrupts: {},
    yields: [],
    plan: planHumanBikeGuide,
  };

/**
 * Plan `HumanBikeGuide`'s wheeling: the station beside the frame's middle read
 * off the body and the bicycle, the steps along the bicycle's trajectory, and the
 * near arm traced from the entered arm to its grip. A bicycle that names no
 * seat, or a duration within the reach to the grip, is refused.
 */
function planHumanBikeGuide(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBikeGuide>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params, offset: start }: typeof context = context;
  const duration: number = params.duration;
  if (duration <= BIKE_GUIDE_REACH_SECONDS)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "duration",
      value: duration,
      feasible: {
        kind: "range",
        minimum: BIKE_GUIDE_REACH_SECONDS,
        maximum: null,
        unit: "s",
      },
      reason: "wheeling the bicycle lasts longer than the reach to its grip",
      fix: `give more than ${BIKE_GUIDE_REACH_SECONDS} seconds`,
    });
  if (entry.base.kind !== "standing")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: entry.base.kind,
      feasible: { kind: "alternatives", values: ["standing"] },
      reason: "wheeling a bicycle starts on the feet beside it",
      fix: "stand or run to the bicycle first",
    });
  const side: AutoMovieHumanSide = params.side ?? "left";
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const grip: string = `${side}Grip`;
  const bicycle: IAutoMovieMotionHumanPropReader = context.prop(params.on);
  const handleAt: ReturnType<typeof prepareContacts> =
    prepareContacts(bicycle, [{ id: grip, kind: "handle" }]);
  handleAt(start);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const turnAbout: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);

  // The entered root, held in the bicycle's frame, rides along its path.
  const origin: IAutoMovieRigidTransform = bicycle.frame(start);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    origin.rotation,
  );
  const entered: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    AutoMovieEngineVector3.subtract(entry.posture.root, origin.position),
  );

  // The athlete moves from the entered place to the guiding station and
  // keeps it there. Walking a bicycle beside it, the hand nearer the bicycle
  // holds the walking side's grip, so the body stands beside the frame's
  // middle (Modeo 2014: "about halfway between the seat and the handlebars").
  // - Across: the body's inner side stands at the saddle's own half width
  //   from its middle, read on the entered body's pelvis and thighs.
  // - Along: the root stands halfway between the saddle and the grip.
  // Whether the arm reaches is the arm trajectory's to judge.
  const handle: IAutoMovieVector3 = (bicycle.prop.affordances ?? []).find(
    (a: IAutoMovieAffordance): boolean => a.id === grip,
  )!.frame.translation;
  const saddle: IAutoMovieAffordance | undefined = (
    bicycle.prop.affordances ?? []
  ).find((a: IAutoMovieAffordance): boolean => a.kind === "seat");
  if (saddle === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value: params.on,
      feasible: null,
      reason: "wheeling a bicycle holds its saddle, and it names no seat",
      fix: "wheel a bicycle with a saddle seat affordance",
    });
  const outward: number = Math.sign(handle.x || (side === "left" ? 1 : -1));
  const posed: IAutoMovieResolvedBones = preparePoseBones(body)(entry.pose);
  const sideways: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    origin.rotation,
    { x: outward, y: 0, z: 0 },
  );
  const pelvisPoint: IAutoMovieVector3 =
    posed[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const inner: IAutoMovieMotionHumanColliders.IHit | undefined =
    prepareHumanCollidersCast(body)(
      listResolvedBones(
        BIKE_GUIDE_FLANK_BONES.map(
          (bone: AutoMovieHumanoidBone): IAutoMovieResolvedBone =>
            posed[AutoMovieEngineBoneIndex[bone]]!,
        ),
      ),
    )(
      AutoMovieEngineVector3.addScaled(
        pelvisPoint,
        sideways,
        -body.measure.stature,
      ),
      sideways,
      body.measure.stature,
    );
  if (inner === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value: params.on,
      feasible: null,
      reason:
        "the athlete's pelvis has no collider to stand it beside the frame",
      fix: "wheel the bicycle with a body that has colliders",
    });
  // How far the body's inner side lies from its root, across.
  const flank: number =
    outward *
    (entered.x -
      AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(inner.point, origin.position),
      ).x);
  const station: IAutoMovieVector3 = {
    x: saddle.frame.translation.x + outward * ((saddle.width ?? 0) / 2 + flank),
    y: entered.y,
    z: (saddle.frame.translation.z + handle.z) / 2,
  };
  const held: (t: number) => IAutoMovieVector3 = prepareHeld(
    entered,
    station,
    share,
  );
  const heading0: number = humanFrameHeading(origin.rotation);
  const path: IHumanBikeGuidePath = {
    times: [],
    distances: [],
    points: [],
    turns: [],
  };
  const count: number = Math.ceil(duration * BIKE_GUIDE_SAMPLE_RATE);
  for (let i: number = 0; i <= count; ++i) {
    const t: number = (duration * i) / count;
    const frame: IAutoMovieRigidTransform = bicycle.frame(start + t);
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, held(t)),
    );
    const last: IAutoMovieVector3 | undefined = path.points.at(-1);
    path.times.push(t);
    path.points.push(point);
    path.turns.push(humanFrameHeading(frame.rotation) - heading0);
    path.distances.push(
      last === undefined
        ? 0
        : path.distances.at(-1)! +
            Math.hypot(point.x - last.x, point.z - last.z),
    );
  }

  // The path moves in runs between the stops the bicycle makes; each run
  // is stepped on its own and closed with the feet together, so a foot
  // never stands left behind through a stop.
  const runs: readonly number[] = findBikeGuideStops(path);
  const steps: IHumanBikeGuideStep[] = [];
  let runStart: number = 0;
  for (const runEnd of runs) {
    if (runEnd - runStart > 1e-3)
      steps.push(
        ...planBikeGuideSteps(path, runStart, runEnd, body.measure.stature),
      );
    runStart = runEnd;
  }

  // Footprints: the entered feet, then alternate prints along the path,
  // the far foot first.
  const poseHips: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    HUMAN_BONES_HIPS,
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const legGoal: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanLegGoal>
  > = {
    left: prepareHumanLegGoal(body, "left"),
    right: prepareHumanLegGoal(body, "right"),
  };
  const enteredBones: IAutoMovieResolvedBones = poseHips(entry.pose);
  const hips: number =
    enteredBones[AutoMovieEngineBoneIndex.hips]!.worldPosition.y;
  const reach: Record<AutoMovieHumanSide, number> = {
    left: hips - entry.feet.left.ankle.y,
    right: hips - entry.feet.right.ankle.y,
  };
  const prints: Record<AutoMovieHumanSide, IHumanBikeGuidePrint[]> = {
    left: [
      HumanBikeGuidePrint(0, entry.feet.left.ankle, entry.feet.left.rotation),
    ],
    right: [
      HumanBikeGuidePrint(0, entry.feet.right.ankle, entry.feet.right.rotation),
    ],
  };
  const events: IAutoMovieMotionEvent[] = [
    { name: "take", time: BIKE_GUIDE_REACH_SECONDS },
  ];
  let previous: number = 0;
  const indexAt: (distance: number) => number =
    prepareBikeGuideIndexAt(path);
  for (const [k, step] of steps.entries()) {
    const foot: AutoMovieHumanSide = k % 2 === 0 ? other : side;
    const land: number = Math.max(previous, step.land);
    const before: IHumanBikeGuidePrint = prints[foot].at(-1)!;
    prints[foot][prints[foot].length - 1] = {
      ...before,
      lift: Math.max(previous, before.land, land - BIKE_GUIDE_SWING_SECONDS),
    };
    const index: number = indexAt(step.at);
    const turn: IAutoMovieQuaternion = turnAbout(path.turns[index]!);
    const entered: IAutoMovieVector3 = entry.feet[foot].ankle;
    const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      turn,
      AutoMovieEngineVector3.subtract(entered, entry.posture.root),
    );
    prints[foot].push(
      HumanBikeGuidePrint(
        land,
        {
          x: path.points[index]!.x + offset.x,
          y: entered.y,
          z: path.points[index]!.z + offset.z,
        },
        AutoMovieEngineQuaternion.multiply(turn, entry.feet[foot].rotation),
      ),
    );
    events.push({ name: `step${k + 1}`, time: land });
    previous = land;
  }
  events.push({ name: "release", time: duration });
  events.sort(
    (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
      a.time - b.time,
  );

  // The near hand grips from the take; each print bears from its landing to
  // its lift.
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    {
      part: `${other}Hand`,
      kind: "grip",
      start: BIKE_GUIDE_REACH_SECONDS / duration,
      end: 1,
      support: { kind: "prop", subject: params.on, carries: false },
    },
  ];
  for (const foot of ["left", "right"] as const)
    for (const one of prints[foot])
      contacts.push({
        part: `${foot}Foot`,
        kind: "plant",
        start: one.land / duration,
        end: one.lift / duration,
        support: { kind: "ground" },
      });

  // The sole ball in each foot's frame, the axis the heel rises about.
  const balls: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: prepareHumanFootOffset(body, "left", "ball")(),
    right: prepareHumanFootOffset(body, "right", "ball")(),
  };
  const places: Record<
    AutoMovieHumanSide,
    (t: number) => IHumanBikeGuidePrint
  > = {
    left: prepareHumanBikeGuidePlace(prints.left, balls.left),
    right: prepareHumanBikeGuidePlace(prints.right, balls.right),
  };
  // Where each foot stood at the entry from the entered root, which the
  // station's turn carries along.
  const stood: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: AutoMovieEngineVector3.subtract(
      entry.feet.left.ankle,
      entry.posture.root,
    ),
    right: AutoMovieEngineVector3.subtract(
      entry.feet.right.ankle,
      entry.posture.root,
    ),
  };

  // The near hand's hold rides the athlete's own pelvis: its place on the
  // bicycle is read once, where the hand takes it, and kept in the pelvis
  // frame, so the hand goes with the walk without reading the bicycle at a
  // later second. It is solved on the bicycle as the performance shows it, at
  // the hips' sink of the read: the hand nearer the bicycle on the walking
  // side's grip.
  const handleGrip: IAquaticPropGrip = aquaticPropPrepareGrip(body, other);
  function taken(
    sink: number,
    handle: ReturnType<typeof handleAt>[number]["world"],
  ): IAutoMovieHumanLimbGoal {
    const at: IAutoMovieMotionHumanPosture = bodyAt(
      BIKE_GUIDE_REACH_SECONDS,
      sink,
    );
    const goal: IAutoMovieHumanLimbGoal = handleGrip.hold(at, handle);
    const pelvis: IAutoMovieResolvedBone =
      pelvisAt(at)[AutoMovieEngineBoneIndex.hips]!;
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      pelvis.worldRotation,
    );
    function local(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(point, pelvis.worldPosition),
      );
    }
    return {
      ...goal,
      on: "hips",
      point: local(goal.point),
      bend: local(goal.bend),
      rotation: AutoMovieEngineQuaternion.multiply(inverse, goal.rotation!),
    };
  }
  // The outer hand is free: its arm keeps the angles it entered with, in
  // joint space, so it goes with the body.
  const free: IAutoMovieMotionHumanArmAngles.IAngles =
    prepareHumanArmAnglesAngles(side)(context.entry.pose);
  const kept: IAutoMovieMotionHumanPosture["joints"] =
    side === "left"
      ? {
          leftUpperArm: free.upper,
          leftLowerArm: free.lower,
          leftHand: free.hand,
          ...free.fingers,
        }
      : {
          rightUpperArm: free.upper,
          rightLowerArm: free.lower,
          rightHand: free.hand,
          ...free.fingers,
        };
  // The hips sink as the athlete comes to the station, by the least upright
  // drop that brings the grip within the reach the elbow's least flexion
  // leaves (`reach.margin`), the reach's own lowering (`prepareHumanTrunkReachLower`),
  // so the near arm holds the bars with its elbow bent, not locked straight.
  // It is solved once at the hold on the body before it sinks.
  const margin: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "reach.margin" });
  const flexion: number = (margin.value * Math.PI) / 180;
  const armReach: number = Math.sqrt(
    body.measure.upperArm ** 2 +
      body.measure.forearm ** 2 +
      2 * body.measure.upperArm * body.measure.forearm * Math.cos(flexion),
  );
  const lowerBy: ReturnType<typeof prepareHumanTrunkReachLower> =
    prepareHumanTrunkReachLower(armReach);
  const checkReach: ReturnType<typeof prepareCheckHumanReach> =
    prepareCheckHumanReach(body, `${other}Arm`);
  function sunk(
    at: IAutoMovieMotionHumanPosture,
    handle: ReturnType<typeof handleAt>[number]["world"],
  ): number {
    const target: IAutoMovieVector3 = handleGrip.hold(at, handle).point;
    return (
      lowerBy({
        shoulder: checkReach(at, target).root,
        target,
      }) ?? 0
    );
  }
  // The body at a second, without the near arm's goal: sunk as the athlete
  // comes to the station by `sink` metres in all.
  function bodyAt(t: number, sink: number): IAutoMovieMotionHumanPosture {
    return upright(
      t,
      sink * share(Math.min(1, Math.max(0, t) / BIKE_GUIDE_APPROACH_SECONDS)),
    );
  }
  // The body at a second with the hips sunk `sink` metres below where the
  // legs carry them, without the near arm's goal.
  function upright(
    t: number,
    sink: number,
  ): IAutoMovieMotionHumanPosture {
    const clamped: number = Math.max(0, Math.min(duration, t));
    const frame: IAutoMovieRigidTransform = bicycle.frame(start + clamped);
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, held(clamped)),
    );
    const turn: number = humanFrameHeading(frame.rotation) - heading0;
    const feet: Record<AutoMovieHumanSide, IHumanBikeGuidePrint> = {
      left: places.left(clamped),
      right: places.right(clamped),
    };

    // Lower the pelvis only as far as a leg must to reach a foot that
    // has left its place under the hip, no farther than it stood.
    let drop: number = 0;
    const spin: IAutoMovieQuaternion = turnAbout(turn);
    for (const foot of ["left", "right"] as const) {
      const ankle: IAutoMovieVector3 = feet[foot].ankle;
      const under: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        along,
        AutoMovieEngineQuaternion.rotateVector(spin, stood[foot]),
      );
      const across: number = Math.hypot(ankle.x - under.x, ankle.z - under.z);
      const height: number = hips - ankle.y;
      drop = Math.max(
        drop,
        height - Math.sqrt(Math.max(0, reach[foot] ** 2 - across * across)),
      );
    }
    const posture: IAutoMovieMotionHumanPosture = {
      ...entry.posture,
      root: { x: along.x, y: entry.posture.root.y - drop - sink, z: along.z },
      yaw: entry.posture.yaw + turn,
      limbs: { ...entry.posture.limbs },
    };
    for (const foot of ["left", "right"] as const) {
      const now: IHumanBikeGuidePrint = feet[foot];
      const planted: boolean = now.land <= clamped && clamped < now.lift;
      const leg: IAutoMovieHumanLimbGoal = {
        ...legGoal[foot](
          posture,
          { ankle: now.ankle, rotation: now.rotation },
          planted,
        ),
        planted,
      };
      if (foot === "left") posture.limbs.leftLeg = leg;
      else posture.limbs.rightLeg = leg;
    }

    return posture;
  }
  const omitNear: ReturnType<typeof prepareOmitHumanLimbs> =
    prepareOmitHumanLimbs([side === "left" ? "leftArm" : "rightArm"]);
  // The preview reads the then-current bicycle when its posture is requested.
  // Final preparation binds the committed handle, hip sink and hand goal.
  interface ISolved {
    sink: number;
    arm: IAutoMovieHumanLimbGoal;
  }
  function solve(): ISolved {
    const at: IAutoMovieMotionHumanPosture = upright(
      BIKE_GUIDE_REACH_SECONDS,
      0,
    );
    const handle = handleAt(start + BIKE_GUIDE_REACH_SECONDS)[0]!.world;
    const sink: number = sunk(at, handle);
    return { sink, arm: taken(sink, handle) };
  }
  function read(
    t: number,
    { sink, arm }: ISolved,
  ): IAutoMovieMotionHumanPosture {
    const posture: IAutoMovieMotionHumanPosture = bodyAt(t, sink);
    posture.limbs = omitNear(posture.limbs);
    if (other === "left") posture.limbs.leftArm = arm;
    else posture.limbs.rightArm = arm;
    posture.joints = { ...posture.joints, ...kept };
    return posture;
  }
  const metadata: Omit<IAutoMovieMotionHumanActionPlan, "posture" | "prepare"> = {
    end: duration,
    events,
    contacts,
    defaults: [margin.use],
  };
  const rest: IAutoMovieMotionHumanArmAngles.IAngles =
    prepareHumanArmAnglesAngles(other)(entry.pose);
  const plan: IAutoMovieMotionHumanActionPlan = {
    ...metadata,
    posture: (t: number): IAutoMovieMotionHumanPosture => read(t, solve()),
    prepare: (): IAutoMovieMotionHumanActionPlan => {
      const solved: ISolved = solve();
      return {
        ...metadata,
        posture: (t: number): IAutoMovieMotionHumanPosture => read(t, solved),
      };
    },
  };
  function pelvisAt(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieResolvedBones {
    return poseHips(resolve(posture).pose);
  }

  // The near arm reaches from the entered arm to its grip by `REACH` and
  // holds it as one admitted trajectory (`trajectoryArmGoal`).
  return trajectoryArmGoal({
    context,
    plan,
    side: other,
    rest,
    span: {
      start: 0,
      ready: BIKE_GUIDE_REACH_SECONDS,
      relax: duration,
      end: duration,
    },
  });
}

/**
 * Where the entered root stands in the bicycle's frame at a second, on its way
 * to the guiding station.
 */
function prepareHeld(
  entered: IAutoMovieVector3,
  station: IAutoMovieVector3,
  share: (u: number) => number,
): (t: number) => IAutoMovieVector3 {
  const lerp: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(entered, station);
  return (t: number): IAutoMovieVector3 =>
    lerp(share(Math.min(1, t / BIKE_GUIDE_APPROACH_SECONDS)));
}

/**
 * The world up axis.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
