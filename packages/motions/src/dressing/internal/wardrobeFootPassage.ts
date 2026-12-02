import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TRUNK_POSE_RHYTHM } from "../../compose/internal/HUMAN_TRUNK_POSE_RHYTHM";
import { BEND_LOWER_REACH } from "../../compose/internal/BEND_LOWER_REACH";
import { preparePickUpPostureShoulder } from "../../handling/internal/pickUpPostureShoulder";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { wardrobeHands } from "./wardrobeHands";
import { prepareHumanTrunkPoseIncline } from "../../compose/internal/humanTrunkPoseIncline";
import { prepareHumanFootSockets } from "../../posture/internal/humanFootSockets";

/*
 * Keep the seat and other foot fixed while the working foot passes into or out
 * of footwear on the floor ahead of it, toes first.
 *
 * The seated reach to one's own foot on the floor, without crossing the legs,
 * holds the hip at 89 to 90 plus or minus 10 to 11 degrees of flexion and the
 * knee at 77 plus or minus 9 (right foot) or 78 plus or minus 9 (left)
 * (Hyodo et al. 2017, Braz J Phys Ther 21:159, tasks 6 and 7, tying
 * shoelaces, Table 2, https://pmc.ncbi.nlm.nih.gov/articles/PMC5537477/).
 * The hip keeps the seated entry's flexion, within that range, and the
 * presentation's abduction, and the knee takes the presentation's flexion,
 * which sets the foot forward of the knee where it wears the footwear: flat,
 * its heel on the footwear's heel seat and the footwear's sole on the floor.
 * Above it the foot hovers toes down, turned about its toe tip: its toes
 * clear the footwear's walls by the air, and its heel clears the rear pull by
 * the air, so the footwear slides in under the foot from beside it with the
 * hand beside the heel. Putting on, the foot rises from its plant to the
 * hover, the footwear slides in under it, the toes go down into the footwear
 * and the heel follows; taking off retraces this, the heel out, the toes up,
 * the footwear slid out beside the foot, and the foot back to its plant. No
 * study gives the trunk's angle, so the spine, the pelvis and the seat socket
 * kept on the seat, takes the least forward inclination that brings the
 * working shoulder within the preferred seated reach of the hand's grip where
 * the foot wears the footwear (`BEND_LOWER_REACH` of the arm, and the grip
 * site's offset from the wrist), or, for a presentation that asks it, its
 * range (`LEAN`).
 * Parameter context: The live seated entry.
 * Parameter side: The working foot.
 * Parameter hand: The hand that works the footwear.
 * Parameter remove: Whether the foot leaves the footwear instead of entering
 * it.
 * Parameter site: Where the hand grips the footwear, world metres, for the
 * footwear's frame.
 * Returns: The passage of each presentation
 * (`wardrobeFootPassage.presentations`), the setup the presentations share
 * read once: the plan, its events `footRaised`, `footLowering` and
 * `footDown`, the footwear on the floor where the foot wears it and beside
 * it; a presentation whose grip no lean within the spine's range brings
 * within its reach refuses.
 * When the entry is not a stationary chair with the opposite foot
 * planted.
 */
