import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanColliders } from "../../posture/internal/HumanColliders";
import { HumanHand } from "../../posture/internal/HumanHand";
import { placeHumanHandSurface } from "../../posture/internal/placeHumanHandSurface";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { alignHumanHandSurface } from "../../posture/internal/alignHumanHandSurface";
import { standPosture } from "../locomotion/stand";

/*
 * Both arms of a crossed-arms rest, set once per body before either hand
 * moves. Each palm lies on the other upper arm, so neither arm can be fitted
 * from where the other hangs, and mirrored goals leave nothing to say which
 * forearm lies over the other; both arms are therefore set together on the
 * body's quiet stance (`stand`), as the rest law set them before its
 * migration onto `Reach` (`restCrossedArms.ts` at 17f76734a^).
 *
 * Each palm lies on the front of the other upper arm, fingers round its
 * outside, moved from `ALONG` of the way to the elbow: the right palm down to
 * the left elbow and the left palm as far up the right upper arm, as the
 * pre-migration law moved them apart to part the forearms. The palm lower on
 * its arm lies nearer that arm's forward elbow, so its own forearm lies in
 * front: the right forearm lies over the left, in front of it, as folded arms
 * stack them. No study or pose library within reach measures folded arms, so
 * the stacking is a design: two forearms whose wrists lie on each other's
 * arm, both hung alike, cross no more than about 61 mm apart on an average
 * man, short of the 82 mm two forearms take, and only hanging the right arm
 * farther forward than the left carries its forearm farther in front. The
 * left arm hangs forward of its shoulder by the least hang of at least
 * `FLEXION` whose forearms both clear the trunk's colliders by the forearm's
 * radius and the skin the tangle audit allows
 * (`AutoMovieEngineFilmTolerance.SELF`), so the planner never lifts a
 * forearm off the chest; the right arm hangs farther forward by the least
 * more that leaves the forearms' axes a diameter apart less that skin, so the
 * right forearm rests on the left within it; neither more than `AHEAD`.
 * Every arm is placed in closed form: its elbow is the point of its two-bone
 * circle for its wrist nearest the elbow so hung, by the law of cosines and
 * the turn toward a pole, as ozz-animation's two-bone job places a limb
 * (`src/animation/runtime/ik_two_bone_job.cc`, MIT, 744eb9d99f60;
 * `AutoMovieEngineKinematics.solveTwoBoneIK`). Since each wrist lies on the
 * other arm, both are placed in turn until neither elbow moves by more than the film's
 * refinement, a millimetre. Both hangs are found by bisection to it.
 *
 * Both palms' places are stated on the `chest` link, the bone both shoulders
 * hang from, so they ride the trunk as the arms do and neither waits on the
 * other arm: a place on the other arm would let the planner carry it off with
 * that arm. Each elbow's pole is its placed elbow on the chest; it lies on the
 * arm's solution circle, so each arm solves to the place set here.
 * Parameter body: The body.
 * Returns: Both arms' palm places and elbow poles, prepared once per body.
 */
export function restCrossedArms(
  body: IAutoMovieMotionHumanBody,
): Readonly<Record<AutoMovieHumanSide, restCrossedArms.IArm>> {
  let found:
    | Readonly<Record<AutoMovieHumanSide, restCrossedArms.IArm>>
    | undefined = PREPARED.get(body);
  if (found === undefined) {
    found = prepare(body);
    PREPARED.set(body, found);
  }
  return found;
}

/*
 * The crossed-arms places' shape and constants.
 */
export namespace restCrossedArms {
  /*
   * One arm of the crossed-arms rest.
   */
  export interface IArm {
    /*
     * The palm's place on the front of the other upper arm: +Y the skin's
     * outward normal, +Z toward the other arm's outside, which the fingers
     * lie along.
     */
    palm: IAutoMovieMotionFrameTarget;

    /*
     * The elbow the arm bends toward, on its solution circle for the palm.
     */
    elbow: IAutoMovieMotionFrameTarget;
  }

  /*
   * The least forward hang of each upper arm when the arms are crossed,
   * degrees (provisional).
   */
  export const FLEXION: number = 20;

  /*
   * The farthest an elbow hangs ahead of its shoulder, as a share of the
   * upper arm: short of a level arm, so it still hangs (provisional).
   */
  export const AHEAD: number = 0.9;

  /*
   * Where on the other upper arm a palm lies before the forearms are set one
   * over the other, as a share of the way from the shoulder to the elbow.
   */
  export const ALONG: number = 0.75;
}

/*
 * Place both crossed arms on a body's quiet stance.
 */
