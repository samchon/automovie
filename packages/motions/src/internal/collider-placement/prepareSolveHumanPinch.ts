import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandPinchBox,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanGripBones } from "../pickup/prepareHumanGripBones";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_PINCH_CONTACT } from "../hand-kinematics/HUMAN_PINCH_CONTACT";
import type { IHumanColliderPlacementPlaced } from "../../internal/collider-placement/IHumanColliderPlacementPlaced";
import type { IHumanPinchSeed } from "../hand-kinematics/IHumanPinchSeed";
import { prepareAlignHumanHandSurface } from "../hand-kinematics/prepareAlignHumanHandSurface";
import { prepareHumanCollidersPlaced } from "../../internal/collider-placement/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { preparePoseHumanJoints } from "../body-kinematics/preparePoseHumanJoints";
import { prepareSolveHumanPinchSeed } from "../../posture/internal/prepareSolveHumanPinchSeed";

/*
 * The precision pinch: the thumb and index pads opposed along one axis, an
 * item's width apart (pad-to-pad opposition, Napier 1956, J. Bone Joint Surg.
 * 38-B:902; Cutkosky 1989, IEEE Trans. Robot. Autom. 5:269, where the two pads
 * press on parallel faces along their common normal), solved on the neutral
 * wrist so every user turns the result onto its own item.
 *
 * `solveHumanPinchSeed` solves the digits; this places a box on the seed: its pinched x faces on the two planes
 * square to the axis through the pads, centred on the pads, turned about the
 * axis so its support face looks away from the hand's bulk, and, on a
 * support, lowered within the pinch by the least that lifts every hand
 * collider `HUMAN_PINCH_CONTACT` above the face the box rests on (closed form from the
 * hand's lowest collider point along that face's normal).
 *
 * A pinch of two faces a width apart, or of a box by its x faces.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: The reader of the digit angles, the pads' midpoint and axis, and a
 * box's frame, all relative to the wrist, from what is pinched.
 * Throws: `affordance` (axis `item`) where the pads cannot oppose at the
 * width; `parameter` (axis `support`) for a support face not square to the
 * pinched faces; `affordance` (axis `support`) where the hand cannot clear
 * the support with the pads still on the faces.
 */