export function wardrobeFootPassage(
  context: IAutoMovieMotionHumanActionContext<wardrobeHands.IPropParams>,
  side: AutoMovieHumanSide,
  hand: AutoMovieHumanSide,
  remove: boolean,
  site: (shoe: IAutoMovieRigidTransform) => IAutoMovieVector3,
): (
  presentation: wardrobeFootPassage.IPresentation,
) => wardrobeFootPassage.IPassage {
  const { entry, body, params }: typeof context = context;
  const start: IAutoMovieMotionHumanPosture = entry.posture;
  const part: AutoMovieHumanoidBone =
    side === "left" ? "leftFoot" : "rightFoot";
  const opposite: AutoMovieHumanoidBone =
    side === "left" ? "rightFoot" : "leftFoot";
  if (
    context.carrier !== undefined ||
    entry.base.kind !== "seated" ||
    entry.base.seat === undefined ||
    entry.base.seat.astride === true ||
    !entry.supports.some(
      (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        contact.kind === "seat",
    ) ||
    !entry.supports.some(
      (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        contact.part === opposite && contact.kind === "plant",
    )
  )
    throw wardrobeHands.refusal(
      "base",
      entry.base.kind,
      "footwear exchange needs a stationary chair and an opposite foot plant",
    );

  const thigh: AutoMovieHumanoidBone =
    side === "left" ? "leftUpperLeg" : "rightUpperLeg";
  const knee: AutoMovieHumanoidBone =
    side === "left" ? "leftLowerLeg" : "rightLowerLeg";
  // The limb goals the passage starts from, without the working foot's.
  const unplaced: IAutoMovieMotionHumanPosture["limbs"] = without(
    start.limbs,
    side,
  );
  const fitted: ReturnType<typeof wardrobeFootPassage.prepareFitted> =
    wardrobeFootPassage.prepareFitted(body, side);
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const incline: ReturnType<typeof prepareHumanTrunkPoseIncline> =
    prepareHumanTrunkPoseIncline();
  const shoulder: ReturnType<typeof preparePickUpPostureShoulder> =
    preparePickUpPostureShoulder(context, hand);
  const otherShoulder: ReturnType<typeof preparePickUpPostureShoulder> =
    preparePickUpPostureShoulder(context, hand === "left" ? "right" : "left");
  const seatBone: ReturnType<typeof wardrobeHands.prepareBone> =
    wardrobeHands.prepareBone(body, body.surfaces.sockets.seat.bone);
  const partIndex: number = AutoMovieEngineBoneIndex[part];
  const kneeIndex: number = AutoMovieEngineBoneIndex[knee];
  const joints: IAutoMovieMotionHumanPosture["joints"] = { ...start.joints };
  for (const joint of entry.pose.joints)
    if (joint.bone === thigh || joint.bone === knee || joint.bone === part)
      joints[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];

  // The footwear's own heights above its sole's underside: the heel seat,
  // the walls' rim and the rear pull.
  const prop: IAutoMovieMotionHumanPropReader["prop"] = context.prop(
    params.prop,
  ).prop;
  const wear: IAutoMovieAffordance = wardrobeHands.site(prop, "wear", "socket");
  const opening: IAutoMovieAffordance = wardrobeHands.site(
    prop,
    "opening",
    "aperture",
  );
  const pull: IAutoMovieAffordance = wardrobeHands.site(prop, "hold", "handle");
  const seatHeight: number = wear.frame.translation.y;
  const rim: number = opening.frame.translation.y - seatHeight;
  const pulled: number = pull.frame.translation.y - seatHeight;
  const underWear: ReturnType<typeof AutoMovieEngineRigidTransform.prepareParent> =
    AutoMovieEngineRigidTransform.prepareParent(wardrobeHands.frame(wear));

  // The foot as entered, the seat socket the lean keeps, and the phases.
  const entered: IAutoMovieResolvedBones = bonesOf(resolve(start).pose);
  const ankle: IAutoMovieResolvedBone = entered[partIndex]!;
  const [heel0, , toe0]: ReturnType<ReturnType<typeof prepareHumanFootSockets>> =
    prepareHumanFootSockets(body, side)(entered);
  const plantFoot: IFootPose = {
    point: ankle.worldPosition,
    rotation: ankle.worldRotation,
  };
  const seat: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.sockets.seat;
  function socket(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    const bone: IAutoMovieRigidTransform = seatBone(posture);
    return AutoMovieEngineVector3.add(
      bone.position,
      AutoMovieEngineQuaternion.rotateVector(bone.rotation, seat.point),
    );
  }
  const occupied: IAutoMovieVector3 = socket(start);
  // How near the working shoulder comes to the grip: within the arm's
  // preferred seated reach (`BEND_LOWER_REACH` of the upper arm and forearm)
  // and the grip site's offset from the wrist, or at most within the whole
  // arm and that offset.
  const grasp: number = AutoMovieEngineVector3.length(
    HumanHand.prepareOffset(body, hand, "grip")().point,
  );
  const span: number = body.measure.upperArm + body.measure.forearm;
  const preferred: number = BEND_LOWER_REACH * span + grasp;
  const whole: number = span + grasp;
  const up: number = 0.62 * (context.tempo ?? 1);
  const wait: number = 2.4 * (context.tempo ?? 1);
  const total: number = 2 * up + wait;
  const grip: number = up + wait * wardrobeFootPassage.PHASES.grip;
  const pass: number = up + wait * wardrobeFootPassage.PHASES.pass;
  const finish: number = up + wait * wardrobeFootPassage.PHASES.finish;
  const midway: number = remove ? (grip + pass) / 2 : (pass + finish) / 2;
  const contacts: IAutoMovieMotionHumanContactWindow[] = entry.supports
    .filter(
      (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        contact.part !== part,
    )
    .map(
      (
        contact: IAutoMovieMotionHumanEntryState.ISupport,
      ): IAutoMovieMotionHumanContactWindow => ({
        ...contact,
        start: 0,
        end: 1,
      }),
    );
  const plant: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    entry.supports.find(
      (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        contact.part === part,
    );
  if (plant !== undefined)
    contacts.push({ ...plant, start: 0, end: 0 }, { ...plant, start: 1, end: 1 });

  // The posture with the spine inclined by a share of the pitch, the pelvis
  // and the seat socket kept on the seat, and the working foot where it is.
  function posed(
    ratio: number,
    pitch: number,
    at: IFootPose,
    bend: IAutoMovieVector3,
    heldRoot?: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture {
    const leaned: IAutoMovieMotionHumanPosture = {
      ...start,
      joints: incline(start.joints, pitch * ratio, 0).joints,
    };
    const goal: IAutoMovieHumanLimbGoal = {
      point: at.point,
      rotation: at.rotation,
      bend,
    };
    return {
      ...leaned,
      root:
        heldRoot === undefined
          ? AutoMovieEngineVector3.add(
              leaned.root,
              AutoMovieEngineVector3.subtract(occupied, socket(leaned)),
            )
          : { ...heldRoot },
      limbs: {
        ...start.limbs,
        ...(side === "left" ? { leftLeg: goal } : { rightLeg: goal }),
      },
    };
  }

  // A knee flexion and hip side angle's footing.
  function footing(flexion: number, abduction: number): IFooting {
    // The foot flat where it wears the footwear: the knee at its flexion and
    // the hip at its side angle set the ankle forward, the foot keeps its
    // turn, and a bare foot rises by the heel seat onto the footwear's sole.
    const flexed: IAutoMovieMotionHumanPosture = {
      ...start,
      limbs: unplaced,
      joints: {
        ...joints,
        [thigh]: [joints[thigh]![0], abduction, joints[thigh]![2]],
        [knee]: [flexion, joints[knee]![1], joints[knee]![2]],
      },
    };
    const bent: IAutoMovieResolvedBones = bonesOf(resolve(flexed).pose);
    const reached: IAutoMovieVector3 = bent[partIndex]!.worldPosition;
    const shift: IAutoMovieVector3 = {
      x: reached.x - ankle.worldPosition.x,
      y: remove ? 0 : seatHeight,
      z: reached.z - ankle.worldPosition.z,
    };
    const worn: IFootPose = {
      point: AutoMovieEngineVector3.add(ankle.worldPosition, shift),
      rotation: ankle.worldRotation,
    };
    const heel: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      heel0!.point,
      shift,
    );
    const toe: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      toe0!.point,
      shift,
    );

    // The hover: the foot turned heel up about its toe tip by the least angle
    // whose heel clears the pull by the air once the toes clear the rim by it.
    const lift: number = heel.y + rim + AIR - toe.y;
    const lever: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(heel, toe);
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(lever, { x: 0, y: 1, z: 0 }),
    );
    const turning: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      across,
      lever,
    );
    const axis: IAutoMovieVector3 =
      turning.y >= 0 ? across : AutoMovieEngineVector3.scale(across, -1);
    const sweep: number = Math.abs(turning.y);
    const radius: number = Math.hypot(lever.y, sweep);
    const rise: number = Math.max(0, pulled + AIR - lift);
    const pitch: number =
      rise === 0
        ? 0
        : Math.asin(Math.min(1, (lever.y + rise) / radius)) -
          Math.atan2(lever.y, sweep);
    // Bind the toe pivot and hinge axis once, as Godot's hinge binds its joint
    // frame before evaluation. Only the heel raise and foot lift vary in time.
    const ankleFromToe: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      worn.point,
      toe,
    );
    const heelTurn: ReturnType<
      typeof AutoMovieEngineQuaternion.prepareAxisAngle
    > = AutoMovieEngineQuaternion.prepareAxisAngle(axis);
    function hover(lifted: number, heelUp: number): IFootPose {
      const turn: IAutoMovieQuaternion = heelTurn(
        (pitch * heelUp * 180) / Math.PI,
      );
      return {
        point: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            toe,
            AutoMovieEngineQuaternion.rotateVector(turn, ankleFromToe),
          ),
          { x: 0, y: lift * lifted, z: 0 },
        ),
        rotation: AutoMovieEngineQuaternion.multiply(turn, worn.rotation),
      };
    }
    const bend: IAutoMovieVector3 = bent[kneeIndex]!.worldPosition;
    // The footwear on the floor where the foot wears it, and the hand's grip.
    const placed: IAutoMovieRigidTransform = underWear(
      fitted(posed(0, 0, worn, bend)),
    );
    const held: IAutoMovieVector3 = site(placed);
    const found: IFooting = {
      worn,
      hover,
      bend,
      placed,
      held,
      across,
      far: (pitch: number): number =>
        AutoMovieEngineVector3.distance(
          shoulder(posed(1, pitch, worn, bend)),
          held,
        ),
    };
    return found;
  }

  return (
    presentation: wardrobeFootPassage.IPresentation,
  ): wardrobeFootPassage.IPassage => {
    const at: IFooting = footing(presentation.knee, presentation.abduction);
    const { worn, hover, bend, placed, across, far }: IFooting = at;
    // The lean: the least of the spine that brings the working shoulder
    // within the preferred reach of the grip, by bisection to under a
    // thousandth of a degree, or the spine's range; a grip the lean leaves
    // beyond its reach refuses.
    const reach: number = presentation.lean === "preferred" ? preferred : whole;
    const deepest: number = far(LEAN);
    if (deepest > reach)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "prop",
        value: 1000 * (deepest - reach),
        feasible: null,
        reason: `the hand's grip on the footwear lies ${deepest.toFixed(3)} m from the ${hand} shoulder with the spine at its range, beyond the ${reach.toFixed(3)} m the lean asks, ${(1000 * (deepest - reach)).toFixed(1)} mm short`,
        fix: "bring the footwear's foot within the seated reach",
      });
    let lean: number = LEAN;
    if (presentation.lean === "preferred")
      if (far(0) <= reach) lean = 0;
      else {
        let low: number = 0;
        for (let k: number = 0; k < BISECTIONS; ++k) {
          const middle: number = (low + lean) / 2;
          if (far(middle) <= reach) lean = middle;
          else low = middle;
        }
      }
    const hovered: IFootPose = hover(1, 1);
    const raise = prepareBetween(plantFoot, remove ? worn : hovered);
    const replant = remove ? prepareBetween(hovered, plantFoot) : undefined;
    // Where the foot is at a second: entering, it rises to the hover, holds it
    // while the footwear slides in under it, lowers its toes and then its
    // heel; leaving, it moves to where it wore the footwear, raises its heel
    // and then its toes, holds the hover while the footwear slides out, and
    // returns to its plant. Each phase holds from its start to the next's.
    function foot(t: number): IFootPose {
      if (t < up) return raise(t / up);
      if (replant === undefined) {
        if (t < pass) return hovered;
        if (t < midway)
          return hover(1 - share((t - pass) / (midway - pass)), 1);
        if (t < finish)
          return hover(0, 1 - share((t - midway) / (finish - midway)));
        return worn;
      }
      if (t < grip) return worn;
      if (t < midway) return hover(0, share((t - grip) / (midway - grip)));
      if (t < pass) return hover(share((t - midway) / (pass - midway)), 1);
      if (t < finish) return hovered;
      return replant((t - finish) / (total - finish));
    }
    const wornPosture: IAutoMovieMotionHumanPosture = posed(
      1,
      lean,
      worn,
      bend,
    );
    // Only the working foot moves during the hold. Reuse the resolved seat
    // correction while the trunk remains at this exact lean.
    const heldRoot: IAutoMovieVector3 = { ...wornPosture.root };
    function posture(t: number): IAutoMovieMotionHumanPosture {
      const ratio: number = share(Math.min(t, total - t) / up);
      return posed(
        ratio,
        lean,
        foot(t),
        bend,
        ratio === 1 ? heldRoot : undefined,
      );
    }

    // The footwear beside the foot on the working hand's side of the body by
    // its own width and the air: the side from the other shoulder toward the
    // working one.
    const outward: number =
      AutoMovieEngineVector3.dot(
        across,
        AutoMovieEngineVector3.subtract(
          shoulder(wornPosture),
          otherShoulder(wornPosture),
        ),
      ) >= 0
        ? 1
        : -1;
    const beside: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.add(
        placed.position,
        AutoMovieEngineVector3.scale(across, outward * (opening.width! + AIR)),
      ),
      rotation: placed.rotation,
    };
    return {
      plan: {
        base: entry.base,
        end: total,
        events: [
          { name: "footRaised", ratio: up / total },
          { name: "footLowering", ratio: (up + wait) / total },
          { name: "footDown", ratio: 1 },
        ],
        contacts,
        posture,
      },
      worn: wornPosture,
      placed,
      beside,
    };
  };
}

