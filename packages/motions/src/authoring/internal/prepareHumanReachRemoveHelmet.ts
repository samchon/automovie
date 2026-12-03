import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  type AutoMovieEngineMotionKeyCurve,
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanGripFingers } from "../../compose/internal/prepareHumanGripFingers";
import { humanTimingSeconds } from "../../compose/internal/humanTimingSeconds";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import type { IHumanLimbKey } from "../../compose/prepared/IHumanLimbKey";
import { wardrobeHands } from "../../dressing/internal/wardrobeHands";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { AutoMovieMotionHumanDefaults } from "../AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanHandFrame } from "../AutoMovieMotionHumanHandFrame";
import { custodySiteExtent } from "./custodySiteExtent";
import type { IHumanOverHeadMeasure, RigidOverHeadInput } from "./prepareHumanReachOverHead";

interface IHelmetRoute {
  model: IAutoMovieMotionHumanPropReader;
  seated: IAutoMovieRigidTransform;
  raised: IAutoMovieRigidTransform;
  brace: IAutoMovieAffordance;
  hold: IAutoMovieAffordance;
}

interface IHelmetCapture extends IHelmetRoute {
  capture: number;
  lifted: number;
  carried: number;
}

/** Time the slower hand's approach and the rigid lift from the displayed seat. */
export function measureHumanReachRemoveHelmet(
  context: IAutoMovieMotionHumanActionContext,
  props: RigidOverHeadInput,
): IHumanOverHeadMeasure {
  const { seated, raised, brace, hold }: IHelmetRoute = prepareRoute(context, props);
  const place: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
    AutoMovieEngineRigidTransform.preparePoint(seated);
  const left: IAutoMovieVector3 = AutoMovieMotionHumanHandFrame.prepareOfPose(
    context.body, "left", "grip",
  )(context.entry.pose).point;
  const right: IAutoMovieVector3 = AutoMovieMotionHumanHandFrame.prepareOfPose(
    context.body, "right", "grip",
  )(context.entry.pose).point;
  const placed: number = humanTimingTransport(Math.max(
    AutoMovieEngineVector3.distance(left, place(brace.frame.translation)),
    AutoMovieEngineVector3.distance(right, place(hold.frame.translation)),
  ));
  const lifted: number = placed + humanTimingTransport(
    AutoMovieEngineVector3.distance(seated.position, raised.position),
  );
  return { placed, lifted, release: lifted + humanTimingSeconds("brief") };
}

/** Bind the two-hand capture and admit the shell's full axial lift. */
export function prepareHumanReachHelmetCapture<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IOverHead<Instant>,
): IHelmetCapture {
  const capture: number = props.phases.time(props.times.placed);
  const lifted: number = props.phases.time(props.times.lifted);
  const carried: number = props.phases.time(props.times.release);
  if (capture <= 0 || lifted <= capture || carried < lifted || carried > props.phases.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "times",
      value: [capture, lifted, carried],
      reason: "helmet removal needs an approach, capture, and lift before the carry cue",
      fix: "order placed, lifted and release inside the action, with time for the approach and lift",
    });
  return { ...prepareRoute(context, props, capture), capture, lifted, carried };
}

export interface IHelmetHandApproach {
  keys: readonly IHumanLimbKey[];
  fingers: (
    bone: AutoMovieHumanoidBone,
    closed: readonly [number, number, number],
  ) => readonly AutoMovieEngineMotionKeyCurve.IVectorKey[];
}

interface IHelmetApproach {
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[];
  hand: (
    side: AutoMovieHumanSide,
    site: IAutoMovieAffordance,
    wrist: IAutoMovieRigidTransform,
  ) => IHelmetHandApproach;
}

