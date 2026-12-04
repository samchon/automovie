import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { wardrobeAffordanceFrame } from "../../internal/apparel/hands/wardrobeAffordanceFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanCollidersPlaced } from "../../internal/collider-placement/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareStrikingRegion } from "../../internal/striking-body/prepareStrikingRegion";
import type { IHelmetRoute } from "./IHelmetRoute";
import type { RigidOverHeadInput } from "./RigidOverHeadInput";
import { custodySiteExtent } from "./custodySiteExtent";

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
    AutoMovieEngineRigidTransform.prepareCompose(seated)(
      wardrobeAffordanceFrame(wear),
    );
  const upward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    socket.rotation,
    { x: 0, y: -1, z: 0 },
  );
  const requested: readonly AutoMovieHumanoidBone[] = capture === undefined
    ? HEAD
    : UPPER;
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body, requested)(
    context.entry.pose,
  );
  const crown: ReturnType<ReturnType<typeof prepareStrikingRegion>> =
    prepareStrikingRegion(context.body, "crown")(bones);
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
      const bounds = AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(
        at,
      );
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
    colliders.flatMap(({ pose, shapes }) =>
      shapes.map((shape): AutoMovieEnginePhysicsGjkTypes.ISolid =>
        AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape)(pose),
      ),
    );
  for (const shape of shapes) {
    const place: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid> =
      AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape);
    const swept: AutoMovieEnginePhysicsGjkTypes.ISolid =
      AutoMovieEnginePhysics.physicalShapeGjkCast(
        place(seated),
        place(raised),
        0,
      );
    let witness: AutoMovieEnginePhysicsGjkTypes.ISolid | null | undefined;
    for (const obstacle of body) {
      const bound: AutoMovieEnginePhysicsGjkTypes.IBound = distance(
        swept,
        obstacle,
      );
      if (bound.lower >= floor) continue;
      if (bound.upper >= floor) {
        if (witness === undefined) witness = raisedWitness(swept, upward);
        if (witness !== null && separates(witness, obstacle, upward).lower > 0)
          continue;
      }
      throw refuse(
        "reach",
        "prop",
        prop,
        "the shell intersects the displayed head or upper body during the lift",
      );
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
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    upward,
    half / 2,
  );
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
    kind,
    axis,
    value,
    reason,
    fix: "stage a rigid helmet with two reachable side walls on a still wearer",
  });
}

const HEAD: readonly AutoMovieHumanoidBone[] = ["head"];

const UPPER: readonly AutoMovieHumanoidBone[] = [
  ...HEAD,
  "neck",
  "chest",
  "upperChest",
  "leftShoulder",
  "rightShoulder",
];

export { prepareRoute as prepareHumanHelmetRemovalRoute };