/*
 * The presentations a seated footwear exchange tries, the phases of its hold
 * and the foot's heel frame.
 */
export namespace wardrobeFootPassage {
  /*
   * The knee flexion and hip side angle the foot wears the footwear at.
   */
  export interface IPresentation {
    /*
     * The knee's flexion, degrees.
     */
    knee: number;

    /*
     * The hip's abduction, degrees.
     */
    abduction: number;

    /*
     * The spine's lean: the least that brings the working shoulder within the
     * preferred reach of the grip (`"preferred"`), or its range (`"range"`).
     */
    lean: "preferred" | "range";
  }

  /*
   * A planned passage of the foot.
   */
  export interface IPassage {
    /*
     * The plan, the working hand left to its caller.
     */
    plan: IAutoMovieMotionHumanActionPlan;

    /*
     * The posture with the foot flat where it wears the footwear, the trunk
     * leaned.
     */
    worn: IAutoMovieMotionHumanPosture;

    /*
     * The footwear's frame on the floor where the foot wears it.
     */
    placed: IAutoMovieRigidTransform;

    /*
     * The footwear's frame on the floor beside the foot, where it slides in
     * from or out to.
     */
    beside: IAutoMovieRigidTransform;
  }

  /*
   * Shares of the hold, between the foot's rise and its set down, at which
   * the hand takes the footwear's place, the footwear passes, and the
   * exchange is done.
   */
  export const PHASES: Readonly<IPhases> = {
    grip: 0.24,
    pass: 0.49,
    finish: 0.7,
  };