function prepare(
  body: IAutoMovieMotionHumanBody,
): Record<AutoMovieHumanSide, restCrossedArms.IArm> {
  const posture: IAutoMovieMotionHumanPosture = standPosture(body, ORIGIN, 0);
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture(body, posture).pose,
  );
  const radius: number = body.measure.forearmRadius;
  const trunk: IAutoMovieMotionHumanColliders.IPlaced[] = HumanColliders.placed(
    body,
    bones,
  ).filter((segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
    TRUNK.has(segment.bone),
  );
  const arms: Record<AutoMovieHumanSide, IArm> = {
    left: arm(body, bones, "left"),
    right: arm(body, bones, "right"),
  };

  // The palms' move along the upper arms from `ALONG`: the right palm down
  // to the left elbow, the left palm up the right arm as far.
  const shift: number =
    (1 - restCrossedArms.ALONG) * Math.min(arms.left.upper, arms.right.upper);

  // Both arms at their forward hangs, each elbow placed in closed form for
  // the wrist its palm sets on the other arm.
  function placed(
    forward: Readonly<Record<AutoMovieHumanSide, number>>,
  ): IPlacedArms {
    const poles: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: pole(arms.left, forward.left),
      right: pole(arms.right, forward.right),
    };
    const elbows: Record<AutoMovieHumanSide, IAutoMovieVector3> = { ...poles };
    let places: Record<AutoMovieHumanSide, IPlace> = laid(elbows);
    // Each wrist moves with the other elbow by at most its share along that
    // arm, so the turns converge; the cap only guards the loop.
    for (let i: number = 0; i < 64; ++i) {
      let moved: number = 0;
      for (const side of SIDES) {
        const next: IAutoMovieVector3 = bent(
          arms[side],
          wrist(arms[side], places[side]),
          poles[side],
        );
        moved = Math.max(
          moved,
          AutoMovieEngineVector3.distance(next, elbows[side]),
        );
        elbows[side] = next;
      }
      places = laid(elbows);
      if (moved <= AutoMovieEngineFilmTolerance.REFINEMENT) break;
    }
    return { elbows, places };

    // Each palm on the other upper arm as the elbows stand.
    function laid(
      at: Record<AutoMovieHumanSide, IAutoMovieVector3>,
    ): Record<AutoMovieHumanSide, IPlace> {
      return {
        left: place(
          arms.left,
          arms.right,
          arms.right.shoulder,
          at.right,
          -shift,
        ),
        right: place(arms.right, arms.left, arms.left.shoulder, at.left, shift),
      };
    }
  }
  // The forearms' axes, elbow to wrist.
  function forearms(at: IPlacedArms): Record<AutoMovieHumanSide, IAxis> {
    return {
      left: [at.elbows.left, wrist(arms.left, at.places.left)],
      right: [at.elbows.right, wrist(arms.right, at.places.right)],
    };
  }
  // The left arm at a forward hang and the right arm hung forward by the
  // least more that leaves the forearms' axes a diameter apart less the
  // skin, the right forearm in front, or as far forward as an arm may hang.
  function stacked(forward: number): IPlacedArms {
    const most: number = restCrossedArms.AHEAD * arms.right.upper;
    function at(extra: number): IPlacedArms {
      return placed({ left: forward, right: Math.min(most, forward + extra) });
    }
    return at(
      halve(0, Math.max(0, most - forward), (extra: number): boolean => {
        const axes: Record<AutoMovieHumanSide, IAxis> = forearms(at(extra));
        return (
          AutoMovieEngineMath.segmentSegmentDistance(
            axes.left[0],
            axes.left[1],
            axes.right[0],
            axes.right[1],
          ) <
          2 * radius - AutoMovieEngineFilmTolerance.SELF
        );
      }),
    );
  }
  // How far the nearer forearm's axis passes outside the trunk's colliders
  // by more than the forearm's radius.
  function clearance(at: IPlacedArms): number {
    const axes: Record<AutoMovieHumanSide, IAxis> = forearms(at);
    let least: number = Infinity;
    for (const side of SIDES)
      for (const segment of trunk)
        for (const shape of segment.shapes)
          least = Math.min(
            least,
            AutoMovieEnginePhysics.physicalShapeSegmentDistance(
              segment.pose,
              shape,
              axes[side][0],
              axes[side][1],
            ) - radius,
          );
    return least;
  }
  const forward: number = halve(
    arms.left.upper * Math.sin((restCrossedArms.FLEXION * Math.PI) / 180),
    restCrossedArms.AHEAD * arms.left.upper,
    (value: number): boolean =>
      clearance(stacked(value)) < AutoMovieEngineFilmTolerance.SELF,
  );
  const crossed: IPlacedArms = stacked(forward);

  // Both palms' places are stated on the chest, the bone both shoulders hang
  // from, so each rides the trunk as the arms do and neither waits on the
  // other arm.
  const chest: IAutoMovieResolvedBone = bones.get("chest")!;
  return {
    left: {
      palm: on(
        "chest",
        chest,
        crossed.places.left.point,
        crossed.places.left.frame,
      ),
      elbow: on("chest", chest, crossed.elbows.left, IDENTITY),
    },
    right: {
      palm: on(
        "chest",
        chest,
        crossed.places.right.point,
        crossed.places.right.frame,
      ),
      elbow: on("chest", chest, crossed.elbows.right, IDENTITY),
    },
  };
}