/** Bind the open side approaches to the same keys as the subsequent grip. */
export function prepareHumanHelmetApproach(
  context: IAutoMovieMotionHumanActionContext,
  frame: IAutoMovieRigidTransform,
  capture: number,
): IHelmetApproach {
  const peak: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "grip.preshapePeak" });
  const setback: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "place.setback" });
  const ready: number = capture * peak.value;
  const pose: typeof context.entry.pose = context.entry.pose;
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body, HANDS)(pose);
  const relative: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
    AutoMovieEngineRigidTransform.prepareRelative(frame);
  const point: ReturnType<typeof AutoMovieEngineRigidTransform.prepareLocalPoint> =
    AutoMovieEngineRigidTransform.prepareLocalPoint(frame);
  const down: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(frame.rotation),
    { x: 0, y: -context.body.measure.forearm, z: 0 },
  );
  return { defaults: [peak.use, setback.use], hand };

  function hand(
    side: AutoMovieHumanSide,
    site: IAutoMovieAffordance,
    wrist: IAutoMovieRigidTransform,
  ): IHelmetHandApproach {
    const entry: IAutoMovieRigidTransform = relative(AutoMovieEngineRigidTransform.bone(
      bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!,
    ));
    const elbow: IAutoMovieVector3 =
      point(bones[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition);
    const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      site.frame.rotation, { x: 0, y: 1, z: 0 },
    );
    const outside: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      wrist.position, outward, setback.value,
    );
    const entered: ReturnType<ReturnType<typeof prepareHumanGripFingers>> =
      prepareHumanGripFingers(side)(pose);
    const open: ReturnType<typeof HumanHandShape> = HumanHandShape(side, "flat");
    return {
      keys: [
        {
          type: "stop", time: 0, pose, frame,
          goal: { point: entry.position, rotation: entry.rotation, bend: elbow, reach: "exact" },
        },
        {
          type: "stop", time: ready, pose, frame,
          goal: {
            point: outside, rotation: wrist.rotation,
            bend: AutoMovieEngineVector3.add(outside, down), reach: "exact",
          },
        },
      ],
      fingers: (bone, closed): readonly AutoMovieEngineMotionKeyCurve.IVectorKey[] => [
        digitKey(0, entered[bone] ?? STILL_FINGERS),
        digitKey(ready, open[bone] ?? STILL_FINGERS),
        digitKey(capture, closed),
      ],
    };
  }
}

function digitKey(
  time: number,
  [x, y, z]: readonly [number, number, number],
): AutoMovieEngineMotionKeyCurve.IVectorKey {
  return { type: "stop", time, value: { x, y, z } };
}