  /*
   * The presentations in the order an exchange tries them, the first whose
   * hand trajectory is laid taken: the seated reach's knee flexion for the foot
   * at its mean, one standard deviation up and one down (77 plus or minus 9
   * degrees for the right foot, 78 for the left; Hyodo et al. 2017, tasks 6
   * and 7, Table 2), and within each the hip's abduction at the left foot's
   * mean, 11 plus or minus 9 degrees (task 7; the right foot's abduction, 2
   * plus or minus 7, lies within it), then one standard deviation away from
   * the working arm: in, the thigh drawn from an arm on its own side, or out,
   * from an arm that crosses to it; every one at the least lean that brings
   * the grip within the preferred reach before any at the spine's range, so
   * the deep lean is taken only where no shallower one is laid. A fixed
   * order, so the choice replays.
   * Parameter side: The working foot.
   * Parameter hand: The hand that works the footwear.
   * Returns: The presentations.
   */
  export function presentations(
    side: AutoMovieHumanSide,
    hand: AutoMovieHumanSide,
  ): IPresentation[] {
    const mean: number = side === "left" ? 78 : 77;
    const away: number =
      hand === side ? ABDUCTION - SPREAD : ABDUCTION + SPREAD;
    return (["preferred", "range"] as const).flatMap(
      (lean: IPresentation["lean"]): IPresentation[] =>
        [mean, mean + 9, mean - 9].flatMap((knee: number): IPresentation[] =>
          [ABDUCTION, away].map(
            (abduction: number): IPresentation => ({ knee, abduction, lean }),
          ),
        ),
    );
  }

