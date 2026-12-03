import {
  AutoMovieEngineBoneIndex,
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
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BEND_LOWER_REACH } from "../../compose/internal/BEND_LOWER_REACH";
import { HUMAN_TRUNK_POSE_RHYTHM } from "../../compose/internal/HUMAN_TRUNK_POSE_RHYTHM";
import { prepareHumanTrunkPoseBend } from "../../compose/internal/prepareHumanTrunkPoseBend";
import { prepareHumanTrunkPoseBendRoom } from "../../compose/internal/prepareHumanTrunkPoseBendRoom";
import { prepareHumanTrunkPoseHingeRoom } from "../../compose/internal/prepareHumanTrunkPoseHingeRoom";
import { prepareHumanTrunkPosePelvisPitch } from "../../compose/internal/prepareHumanTrunkPosePelvisPitch";
import { prepareHumanTrunkPoseTwist } from "../../compose/internal/prepareHumanTrunkPoseTwist";
import { preparePickUpPostureShoulder } from "../../handling/internal/preparePickUpPostureShoulder";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFootSockets } from "../../posture/internal/prepareHumanFootSockets";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareWardrobeFootOutboard } from "./prepareWardrobeFootOutboard";
import { wardrobeHands } from "./wardrobeHands";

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
 * study gives the trunk's angle. The pelvis and spine share the inclination
 * the wrist needs while the seat socket and opposite foot keep their supports.
 * The preferred presentation keeps the wrist within `BEND_LOWER_REACH` of
 * the working arm's span at both shoe placements.
 * Parameter context: The live seated entry.
 * Parameter side: The working foot.
 * Parameter hand: The hand that works the footwear.
 * Parameter remove: Whether the foot leaves the footwear instead of entering
 * it.
 * Parameter shell: The admitted shell sites, holding fingers' height above the
 * sole and working wrist at the footwear's world frame.
 * Returns: The passage of each presentation
 * (`wardrobeFootPassage.presentations`), the setup the presentations share
 * read once: the plan, its events `footRaised`, `footLowering` and
 * `footDown`, the footwear on the floor where the foot wears it and beside
 * it; a presentation whose grip no lean within the spine's range brings
 * within its reach refuses.
 */