/** Reverse the shell's crown-normal descent from its actual worn registration. */
function prepareRoute(
  context: IAutoMovieMotionHumanActionContext,
  props: RigidOverHeadInput,
  capture?: number,
): IHelmetRoute {
  if (props.partner !== undefined && props.partner !== context.subject)
    throw refuse("participant", "partner", props.partner, "this removal requires the wearer to take the helmet");
  if (context.carrier !== undefined || (context.beneath?.length ?? 0) !== 0)
    throw refuse("base", "base", context.subject, "the head and upper body must stay in the displayed entry pose");
  if (context.entry.holds.left !== undefined || context.entry.holds.right !== undefined)
    throw refuse("affordance", "prop", props.prop, "both hands need to be free at entry");

  const model: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
  const { prop }: IAutoMovieMotionHumanPropReader = model;
  const shapes: readonly IAutoMoviePhysicalShape[] = prop.shapes ?? [];
  if (prop.fixed || prop.soft !== undefined || prop.hasArticulations ||
      (prop.articulate !== undefined && prop.hasArticulations !== false) ||
      prop.poseAt !== undefined || prop.point !== undefined || prop.motion !== undefined ||
      prop.tracks?.length || prop.tethers?.length || shapes.length === 0)
    throw refuse("affordance", "prop", props.prop, "helmet removal needs an untethered rigid shell with fixed local colliders");

  // The prop's incoming path owns the exact capture during settlement.
  // Read the outgoing wearer and shell on the last second before that handoff.
  const second: number = capture === undefined
    ? context.entry.time
    : AutoMovieEngineMath.adjacentFloat64(context.offset + capture, false);
  const wearer: ReturnType<NonNullable<IAutoMovieMotionHumanPropReader["wearerAt"]>> =
    model.wearerAt?.(second);
  if (wearer?.subject !== context.subject || wearer.bone !== "head")
    throw refuse("affordance", "wear", props.wear, "the displayed helmet must be worn on this performer's head at capture");

  const wear: IAutoMovieAffordance = site(model, props.wear, "socket");
  const brace: IAutoMovieAffordance = site(model, "brace", "handle");
  const hold: IAutoMovieAffordance = site(model, "hold", "handle");
  const seated: IAutoMovieRigidTransform = model.frame(second);
  if (capture !== undefined) {
    const entry: IAutoMovieRigidTransform = model.frame(context.entry.time);
    if (AutoMovieEngineVector3.distance(entry.position, seated.position) > AutoMovieEngineFilmTolerance.RIGID ||
        AutoMovieEngineQuaternion.angle(entry.rotation, seated.rotation) * 180 / Math.PI >
          AutoMovieEngineFilmTolerance.SITE_ATTITUDE)
      throw refuse("base", "base", context.subject, "the worn helmet moves between entry and capture");
  }
  const socket: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(seated)(wardrobeHands.frame(wear));
  const upward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    socket.rotation, { x: 0, y: -1, z: 0 },
  );
  const requested: readonly AutoMovieHumanoidBone[] = capture === undefined ? HEAD : UPPER;
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body, requested)(context.entry.pose);
  const crown: ReturnType<ReturnType<typeof StrikingBody.prepareRegion>> =
    StrikingBody.prepareRegion(context.body, "crown")(bones);
  if (AutoMovieEngineVector3.distance(socket.position, crown.point) > AutoMovieEngineFilmTolerance.SITE ||
      AutoMovieEngineVector3.dot(upward, crown.normal) <
        Math.cos(AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI / 180))
    throw refuse("affordance", "wear", props.wear, "the worn socket must sit on the displayed crown and face into it");
  const colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    prepareHumanCollidersPlaced(context.body, requested)(bones);
  const project: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
    AutoMovieEngineRigidTransform.prepareRelative(socket);
  let crownHeight: number = -Infinity;
  for (const { bone, pose, shapes } of colliders) {
    if (bone !== "head") continue;
    const at: IAutoMovieRigidTransform = project(pose);
    for (const shape of shapes) {
      const bounds = AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(at);
      crownHeight = Math.max(crownHeight, -bounds.min.y);
    }
  }
  if (crownHeight === -Infinity)
    throw refuse("affordance", "wear", props.wear, "the displayed head needs collision geometry");
  const height: number =
    Math.max(0, crownHeight + custodySiteExtent(prop, wear.frame, "above")) +
    AutoMovieEngineFilmTolerance.SITE;
  const raised: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.addScaled(seated.position, upward, height),
    rotation: seated.rotation,
  };
  if (capture !== undefined)
    certifyLift(props.prop, shapes, colliders, seated, raised, upward);
  return { model, seated, raised, brace, hold };
}