export function prepareSolveHumanPinch(
  body: IAutoMovieMotionHumanBody,
  side: IAutoMovieMotionHumanHand.IPinch["side"],
): (
  item: IAutoMovieMotionHumanHand.IPinch["item"],
) => IAutoMovieMotionHumanHand.IPinched {
  const seed = prepareSolveHumanPinchSeed(body, side);
  const posed = preparePoseBones(body);
  const joined = preparePoseHumanJoints(body);
  const wristIndex: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  const bonesOf: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const colliders = prepareHumanCollidersPlaced(
    body,
    [`${side}Hand`, ...DIGITS.flatMap(bonesOf)],
    (segment): ShapeSpan[] =>
      segment.shapes.map(AutoMovieEnginePhysics.preparePhysicalShapeSpan),
  );
  return (
    item: IAutoMovieMotionHumanHand.IPinch["item"],
  ): IAutoMovieMotionHumanHand.IPinched => {
    const width: number =
    item.type === "box" ? 2 * item.box.halfExtents.x : item.width;
    const solved: IHumanPinchSeed = seed(width);
    if (!solved.met)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "item",
      value: width,
      reason: `the ${side} thumb and index pads cannot face each other ${(width * 1000).toFixed(1)} mm apart within their joints' ranges`,
      fix: "pinch a narrower pair of faces, or take the item in a grip of the palm",
    });
    if (item.type === "width")
    return {
      joints: solved.joints,
      contact: solved.contact,
      axis: solved.axis,
    };
    const box: IAutoMovieMotionHumanHandPinchBox = item;

  // On the neutral wrist, so the result is wrist-relative.
    const bones: IAutoMovieResolvedBones = posed(joined(solved.joints));
    const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
      bones[wristIndex]!,
    );
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      wrist.rotation,
      solved.axis,
    );
    const middle: IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.prepareCompose(wrist)({
      position: solved.contact,
      rotation: AutoMovieEngineQuaternion.identity(),
    }).position;

    const up: IAutoMovieVector3 = box.support?.normal ?? Y;
    if (Math.abs(AutoMovieEngineVector3.dot(up, X)) > PARALLEL)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "support",
      value: AutoMovieEngineVector3.dot(up, X),
      reason: "the face the box rests on is not square to the two x faces the pads pinch",
      fix: "rest the box on a face square to the pinched x faces",
    });

  // The box's face away from the hand's bulk: the direction square to the
  // axis along which the whole hand stands farthest above the pads' line,
  // its lowest collider point read by each placed shape's span. Scanned
  // every `SCAN` degrees about the axis, then located by Brent's method
  // (`bracketedMinimum`) to the engine's angular resolution. The support's
  // outward normal (the box's +Y in the air) is turned onto it, so the hand
  // stays on the free side of what the box rests on.
    const lowest = prepareLowest(colliders(bones), middle);
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      wrist.position,
      middle,
    );
    const u: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.addScaled(
        toward,
        axis,
        -AutoMovieEngineVector3.dot(toward, axis),
      ),
    );
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.cross(axis, u);
    function direction(degrees: number): IAutoMovieVector3 {
      const radians: number = (degrees * Math.PI) / 180;
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(u, Math.cos(radians)),
        AutoMovieEngineVector3.scale(v, Math.sin(radians)),
      );
    }
    let best: number = 0;
    for (let degrees: number = SCAN; degrees < 360; degrees += SCAN)
    if (lowest(direction(degrees)) > lowest(direction(best))) best = degrees;
    const turn: number = AutoMovieEngineMath.bracketedMinimum(
      (degrees: number): number => -lowest(direction(degrees)),
      best - SCAN,
      best + SCAN,
      AutoMovieEngineRomTolerance,
    ).at;
    const across: IAutoMovieVector3 = direction(turn);
    const rotation: IAutoMovieQuaternion = prepareAlignHumanHandSurface({
    normal: X,
    forward: up,
  })({ normal: axis, forward: across });

  // The least lowering of the box within the pinch that lifts every hand
  // collider `HUMAN_PINCH_CONTACT` above the face it rests on: the plane moves with the
  // box, so the gap grows one for one.
    let lowered: number = 0;
    if (box.support !== undefined) {
      const plane: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineQuaternion.rotateVector(rotation, box.support.point),
        across,
      );
      lowered = Math.max(0, HUMAN_PINCH_CONTACT - (lowest(across) - plane));
      const room: number = extent(box.box, up);
      if (lowered > room)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "support",
        value: lowered,
        feasible: { kind: "range", minimum: 0, maximum: room, unit: "m" },
        reason: `the ${side} hand clears the face the box rests on only with the pads ${(lowered * 1000).toFixed(1)} mm up a face ${(room * 1000).toFixed(1)} mm high`,
        fix: "pinch a taller item, or lift the item by another grip first",
      });
    }
    const shape: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.addScaled(middle, across, -lowered),
      rotation,
    };
    const posedBox: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareParent(box.box.transform)(shape);
    return {
      joints: solved.joints,
      contact: solved.contact,
      axis: solved.axis,
      item: AutoMovieEngineRigidTransform.prepareRelative(wrist)(posedBox),
    };
  };
}

/* How far the hand's lowest collider point stands from the pads' middle along a
 * direction. */
function prepareLowest(
  placed: readonly IHumanColliderPlacementPlaced<ShapeSpan[]>[],
  middle: IAutoMovieVector3,
): (along: IAutoMovieVector3) => number {
  return (along: IAutoMovieVector3): number => {
    let least: number = Infinity;
    for (const { pose, prepared } of placed)
      for (const span of prepared)
        least = Math.min(least, span(pose, along)[0]);
    return least - AutoMovieEngineVector3.dot(middle, along);
  };
}

type ShapeSpan = ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSpan>;

/* The box's half extent along a direction of its own frame. */
function extent(
  box: IAutoMoviePhysicalShapeBox,
  direction: IAutoMovieVector3,
): number {
  return (
    Math.abs(box.halfExtents.x * direction.x) +
    Math.abs(box.halfExtents.y * direction.y) +
    Math.abs(box.halfExtents.z * direction.z)
  );
}

/* The digits of a hand. */
const DIGITS: readonly IAutoMovieMotionHumanGrip.Digit[] = [
  "Thumb",
  "Index",
  "Middle",
  "Ring",
  "Little",
];

/* The box's own x and y axes. */
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/* The step of the scan about the axis for the hand's clearest side, degrees. */
const SCAN: number = 10;
/* How far from square to the pinched axis a support normal may lie. */
const PARALLEL: number = 1e-6;