  /*
   * The frame the footwear's heel seat lies on where it fits a foot: at the
   * heel, its forward axis along the foot's own long axis and its across axis
   * square to it, centred across the foot. The heel and ball sockets give the
   * foot's plane and its heel, but the line through them runs off the foot's
   * own axis, and footwear laid along it lies turned on the foot, its breadth
   * across that line the foot's turned extent (m1's 141 mm against its 107.5
   * mm own-axis breadth). The foot's own axis is the one square to its
   * narrowest horizontal strip, as the body's measure takes the foot's
   * breadth (`IAutoMovieBodyMeasure.footBreadth`): the narrowest strip of a
   * convex set lies flush with an edge of its plan hull, so each hull edge's
   * normal is a candidate, read from the colliders' exact turned bounds. All
   * of it rides the foot bone, so footwear worn on the foot bone keeps it
   * whatever the toes do.
   * Parameter body: The body.
   * Parameter posture: The posture.
   * Parameter side: The foot.
   * Returns: The frame.
   */
  export function prepareFitted(
    body: IAutoMovieMotionHumanActionContext["body"],
    side: AutoMovieHumanSide,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
    const place: ReturnType<typeof preparePlaced> = preparePlaced(body, side);
    const foot: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftFoot
        : AutoMovieEngineBoneIndex.rightFoot;
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
    const sockets: ReturnType<typeof prepareHumanFootSockets> =
      prepareHumanFootSockets(body, side);
    const spin: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(UP);
    const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
      AutoMovieEngineMath.prepareConvexHull2D();
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
      const bones: IAutoMovieResolvedBones = bonesOf(resolve(posture).pose);
      const [rear, ball]: ReturnType<typeof sockets> = sockets(bones);
      const ankle: IAutoMovieVector3 = bones[foot]!.worldPosition;
      const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(ball!.point, rear!.point),
      );
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(
          AutoMovieEngineVector3.subtract(ankle, rear!.point),
          forward,
        ),
      );
      const up: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        forward,
        across,
      );
      const socketed: IAutoMovieRigidTransform = {
        position: rear!.point,
        rotation: AutoMovieEngineMath.quaternionFromBasis(across, up, forward),
      };
      const parts: readonly IPlacedSegment[] = place(bones, socketed);
      const bound: ReturnType<typeof prepareBounds> = prepareBounds(parts);
      const hull: IAutoMovieVector3[] = hullOf(
        parts.flatMap((part: IPlacedSegment): IAutoMovieVector3[] =>
          part.shapes.flatMap(
            ({ shape }: IPreparedShape): IAutoMovieVector3[] =>
              AutoMovieEnginePhysics.physicalShapeCore(shape).map(
                (local: IAutoMovieVector3): IAutoMovieVector3 =>
                  AutoMovieEngineVector3.add(
                    part.pose.position,
                    AutoMovieEngineQuaternion.rotateVector(
                      part.pose.rotation,
                      AutoMovieEngineVector3.add(
                        shape.transform.position,
                        AutoMovieEngineQuaternion.rotateVector(
                          shape.transform.rotation,
                          local,
                        ),
                      ),
                    ),
                  ),
              ),
          ),
        ),
      );
      // The narrowest strip's turn about the foot's up axis, folded so the
      // forward axis keeps pointing toward the toes.
      let best: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
      let least: IFootprint = bound(best);
      for (const [index, point] of hull.entries()) {
        const next: IAutoMovieVector3 = hull[(index + 1) % hull.length]!;
        const along: number = next.x - point.x;
        const sideways: number = next.z - point.z;
        if (along === 0 && sideways === 0) continue;
        const degrees: number = (Math.atan2(-along, sideways) * 180) / Math.PI;
        const folded: number = degrees - 180 * Math.round(degrees / 180);
        const turn: IAutoMovieQuaternion = spin(folded);
        const box: IFootprint = bound(turn);
        if (box.max.x - box.min.x < least.max.x - least.min.x) {
          least = box;
          best = turn;
        }
      }
      // Points read in the turned frame are `best` applied to the socketed
      // frame's; the fitted frame is that turn's inverse, moved across to the
      // strip's middle.
      const inverse: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.inverse(best);
      return AutoMovieEngineRigidTransform.prepareCompose(socketed)({
        position: AutoMovieEngineQuaternion.rotateVector(inverse, {
          x: (least.min.x + least.max.x) / 2,
          y: 0,
          z: 0,
        }),
        rotation: inverse,
      });
    };
  }

  /*
   * The bounds of a foot's colliders, its toes' included, in a frame.
   * Parameter body: The body.
   * Parameter posture: The posture.
   * Parameter side: The foot.
   * Parameter frame: The frame the bounds are read in, world.
   * Returns: The bounds, metres in the frame.
   */
  export function prepareFootprint(
    body: IAutoMovieMotionHumanActionContext["body"],
    side: AutoMovieHumanSide,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    frame: IAutoMovieRigidTransform,
  ) => IFootprint {
    const place: ReturnType<typeof preparePlaced> = preparePlaced(body, side);
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
    return (
      posture: IAutoMovieMotionHumanPosture,
      frame: IAutoMovieRigidTransform,
    ): IFootprint =>
      prepareBounds(place(bonesOf(resolve(posture).pose), frame))({
        x: 0,
        y: 0,
        z: 0,
        w: 1,
      });
  }

  /*
   * The bounds of a foot's colliders in a frame, metres.
   */
  export interface IFootprint {
    /*
     * The least corner.
     */
    min: IAutoMovieVector3;

    /*
     * The greatest corner.
     */
    max: IAutoMovieVector3;
  }
}