/** The fixed-attitude linear lift sweeps each convex part along one chord. */
function certifyLift(
  prop: string,
  shapes: readonly IAutoMoviePhysicalShape[],
  colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  seated: IAutoMovieRigidTransform,
  raised: IAutoMovieRigidTransform,
  upward: IAutoMovieVector3,
): void {
  // The engine's convex cast uses both endpoints of the solid's support hull.
  // Minimum-jerk timing only changes how fast the shell follows that chord.
  const floor: number = -AutoMovieEngineFilmTolerance.RIGID;
  const distance: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk> =
    AutoMovieEnginePhysics.preparePhysicalShapeGjk(floor);
  const separates: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk> =
    AutoMovieEnginePhysics.preparePhysicalShapeGjk(0);
  const body: readonly AutoMovieEnginePhysicsGjkTypes.ISolid[] =
    colliders.flatMap(({ pose, shapes }) => shapes.map(
      (shape): AutoMovieEnginePhysicsGjkTypes.ISolid =>
        AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape)(pose),
    ));
  for (const shape of shapes) {
    const place: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid> =
      AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape);
    const swept: AutoMovieEnginePhysicsGjkTypes.ISolid =
      AutoMovieEnginePhysics.physicalShapeGjkCast(place(seated), place(raised), 0);
    let witness: AutoMovieEnginePhysicsGjkTypes.ISolid | null | undefined;
    for (const obstacle of body) {
      const bound: AutoMovieEnginePhysicsGjkTypes.IBound = distance(swept, obstacle);
      if (bound.lower >= floor) continue;
      if (bound.upper >= floor) {
        if (witness === undefined) witness = raisedWitness(swept, upward);
        if (witness !== null && separates(witness, obstacle, upward).lower > 0)
          continue;
      }
      throw refuse("reach", "prop", prop, "the shell intersects the displayed head or upper body during the lift");
    }
  }
}

/** Prepare a nearby support-plane witness for a cast that may touch the crown. */
function raisedWitness(
  swept: AutoMovieEnginePhysicsGjkTypes.ISolid,
  upward: IAutoMovieVector3,
): AutoMovieEnginePhysicsGjkTypes.ISolid | null {
  // On the shifted hull's separating axis, every original vertex can project
  // inward by at most its displacement norm. All convex combinations obey
  // that bound too, with the same round radius. The shell's full swept hull
  // therefore needs less than RIGID metres of translation to reach the plane.
  // Schulman et al. 2014, Sec. 4.1 and 4.2, signed distance and swept hulls.
  // https://people.eecs.berkeley.edu/~pabbeel/papers/2014-IJRR-trajopt.pdf
  const half: number = AutoMovieEngineFilmTolerance.RIGID / 2;
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(upward, half / 2);
  const points: IAutoMovieVector3[] = [];
  for (const point of swept.points) {
    const shifted: IAutoMovieVector3 = AutoMovieEngineVector3.add(point, shift);
    // Check the represented displacement. Even with subtraction rounding,
    // sqrt(3) times half leaves room strictly inside the original tolerance.
    if (!(
      Math.abs(shifted.x - point.x) <= half &&
      Math.abs(shifted.y - point.y) <= half &&
      Math.abs(shifted.z - point.z) <= half
    )) return null;
    points.push(shifted);
  }
  return { points, radius: swept.radius };
}

function site(
  model: IAutoMovieMotionHumanPropReader,
  id: string,
  kind: IAutoMovieAffordance["kind"],
): IAutoMovieAffordance {
  const found: IAutoMovieAffordance | undefined = model.prop.affordances?.find(
    (site): boolean => site.id === id && site.kind === kind,
  );
  if (found === undefined)
    throw refuse("affordance", kind === "socket" ? "wear" : "prop", id, `the helmet needs its "${id}" ${kind}`);
  return found;
}

function refuse(
  kind: "affordance" | "base" | "participant" | "reach",
  axis: string,
  value: string,
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind, axis, value, reason,
    fix: "stage a rigid helmet with two reachable side walls on a still wearer",
  });
}

const HEAD: readonly AutoMovieHumanoidBone[] = ["head"];
const UPPER: readonly AutoMovieHumanoidBone[] = [
  ...HEAD, "neck", "chest", "upperChest", "leftShoulder", "rightShoulder",
];
const HANDS: readonly AutoMovieHumanoidBone[] = [
  "leftLowerArm", "leftHand", "rightLowerArm", "rightHand",
];
const STILL_FINGERS: readonly [number, number, number] = [0, 0, 0];