export function wardrobeFootPassage(
  context: IAutoMovieMotionHumanActionContext<wardrobeHands.IPropParams>,
  side: AutoMovieHumanSide,
  hand: AutoMovieHumanSide,
  remove: boolean,
  { opening, wear, pull, fingerHeight, wrist, clearWrist }: IShell,
): (
  presentation: wardrobeFootPassage.IPresentation,
  yaw?: number,
) => wardrobeFootPassage.IPassage {
  const { entry, body }: typeof context = context;
  const start: IAutoMovieMotionHumanPosture = entry.posture;
  const part: AutoMovieHumanoidBone =
    side === "left" ? "leftFoot" : "rightFoot";
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const opposite: AutoMovieHumanoidBone = `${other}Foot`;
  const oppositeLeg: "leftLeg" | "rightLeg" = `${other}Leg`;
  const thigh: AutoMovieHumanoidBone =
    side === "left" ? "leftUpperLeg" : "rightUpperLeg";
  const knee: AutoMovieHumanoidBone =
    side === "left" ? "leftLowerLeg" : "rightLowerLeg";
  // The limb goals the passage starts from, without the working foot's.
  const unplaced: IAutoMovieMotionHumanPosture["limbs"] = without(
    start.limbs,
    side,
  );
  const footBones: readonly AutoMovieHumanoidBone[] = [part, `${side}Toes`];
  const socketBones: readonly AutoMovieHumanoidBone[] = footSocketBones(
    body,
    side,
  );
  // Fitting the wear frame and checking the aperture share collider bounds.
  const place: ReturnType<typeof preparePlaced> = preparePlaced(body, side);
  const fitted: ReturnType<typeof wardrobeFootPassage.prepareFitted> =
    wardrobeFootPassage.prepareFitted(body, side, place, [
      ...footBones,
      ...socketBones,
    ]);
  const readFootprint: ReturnType<typeof prepareReadFootBones> =
    prepareReadFootBones(body, footBones);
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const turnFoot = AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  const weights = {
    lumbar: HUMAN_TRUNK_POSE_RHYTHM.lumbar,
    thoracic: HUMAN_TRUNK_POSE_RHYTHM.thorax,
    cervical: 0,
  };
  const bendSpine: ReturnType<typeof prepareHumanTrunkPoseBend> =
    prepareHumanTrunkPoseBend(body, weights);
  const twistSpine: ReturnType<typeof prepareHumanTrunkPoseTwist> =
    prepareHumanTrunkPoseTwist(body, weights, false);
  const pitchPelvis: ReturnType<typeof prepareHumanTrunkPosePelvisPitch> =
    prepareHumanTrunkPosePelvisPitch();
  const hingeRoom: ReturnType<typeof prepareHumanTrunkPoseHingeRoom> =
    prepareHumanTrunkPoseHingeRoom(body);
  const shoulder: ReturnType<typeof preparePickUpPostureShoulder> =
    preparePickUpPostureShoulder(context, hand);
  const otherShoulder: ReturnType<typeof preparePickUpPostureShoulder> =
    preparePickUpPostureShoulder(context, hand === "left" ? "right" : "left");
  const shoulderAtEntry: IAutoMovieVector3 = shoulder(start);
  const workingSide: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    shoulderAtEntry,
    otherShoulder(start),
  );
  const seat: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.sockets.seat;
  const seatBone: ReturnType<typeof wardrobeHands.prepareBone> =
    wardrobeHands.prepareBone(body, seat.bone);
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
  const seatHeight: number = wear.frame.translation.y;
  const rim: number = opening.frame.translation.y - seatHeight;
  const pullHeight: number = pull.frame.translation.y;
  const underWear: ReturnType<typeof AutoMovieEngineRigidTransform.prepareParent> =
    AutoMovieEngineRigidTransform.prepareParent(wardrobeHands.frame(wear));

  // The foot as entered, the seat socket the lean keeps, and the phases.
  const kneeBones: readonly AutoMovieHumanoidBone[] = [part, knee];
  const bentBones: ReturnType<typeof prepareReadFootBones> =
    prepareReadFootBones(body, kneeBones);
  const entered: IAutoMovieResolvedBones = preparePoseBones(body, [
    part,
    opposite,
    `${other}LowerLeg`,
    seat.bone,
    ...socketBones,
  ])(entry.pose);
  const ankle: IAutoMovieResolvedBone = entered[partIndex]!;
  const entryFoot: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.bone(ankle);
  // A prepared predecessor can supply only joint angles. Anchor the support
  // leg to its displayed ankle and knee before giving the pelvis any pitch.
  const supportAnkle: IAutoMovieResolvedBone =
    entered[AutoMovieEngineBoneIndex[opposite]]!;
  const supportKnee: IAutoMovieVector3 =
    entered[AutoMovieEngineBoneIndex[`${other}LowerLeg`]]!.worldPosition;
  const supportLeg: IAutoMovieHumanLimbGoal = {
    point: supportAnkle.worldPosition,
    rotation: supportAnkle.worldRotation,
    bend: supportKnee,
    planted: true,
  };
  // Turn the upper arm across the gap from the planted knee to the working
  // ankle. Shift the trunk toward the midpoint of that gap while the pelvis
  // keeps its seat and the support knee remains over its planted ankle.
  const acrossSupport: number =
    hand === side
      ? 0
      : Math.max(
          0,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(supportKnee, ankle.worldPosition),
            AutoMovieEngineVector3.normalize(workingSide),
          ),
        );
  const towardFoot: number = (side === "left" ? 180 : -180) / Math.PI;
  const crossTurn: number =
    towardFoot * Math.atan2(acrossSupport, body.measure.upperArm);
  const crossBend: number =
    towardFoot * Math.atan2(acrossSupport / 2, body.measure.shank);
  const [heel0, , toe0]: ReturnType<ReturnType<typeof prepareHumanFootSockets>> =
    prepareHumanFootSockets(body, side)(entered);
  const plantFoot: IFootPose = {
    point: entryFoot.position,
    rotation: entryFoot.rotation,
  };
  function socket(bone: IAutoMovieRigidTransform): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      bone.position,
      AutoMovieEngineQuaternion.rotateVector(bone.rotation, seat.point),
    );
  }
  const occupied: IAutoMovieVector3 = socket(
    AutoMovieEngineRigidTransform.bone(
      entered[AutoMovieEngineBoneIndex[seat.bone]]!,
    ),
  );
  const outboard =
    hand !== side
      ? undefined
      : prepareWardrobeFootOutboard(
          body,
          side,
          shoulderAtEntry,
          AutoMovieEngineVector3.normalize({ ...workingSide, y: 0 }),
        );
  const span: number = body.measure.upperArm + body.measure.forearm;
  const preferred: number = BEND_LOWER_REACH * span;
  const spineRoom: number = prepareHumanTrunkPoseBendRoom(body, 0, weights)(
    start,
    1,
  );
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

  // The posture with the seat socket fixed as the pelvis and spine incline.
  function leanedAt(
    ratio: number,
    pitch: number,
    pelvisRoom: number = 0,
    sideBend: number = crossBend,
  ): IAutoMovieMotionHumanPosture {
    const inclination: number = pitch * ratio;
    const pelvis: number = pitchPelvis(inclination, pelvisRoom);
    const flexed: IAutoMovieMotionHumanPosture = bendSpine(
      { ...start, pitch: start.pitch + pelvis },
      inclination - pelvis,
      sideBend * ratio,
    );
    const turn: number = crossTurn * ratio;
    const leaned: IAutoMovieMotionHumanPosture =
      turn === 0 ? flexed : twistSpine(flexed, turn);
    return {
      ...leaned,
      root: AutoMovieEngineVector3.add(
        leaned.root,
        AutoMovieEngineVector3.subtract(occupied, socket(seatBone(leaned))),
      ),
    };
  }
  const upright: IAutoMovieMotionHumanPosture = leanedAt(0, 0);

  // The seat and trunk do not depend on the foot's changing goal.
  function withFoot(
    trunk: IAutoMovieMotionHumanPosture,
    at: IFootPose,
    bend: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture {
    const goal: IAutoMovieHumanLimbGoal = {
      point: at.point,
      rotation: at.rotation,
      bend,
    };
    return {
      ...trunk,
      root: { ...trunk.root },
      limbs: {
        ...start.limbs,
        [oppositeLeg]: supportLeg,
        ...(side === "left" ? { leftLeg: goal } : { rightLeg: goal }),
      },
    };
  }

  // A knee flexion and hip side angle's footing.
  function footing(flexion: number, abduction: number, yaw: number): IFooting {
    // The foot flat where it wears the footwear: the knee at its flexion and
    // the hip at its side angle set the ankle forward, and a bare foot rises
    // by the heel seat onto the footwear's sole.
    const flexed: IAutoMovieMotionHumanPosture = {
      ...start,
      limbs: unplaced,
      joints: {
        ...joints,
        [thigh]: [joints[thigh]![0], abduction, joints[thigh]![2]],
        [knee]: [flexion, joints[knee]![1], joints[knee]![2]],
      },
    };
    const bent: IAutoMovieResolvedBones = bentBones(flexed);
    const reached: IAutoMovieVector3 = bent[partIndex]!.worldPosition;
    const shift: IAutoMovieVector3 = {
      x: reached.x - ankle.worldPosition.x,
      y: remove ? 0 : seatHeight,
      z: reached.z - ankle.worldPosition.z,
    };
    const heel: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      heel0!.point,
      shift,
    );
    const rotation = yaw === 0 ? undefined : turnFoot(yaw);
    function aroundHeel(point: IAutoMovieVector3): IAutoMovieVector3 {
      const shifted = AutoMovieEngineVector3.add(point, shift);
      return rotation === undefined
        ? shifted
        : AutoMovieEngineVector3.add(
            heel,
            AutoMovieEngineQuaternion.rotateVector(
              rotation,
              AutoMovieEngineVector3.subtract(shifted, heel),
            ),
          );
    }
    const worn: IFootPose = {
      point: aroundHeel(ankle.worldPosition),
      rotation:
        rotation === undefined
          ? ankle.worldRotation
          : AutoMovieEngineQuaternion.multiply(rotation, ankle.worldRotation),
    };
    const toe: IAutoMovieVector3 = aroundHeel(toe0!.point);
    const bend: IAutoMovieVector3 = bent[kneeIndex]!.worldPosition;
    const wearing: IAutoMovieMotionHumanPosture = withFoot(upright, worn, bend);
    const placed: IAutoMovieRigidTransform = underWear(fitted(wearing));
    const originalHand: IAutoMovieMotionHumanHand.IWrist = wrist(placed);
    const seatedHand: IAutoMovieMotionHumanHand.IWrist =
      clearWrist?.(placed, wearing, originalHand) ?? originalHand;
    const rolled: boolean = seatedHand !== originalHand;
    const pulled: number =
      Math.max(pullHeight, fingerHeight(placed, seatedHand, rolled)) - seatHeight;

    // The hover: the foot turned heel up about its toe tip by the least angle
    // whose heel clears the pull and its gripping fingers by the air once
    // the toes clear the rim by it.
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
    // The toe pivot can raise the heel only as far as its radius permits.
    // Any additional room the hand needs comes from lifting the toe as well.
    const lift: number = Math.max(
      heel.y + rim + AIR - toe.y,
      pulled + AIR - (radius - lever.y),
    );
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
    // Place the shoe beside the working foot on the reaching arm's side.
    const outward: number =
      AutoMovieEngineVector3.dot(across, workingSide) >= 0 ? 1 : -1;
    const beside: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.addScaled(
        placed.position,
        across,
        outward * (opening.width! + AIR),
      ),
      rotation: placed.rotation,
    };
    const seatedWrist: IAutoMovieVector3 = seatedHand.point;
    const besideWrist: IAutoMovieVector3 = rolled
      ? AutoMovieEngineVector3.add(
          seatedWrist,
          AutoMovieEngineVector3.subtract(beside.position, placed.position),
        )
      : wrist(beside).point;
    const hovered: IFootPose = hover(1, 1);
    const hovering: IAutoMovieMotionHumanPosture = withFoot(
      upright,
      hovered,
      bend,
    );
    // During a same-side reach, lower the arm beside the working leg.
    // The seat and the opposite plant stay fixed while the spine brings its
    // working shoulder beyond the posed leg at the heel and toe keys.
    const sideBend: number =
      outboard === undefined
        ? crossBend
        : towardFoot *
          Math.atan2(
            Math.max(
              outboard(wearing),
              outboard(withFoot(upright, hover(0, 1), bend)),
              outboard(hovering),
            ),
            Math.max(0, shoulderAtEntry.y - occupied.y),
          );
    const pelvisRoom: number = Math.min(
      hingeRoom(withFoot(upright, plantFoot, bend)),
      hingeRoom(wearing),
      hingeRoom(hovering),
    );
    const limit: number = Math.min(
      spineRoom + pelvisRoom,
      spineRoom / (1 - HUMAN_TRUNK_POSE_RHYTHM.pelvis),
    );
    const distances: Map<number, IWristDistances> = new Map();
    function distanceAt(pitch: number): IWristDistances {
      const known: IWristDistances | undefined = distances.get(pitch);
      if (known !== undefined) return known;
      const from: IAutoMovieVector3 = shoulder(
        leanedAt(1, pitch, pelvisRoom, sideBend),
      );
      const distance: IWristDistances = {
        seated: AutoMovieEngineVector3.distance(from, seatedWrist),
        beside: AutoMovieEngineVector3.distance(from, besideWrist),
      };
      distances.set(pitch, distance);
      return distance;
    }
    const common = prepareFootwearLean(
      (pitch) => {
        const { seated, beside } = distanceAt(pitch);
        return Math.max(seated, beside);
      },
      limit,
      preferred,
    );
    // When one lean cannot reach both targets, each endpoint keeps its own
    // supported reach while the footwear moves between them.
    const separate =
      common.nearest.value <= preferred
        ? undefined
        : {
            seated: prepareFootwearLean(
              (pitch) => distanceAt(pitch).seated,
              limit,
              preferred,
            ),
            beside: prepareFootwearLean(
              (pitch) => distanceAt(pitch).beside,
              limit,
              preferred,
            ),
          };
    return {
      worn,
      hover,
      hovered,
      bend,
      placed,
      beside,
      ...(rolled ? { rolledWrist: seatedHand } : {}),
      pelvisRoom,
      sideBend,
      common,
      separate,
    };
  }

  // The preferred and range leans use the same six footings. Prepare each
  // on first use so a later presentation does no work before it is tried.
  const footings: Map<number, Map<number, IFooting>> = new Map();
  return (
    presentation: wardrobeFootPassage.IPresentation,
    yaw: number = 0,
  ): wardrobeFootPassage.IPassage => {
    let hips: Map<number, IFooting> | undefined = footings.get(
      presentation.knee,
    );
    if (hips === undefined) {
      hips = new Map();
      footings.set(presentation.knee, hips);
    }
    let at: IFooting | undefined =
      yaw === 0 ? hips.get(presentation.abduction) : undefined;
    if (at === undefined) {
      at = footing(presentation.knee, presentation.abduction, yaw);
      if (yaw === 0) hips.set(presentation.abduction, at);
    }
    const {
      worn,
      hover,
      hovered,
      bend,
      placed,
      beside,
      rolledWrist,
      pelvisRoom,
      sideBend,
      common,
      separate,
    }: IFooting = at;
    const geometricReach: number = Math.min(
      common.nearest.value,
      separate === undefined
        ? Infinity
        : Math.max(separate.seated.nearest.value, separate.beside.nearest.value),
    );
    const shallow: boolean =
      presentation.lean === "preferred" ||
      (presentation.lean === "auto" && geometricReach <= preferred);
    const reach: number = shallow ? preferred : span;
    const commonReach: boolean = !(common.nearest.value > reach);
    const closest: number =
      commonReach || separate === undefined
        ? common.nearest.value
        : Math.max(separate.seated.nearest.value, separate.beside.nearest.value);
    if (closest > reach)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "prop",
        value: 1000 * (closest - reach),
        feasible: null,
        reason: `the footwear puts the ${hand} wrist ${closest.toFixed(3)} m from its shoulder at the closest supported lean, beyond its ${reach.toFixed(3)} m reach, ${(1000 * (closest - reach)).toFixed(1)} mm short`,
        fix: "bring the footwear's foot within the seated reach",
      });
    const seatedLean: number = (commonReach ? common : separate!.seated).fit(
      reach,
      shallow,
    );
    const besideLean: number = commonReach
      ? seatedLean
      : separate!.beside.fit(reach, shallow);
    const reachReserve: number = span - closest;
    const firstLean: number = remove ? seatedLean : besideLean;
    const lastLean: number = remove ? besideLean : seatedLean;
    const slideStart: number = remove ? pass : grip;
    const slideEnd: number = remove ? finish : pass;
    const fixedSlide: boolean = firstLean === lastLean;
    const leanChange: number = lastLean - firstLean;
    const slideRate: number = 1 / (slideEnd - slideStart);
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
    const first: IAutoMovieMotionHumanPosture = leanedAt(
      1,
      firstLean,
      pelvisRoom,
      sideBend,
    );
    const last: IAutoMovieMotionHumanPosture = fixedSlide
      ? first
      : leanedAt(1, lastLean, pelvisRoom, sideBend);
    const seatedTrunk: IAutoMovieMotionHumanPosture = remove ? first : last;
    const wornPosture: IAutoMovieMotionHumanPosture = withFoot(
      seatedTrunk,
      worn,
      bend,
    );
    const hoveredPosture: IAutoMovieMotionHumanPosture | undefined =
      fixedSlide ? withFoot(first, hovered, bend) : undefined;
    function posture(t: number): IAutoMovieMotionHumanPosture {
      // Reach the supported lean with the hand's grip, and unwind as the
      // hand withdraws so its return clears the supporting thigh.
      const ratio: number = share(
        Math.min(t / grip, (total - t) / (total - finish)),
      );
      const at: IFootPose = foot(t);
      if (ratio !== 1)
        return withFoot(
          leanedAt(ratio, t < grip ? firstLean : lastLean, pelvisRoom, sideBend),
          at,
          bend,
        );
      if (at === hovered && hoveredPosture !== undefined) return hoveredPosture;
      const trunk: IAutoMovieMotionHumanPosture =
        fixedSlide || t <= slideStart
          ? first
          : t >= slideEnd
            ? last
            : leanedAt(
                1,
                firstLean + leanChange * share((t - slideStart) * slideRate),
                pelvisRoom,
                sideBend,
              );
      return at === worn && trunk === seatedTrunk
        ? wornPosture
        : withFoot(trunk, at, bend);
    }

    return {
      plan: {
        base: entry.base,
        end: total,
        events: [
          { name: "footRaised", time: up },
          { name: "footLowering", time: (up + wait) },
          { name: "footDown", time: total },
        ],
        contacts,
        ...(fixedSlide
          ? { legsStill: { start: slideStart, end: slideEnd } }
          : {}),
        posture,
      },
      worn: wornPosture,
      ...(hoveredPosture === undefined ? {} : { hovered: () => hoveredPosture }),
      transition: midway,
      entryFoot,
      reachReserve,
      placed,
      beside,
      ...(rolledWrist === undefined ? {} : { rolledWrist }),
      footprint: (): wardrobeFootPassage.IFootprint =>
        prepareBounds(place(readFootprint(wornPosture), placed))({
          x: 0,
          y: 0,
          z: 0,
          w: 1,
        }),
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
    lean: "auto" | "preferred" | "range";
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
     * leaned. The full-lean samples share this posture's authored joints.
     */
    worn: IAutoMovieMotionHumanPosture;

    /** Read the fixed full-lean posture while the shoe slides under the hover. */
    hovered?: () => IAutoMovieMotionHumanPosture;

    /** The action second between the heel's turn and the toe's vertical travel. */
    transition: number;

    /** The displayed working foot's frame before the exchange. */
    entryFoot: IAutoMovieRigidTransform;

    /** Wrist reach available beyond the required supported key reach. */
    reachReserve: number;

    /*
     * The footwear's frame on the floor where the foot wears it.
     */
    placed: IAutoMovieRigidTransform;

    /** The selected seated wrist when a round pull takes a different turn. */
    rolledWrist?: IAutoMovieMotionHumanHand.IWrist;

    /*
     * The footwear's frame on the floor beside the foot, where it slides in
     * from or out to.
     */
    beside: IAutoMovieRigidTransform;

    /*
     * Read the leaned foot's collider bounds in the footwear's placed frame
     * once the caller needs to admit the opening.
     */
    footprint: () => IFootprint;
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
   * Geometric footings at the studied seated knee flexion (77 plus or minus
   * 9 degrees for the right foot, 78 for the left, Hyodo et al. 2017, tasks
   * 6 and 7, Table 2). The same-side foot can tighten first, and the
   * cross-body foot can extend first. Each footing chooses its feasible lean
   * from its real wrist targets before the arm prepares any motion.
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
    const knees: readonly number[] =
      hand === side ? [mean, mean + 9, mean - 9] : [mean - 9, mean, mean + 9];
    return knees.flatMap((knee) =>
      [ABDUCTION, away].map(
        (abduction): IPresentation => ({ knee, abduction, lean: "auto" }),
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
   * Parameter side: The foot.
   * Parameter place: The shared prepared foot and toe collider placement.
   * Parameter requested: The foot, toes and bones carrying their sockets.
   * Returns: The frame.
   */
  export function prepareFitted(
    body: IAutoMovieMotionHumanActionContext["body"],
    side: AutoMovieHumanSide,
    place: ReturnType<typeof preparePlaced>,
    requested: readonly AutoMovieHumanoidBone[],
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
    const foot: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftFoot
        : AutoMovieEngineBoneIndex.rightFoot;
    const read: ReturnType<typeof prepareReadFootBones> =
      prepareReadFootBones(body, requested);
    const sockets: ReturnType<typeof prepareHumanFootSockets> =
      prepareHumanFootSockets(body, side);
    const spin: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(UP);
    const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
      AutoMovieEngineMath.prepareConvexHull2D();
    const cores: Map<IAutoMoviePhysicalShape, readonly IAutoMovieVector3[]> =
      new Map();
    // Each collider's core in its segment frame stays fixed as the foot moves.
    function core(shape: IAutoMoviePhysicalShape): readonly IAutoMovieVector3[] {
      const known: readonly IAutoMovieVector3[] | undefined = cores.get(shape);
      if (known !== undefined) return known;
      const points: readonly IAutoMovieVector3[] =
        AutoMovieEnginePhysics.physicalShapeCore(shape).map(
          (local: IAutoMovieVector3): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(
              shape.transform.position,
              AutoMovieEngineQuaternion.rotateVector(
                shape.transform.rotation,
                local,
              ),
            ),
        );
      cores.set(shape, points);
      return points;
    }
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
      const bones: IAutoMovieResolvedBones = read(posture);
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
              core(shape).map((local: IAutoMovieVector3): IAutoMovieVector3 =>
                AutoMovieEngineVector3.add(
                  part.pose.position,
                  AutoMovieEngineQuaternion.rotateVector(
                    part.pose.rotation,
                    local,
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

/* Prepare the observed bones, with the ordinary fit's dependency handling. */
function prepareReadFootBones(
  body: IAutoMovieMotionHumanActionContext["body"],
  requested: readonly AutoMovieHumanoidBone[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  const bones: ReturnType<typeof preparePoseBones> =
    preparePoseBones(body, requested);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones =>
    bones(resolve(posture).pose);
}

/* Read profile socket bones, including a toe socket on a jointed toe. */
function footSocketBones(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
): readonly AutoMovieHumanoidBone[] {
  const name: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const { sockets } = body.surfaces;
  return [
    sockets[`heel${name}`].bone,
    sockets[`ball${name}`].bone,
    sockets[`toe${name}`].bone,
  ];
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
  ): IPlacedSegment[] => {
    const relative: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
      AutoMovieEngineRigidTransform.prepareRelative(frame);
    return segments.map(({ neutral, shapes, index }): IPlacedSegment => {
      const bone: IAutoMovieResolvedBone = bones[index]!;
      return {
        shapes,
        pose: relative({
          position: bone.worldPosition,
          rotation: AutoMovieEngineQuaternion.multiply(
            bone.worldRotation,
            neutral,
          ),
        }),
      };
    });
  };
}

/*
 * Prepare the placed segments' colliders' exact bounds with the frame turned.
 */
function prepareBounds(
  parts: readonly IPlacedSegment[],
): (turn: IAutoMovieQuaternion) => wardrobeFootPassage.IFootprint {
  return (turn: IAutoMovieQuaternion): wardrobeFootPassage.IFootprint => {
    const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
    const max: IAutoMovieVector3 = {
      x: -Infinity,
      y: -Infinity,
      z: -Infinity,
    };
    for (const { pose, shapes } of parts) {
      if (shapes.length === 0) continue;
      const turned: IAutoMovieRigidTransform = {
        position: AutoMovieEngineQuaternion.rotateVector(turn, pose.position),
        rotation: AutoMovieEngineQuaternion.multiply(turn, pose.rotation),
      };
      for (const { bounds } of shapes) {
        const box: ReturnType<IPreparedShape["bounds"]> = bounds(turned);
        min.x = Math.min(min.x, box.min.x);
        min.y = Math.min(min.y, box.min.y);
        min.z = Math.min(min.z, box.min.z);
        max.x = Math.max(max.x, box.max.x);
        max.y = Math.max(max.y, box.max.y);
        max.z = Math.max(max.z, box.max.z);
      }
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

/** Fixed shell semantics shared by every foot presentation. */
interface IShell {
  opening: IAutoMovieAffordance;
  wear: IAutoMovieAffordance;
  pull: IAutoMovieAffordance;
  fingerHeight: (
    shoe: IAutoMovieRigidTransform,
    wrist: IAutoMovieMotionHumanHand.IWrist,
    rolled: boolean,
  ) => number;
  wrist: (shoe: IAutoMovieRigidTransform) => IAutoMovieMotionHumanHand.IWrist;
  clearWrist?: (
    shoe: IAutoMovieRigidTransform,
    support: IAutoMovieMotionHumanPosture,
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ) => IAutoMovieMotionHumanHand.IWrist;
}

/*
 * One knee flexion and hip side angle's footing, shared by the leans tried on
 * it.
 */
interface IFooting {
  rolledWrist?: IAutoMovieMotionHumanHand.IWrist;

  /*
   * The foot flat where it wears the footwear.
   */
  worn: IFootPose;

  /*
   * The foot raised by a share of the hover's lift and turned heel up by a
   * share of its turn.
   */
  hover: (lifted: number, heelUp: number) => IFootPose;

  /** The raised foot at full clearance. */
  hovered: IFootPose;

  /*
   * The knee's bend hint, world metres.
   */
  bend: IAutoMovieVector3;

  /*
   * The footwear's frame on the floor where the foot wears it.
   */
  placed: IAutoMovieRigidTransform;

  /*
   * The footwear's frame before it slides under the foot.
   */
  beside: IAutoMovieRigidTransform;

  /*
   * The hip flexion available with both lower-limb targets.
   */
  pelvisRoom: number;

  /** The trunk's side bend that puts the working arm outside the bent leg. */
  sideBend: number;

  /** Supported leans for both wrist sites or, when needed, each site. */
  common: IFootwearLean;
  separate: { seated: IFootwearLean; beside: IFootwearLean } | undefined;
}

interface IWristDistances {
  seated: number;
  beside: number;
}

interface IFootwearLean {
  nearest: AutoMovieEngineMath.IBracketedMinimumResult;
  fit: (reach: number, shallow: boolean) => number;
}

/** Prepare one supported reach extremum shared by both reach tiers. */
function prepareFootwearLean(
  distance: (pitch: number) => number,
  limit: number,
  preferred: number,
): IFootwearLean {
  const atLimit: number = distance(limit);
  const terminal: AutoMovieEngineMath.IBracketedMinimumResult = {
    at: limit,
    value: atLimit,
  };
  // Deep flexion can carry the shoulder past the wrist. The two reach tiers
  // share that extremum but still take full lean where their own bound fits.
  const interior: AutoMovieEngineMath.IBracketedMinimumResult =
    atLimit > preferred && limit > 0
      ? AutoMovieEngineMath.bracketedMinimum(distance, 0, limit, 0.001)
      : terminal;
  const nearest: AutoMovieEngineMath.IBracketedMinimumResult =
    interior.value < atLimit ? interior : terminal;
  return {
    nearest,
    fit: (reach, shallow): number => {
      let pitch: number = atLimit > reach ? nearest.at : limit;
      if (!shallow) return pitch;
      if (distance(0) <= reach) return 0;
      let low: number = 0;
      for (let k: number = 0; k < BISECTIONS; ++k) {
        const middle: number = (low + pitch) / 2;
        if (distance(middle) <= reach) pitch = middle;
        else low = middle;
      }
      return pitch;
    },
  };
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
 * Halvings of the lean's search, to under a thousandth of a degree.
 */
const BISECTIONS: number = 17;