/*
 * A foot or toe segment placed in a frame.
 */
interface IPlacedSegment {
  /*
   * The segment's collider shapes, each with its bounds prepared once.
   */
  shapes: readonly IPreparedShape[];

  /*
   * Its bone frame in the frame.
   */
  pose: IAutoMovieRigidTransform;
}

/*
 * A collider shape and the reader of its bounds at a pose.
 */
interface IPreparedShape {
  shape: IAutoMoviePhysicalShape;
  bounds: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>;
}

/*
 * The foot's and the toes' segments, each placed by its posed bone with its
 * rest turn on the bone kept, in a frame.
 */
function preparePlaced(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
): (
  bones: IAutoMovieResolvedBones,
  frame: IAutoMovieRigidTransform,
) => IPlacedSegment[] {
  const foot: string = side === "left" ? "leftFoot" : "rightFoot";
  const toes: string = side === "left" ? "leftToes" : "rightToes";
  const segments: readonly {
    neutral: IAutoMovieQuaternion;
    shapes: readonly IPreparedShape[];
    index: number;
  }[] = body.profile.segments
    .filter(
      (segment: IAutoMoviePhysicalSegment): boolean =>
        segment.bone === foot || segment.bone === toes,
    )
    .map(
      (
        segment: IAutoMoviePhysicalSegment,
      ): {
        neutral: IAutoMovieQuaternion;
        shapes: readonly IPreparedShape[];
        index: number;
      } => ({
        neutral: segment.neutral.rotation,
        shapes: segment.shapes.map(
          (shape: IAutoMoviePhysicalShape): IPreparedShape => ({
            shape,
            bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
          }),
        ),
        index: AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone],
      }),
    );
  return (
    bones: IAutoMovieResolvedBones,
    frame: IAutoMovieRigidTransform,
  ): IPlacedSegment[] =>
    segments.map(({ neutral, shapes, index }): IPlacedSegment => {
      const bone: IAutoMovieResolvedBone = bones[index]!;
      return {
        shapes,
        pose: AutoMovieEngineRigidTransform.prepareRelative(frame)({
          position: bone.worldPosition,
          rotation: AutoMovieEngineQuaternion.multiply(
            bone.worldRotation,
            neutral,
          ),
        }),
      };
    });
}