/*
 * One arm's fixed geometry on the quiet stance.
 */
function arm(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  side: AutoMovieHumanSide,
): IArm {
  const shoulder: IAutoMovieVector3 = bones.get(
    `${side}UpperArm`,
  )!.worldPosition;
  const elbow: IAutoMovieVector3 = bones.get(`${side}LowerArm`)!.worldPosition;
  const palm: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
    body,
    side,
    "palm",
    "relaxed",
  );
  return {
    shoulder,
    upper: AutoMovieEngineVector3.distance(elbow, shoulder),
    lower: AutoMovieEngineVector3.distance(
      bones.get(`${side}Hand`)!.worldPosition,
      elbow,
    ),
    outward: { x: side === "left" ? 1 : -1, y: 0, z: 0 },
    palm,
    align: alignHumanHandSurface.prepare(palm),
    radius: body.measure.upperArmRadius,
  };
}

/*
 * The elbow hung straight down and forward of its shoulder by a forward
 * hang: the pole its arm bends toward.
 */
function pole(arm: IArm, forward: number): IAutoMovieVector3 {
  return {
    x: arm.shoulder.x,
    y:
      arm.shoulder.y -
      Math.sqrt(Math.max(0, arm.upper * arm.upper - forward * forward)),
    z: arm.shoulder.z + forward,
  };
}

/*
 * A palm laid on the front of another upper arm, fingers round its outside,
 * `ALONG` of the way from its shoulder to its elbow moved toward the elbow by
 * a shift, within the upper arm.
 */
function place(
  arm: IArm,
  other: IArm,
  shoulder: IAutoMovieVector3,
  elbow: IAutoMovieVector3,
  shift: number,
): IPlace {
  const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    elbow,
    shoulder,
  );
  const length: number = AutoMovieEngineVector3.length(span);
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    span,
    1 / length,
  );
  const front: IAutoMovieVector3 = square(FORWARD, axis);
  const fingers: IAutoMovieVector3 = square(other.outward, front);
  const along: number = Math.max(
    0,
    Math.min(length, restCrossedArms.ALONG * length + shift),
  );
  return {
    point: AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.addScaled(shoulder, axis, along),
      front,
      other.radius,
    ),
    frame: basis(front, fingers),
    // The hand turned as the reaching command lays it on the frame
    // (`motionHumanReachTrajectory`): a contact turns the frame half a turn
    // about +Z, so the palm's normal runs into the skin, against +Y, and the
    // fingers along +Z.
    hand: arm.align({
      normal: AutoMovieEngineVector3.scale(front, -1),
      forward: fingers,
    }),
  };
}

/*
 * The wrist of a hand laid on its place.
 */
function wrist(arm: IArm, at: IPlace): IAutoMovieVector3 {
  return placeHumanHandSurface(arm.palm.point, at.point, at.hand).point;
}

/*
 * The elbow of an arm whose wrist reaches a point, on its two-bone circle
 * nearest a pole: the law of cosines lifts the upper arm off the
 * shoulder-to-wrist line, toward the pole's side of it.
 */
function bent(
  arm: IArm,
  wrist: IAutoMovieVector3,
  toward: IAutoMovieVector3,
): IAutoMovieVector3 {
  const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    wrist,
    arm.shoulder,
  );
  const distance: number = AutoMovieEngineVector3.length(reach);
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    reach,
    1 / distance,
  );
  const lift: number =
    (AutoMovieEngineKinematics.solveTwoBoneIK(arm.upper, arm.lower, distance)
      .lift *
      Math.PI) /
    180;
  const side: IAutoMovieVector3 = square(
    AutoMovieEngineVector3.subtract(toward, arm.shoulder),
    line,
  );
  return AutoMovieEngineVector3.addScaled(
    AutoMovieEngineVector3.addScaled(
      arm.shoulder,
      line,
      arm.upper * Math.cos(lift),
    ),
    side,
    arm.upper * Math.sin(lift),
  );
}

/*
 * A world frame of the quiet stance as an offset on one of its links.
 */