/*
 * Prepare the placed segments' colliders' exact bounds with the frame turned.
 */
function prepareBounds(
  parts: readonly IPlacedSegment[],
): (turn: IAutoMovieQuaternion) => wardrobeFootPassage.IFootprint {
  const shapes: readonly {
    part: IPlacedSegment;
    bounds: IPreparedShape["bounds"];
  }[] = parts.flatMap(
    (
      part: IPlacedSegment,
    ): { part: IPlacedSegment; bounds: IPreparedShape["bounds"] }[] =>
      part.shapes.map(
        ({
          bounds,
        }: IPreparedShape): {
          part: IPlacedSegment;
          bounds: IPreparedShape["bounds"];
        } => ({ part, bounds }),
      ),
  );
  return (turn: IAutoMovieQuaternion): wardrobeFootPassage.IFootprint => {
    const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
    const max: IAutoMovieVector3 = {
      x: -Infinity,
      y: -Infinity,
      z: -Infinity,
    };
    for (const { part, bounds } of shapes) {
      const box: ReturnType<ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>> =
        bounds({
          position: AutoMovieEngineQuaternion.rotateVector(
            turn,
            part.pose.position,
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            turn,
            part.pose.rotation,
          ),
        });
      min.x = Math.min(min.x, box.min.x);
      min.y = Math.min(min.y, box.min.y);
      min.z = Math.min(min.z, box.min.z);
      max.x = Math.max(max.x, box.max.x);
      max.y = Math.max(max.y, box.max.y);
      max.z = Math.max(max.z, box.max.z);
    }
    return { min, max };
  };
}

/*
 * The foot's up axis, which its plan turns about.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * The shares of the hold `wardrobeFootPassage.PHASES` gives.
 */
interface IPhases {
  /*
   * Where the hand has the footwear's place.
   */
  grip: number;

  /*
   * Where the footwear has passed under or out from the foot.
   */
  pass: number;

  /*
   * Where the exchange is done.
   */
  finish: number;
}

/*
 * One knee flexion and hip side angle's footing, shared by the leans tried on
 * it.
 */
interface IFooting {
  /*
   * The foot flat where it wears the footwear.
   */
  worn: IFootPose;

  /*
   * The foot raised by a share of the hover's lift and turned heel up by a
   * share of its turn.
   */
  hover: (lifted: number, heelUp: number) => IFootPose;

  /*
   * The knee's bend hint, world metres.
   */
  bend: IAutoMovieVector3;

  /*
   * The footwear's frame on the floor where the foot wears it.
   */
  placed: IAutoMovieRigidTransform;

  /*
   * The hand's grip there, world metres.
   */
  held: IAutoMovieVector3;

  /*
   * The foot's horizontal across axis.
   */
  across: IAutoMovieVector3;

  /*
   * The working shoulder's distance from the grip at a lean, metres.
   */
  far: (pitch: number) => number;
}

/*
 * The working foot's bone where a goal puts it: its ankle and its turn.
 */
interface IFootPose {
  /*
   * The ankle, world metres.
   */
  point: IAutoMovieVector3;

  /*
   * The foot's world rotation from its rest.
   */
  rotation: IAutoMovieQuaternion;
}

/*
 * Bind two stationary foot poses for a minimum-jerk transfer.
 */
function prepareBetween(
  from: IFootPose,
  to: IFootPose,
): (ratio: number) => IFootPose {
  const point = AutoMovieEngineVector3.prepareLerp(from.point, to.point);
  const rotation = AutoMovieEngineQuaternion.prepareSlerp(
    from.rotation,
    to.rotation,
  );
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (ratio: number): IFootPose => {
    const s: number = share(ratio);
    return { point: point(s), rotation: rotation(s) };
  };
}

/*
 * A posture's limb goals without the leg of a side's.
 */
function without(
  limbs: IAutoMovieMotionHumanPosture["limbs"],
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPosture["limbs"] {
  const kept: IAutoMovieMotionHumanPosture["limbs"] = { ...limbs };
  if (side === "left") delete kept.leftLeg;
  else delete kept.rightLeg;
  return kept;
}

/*
 * Clearance between the foot and the footwear's rim, and between the heel and
 * the rear pull, metres.
 */
const AIR: number = 0.025;

/*
 * The hip's abduction in the seated reach to the left foot, degrees (Hyodo et
 * al. 2017, task 7, Table 2).
 */
const ABDUCTION: number = 11;

/*
 * The standard deviation of `ABDUCTION`, degrees.
 */
const SPREAD: number = 9;

/*
 * The most the spine inclines to reach the grip, degrees: where the lumbar
 * spine, taking its share of a trunk inclination with the pelvis on the seat
 * (`HUMAN_TRUNK_POSE_RHYTHM`), reaches the end of its flexion range.
 */
const LEAN: number =
  AutoMovieEngineDefaultHumanoidRom.spine!.flexion!.max /
  (HUMAN_TRUNK_POSE_RHYTHM.lumbar /
    (HUMAN_TRUNK_POSE_RHYTHM.lumbar + HUMAN_TRUNK_POSE_RHYTHM.thorax));

/*
 * Halvings of the lean's search, to under a thousandth of a degree.
 */
const BISECTIONS: number = 17;