function on(
  link: AutoMovieHumanoidBone,
  bone: IAutoMovieResolvedBone,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionFrameTarget {
  const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    bone.worldRotation,
  );
  return {
    type: "offset",
    of: { type: "link", link },
    transform: {
      position: AutoMovieEngineQuaternion.rotateVector(
        unturn,
        AutoMovieEngineVector3.subtract(point, bone.worldPosition),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(unturn, rotation),
      ),
    },
  };
}

/*
 * The least value in a range at which a monotone condition stops holding: the
 * low end when it never holds, the high end when it always does, and between
 * them the engine's bracketed bisection (`AutoMovieEngineMath.bracketedBisection`,
 * the one owner of a yes-or-no boundary) to the film's refinement
 * (`AutoMovieEngineFilmTolerance.REFINEMENT`, a millimetre), the finest a
 * position is refined to.
 */
function halve(
  low: number,
  high: number,
  short: (value: number) => boolean,
): number {
  if (!short(low)) return low;
  if (short(high)) return high;
  return AutoMovieEngineMath.bracketedBisection(
    short,
    low,
    high,
    AutoMovieEngineFilmTolerance.REFINEMENT,
  );
}

/*
 * A direction made square to a unit axis, unit length.
 */
function square(
  direction: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      direction,
      AutoMovieEngineVector3.scale(
        axis,
        AutoMovieEngineVector3.dot(direction, axis),
      ),
    ),
  );
}

/*
 * The rotation taking +Y to a unit normal and +Z to a unit direction square
 * to it: the shortest turn of +Y onto the normal, then the turn about the
 * normal that brings the carried +Z onto the direction.
 */
function basis(
  normal: IAutoMovieVector3,
  forward: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const tilt: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    AutoMovieEngineVector3.cross(UP, normal),
    (Math.acos(Math.max(-1, Math.min(1, normal.y))) * 180) / Math.PI,
  );
  const carried: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    tilt,
    FORWARD,
  );
  const spin: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    normal,
    (Math.atan2(
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.cross(carried, forward),
        normal,
      ),
      AutoMovieEngineVector3.dot(carried, forward),
    ) *
      180) /
      Math.PI,
  );
  return AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(spin, tilt),
  );
}

/*
 * Each body's crossed arms, placed on its first use.
 */
const PREPARED: WeakMap<
  IAutoMovieMotionHumanBody,
  Readonly<Record<AutoMovieHumanSide, restCrossedArms.IArm>>
> = new WeakMap();

/*
 * The trunk's bones, whose colliders the crossed forearms clear.
 */
const TRUNK: ReadonlySet<AutoMovieHumanoidBone> =
  new Set<AutoMovieHumanoidBone>([
    "hips",
    "spine",
    "chest",
    "upperChest",
    "neck",
  ]);

/*
 * Both sides, in placing order.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * The quiet stance's floor point.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * World up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * The quiet stance's heading, +Z at the origin; +X is the body's left.
 */
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * No turn.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * One arm's fixed geometry on the quiet stance, world metres.
 */
interface IArm {
  /*
   * The shoulder joint.
   */
  shoulder: IAutoMovieVector3;

  /*
   * The upper arm's length, shoulder to elbow.
   */
  upper: number;

  /*
   * The forearm's length, elbow to wrist.
   */
  lower: number;

  /*
   * The arm side's outward direction.
   */
  outward: IAutoMovieVector3;

  /*
   * The relaxed palm's place in the hand.
   */
  palm: IAutoMovieMotionHumanHand.IFrame;

  /*
   * The hand's turn that lays that palm on a frame.
   */
  align: (world: Pick<IAutoMovieMotionHumanHand.IFrame, "normal" | "forward">) => IAutoMovieQuaternion;

  /*
   * The upper arm's measured radius, where the other palm lies.
   */
  radius: number;
}

/*
 * One palm's place on the other upper arm, world.
 */
interface IPlace {
  /*
   * The palm's place, metres.
   */
  point: IAutoMovieVector3;

  /*
   * The place's frame turn: +Y the skin's normal, +Z the fingers.
   */
  frame: IAutoMovieQuaternion;

  /*
   * The hand's turn laid on that frame.
   */
  hand: IAutoMovieQuaternion;
}

/*
 * A forearm's axis, elbow to wrist, world metres.
 */
type IAxis = readonly [IAutoMovieVector3, IAutoMovieVector3];

/*
 * Both arms placed at their forward hangs.
 */
interface IPlacedArms {
  /*
   * Each elbow, world metres.
   */
  elbows: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /*
   * Each palm's place on the other upper arm.
   */
  places: Record<AutoMovieHumanSide, IPlace>;
}
