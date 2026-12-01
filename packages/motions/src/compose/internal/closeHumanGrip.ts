import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineKinematicsChains,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { humanGripRestOverlap } from "./humanGripRestOverlap";
import { HUMAN_GRIP_CLOSING } from "./HUMAN_GRIP_CLOSING";
import { humanGripBones } from "./humanGripBones";
import { humanGripChain } from "./humanGripChain";
import { humanGripPhalanges } from "./humanGripPhalanges";

/*
 * The digits a grip kind leaves idle but tucks, curled after the closing
 * digits until each phalanx meets the object or the digit closes into the
 * palm. A pinch's ring and little fingers left straight reach past the small
 * item into the surface it rests on (a die pinched from a bench put them
 * 26 mm into the bench), so they fold out of the way within the hand.
 */
const HUMAN_GRIP_TUCKED: Readonly<
  Record<AutoMovieGripKind, readonly IAutoMovieMotionHumanGrip.Digit[]>
> = {
  power: [],
  lateral: [],
  "two-hand": [],
  hook: [],
  precision: ["Ring", "Little"],
};

/*
 * Close a hand's digits on an object. On a box thinner than the digits'
 * phalanges (a phone's case), a palm grip's digits close behind its face away
 * from the palm (`farFaces`). A thumb that would close from inside the
 * object closes from its base opened instead (`clearThumb`).
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter kind: The grip kind.
 * Parameter hand: The hand's planned world frame: its wrist joint and its
 * rotation from rest.
 * Parameter colliders: The object's colliders in the world at the grasp.
 * Parameter from: The digit angles the closure starts from, clinical degrees; the
 * rest hand when absent.
 * Parameter others: Another hand's phalanges in the world at the grasp, which
 * no digit closes into; none when absent.
 * Returns: The closed finger angles of that hand and each closing digit's
 * final gap, metres.
 */
export function closeHumanGrip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  kind: AutoMovieGripKind,
  hand: IAutoMovieMotionHumanHand.IWrist,
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  from: IAutoMovieMotionHumanPosture["joints"] = {},
  others: readonly IAutoMovieCurlChainUntilContact.ICollider[] = [],
): IAutoMovieMotionHumanGrip.ICloseResult {
  // Carry the object into the rest hand's frame: rest = R0 R^-1 (world - W) + P0.
  const neutral: IAutoMovieResolvedBones =
    poseBones(
      body,
      {
        skeleton: body.skeleton.id,
        root: null,
        joints: [],
      },
      [
        `${side}Hand`,
        ...WRAPPING.flatMap((digit) => humanGripBones(side, digit).slice(0, 2)),
      ].filter(
(value: AutoMovieHumanoidBone, at: number, list: readonly AutoMovieHumanoidBone[]): boolean => list.indexOf(value) === at,
),
    );
  const rest: IAutoMovieResolvedBone = neutral[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
  const carry: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    rest.worldRotation,
    AutoMovieEngineQuaternion.inverse(hand.rotation),
  );
  const moved: IAutoMovieCurlChainUntilContact.ICollider[] = colliders.map(
    (
      c: IAutoMovieCurlChainUntilContact.ICollider,
    ): IAutoMovieCurlChainUntilContact.ICollider => ({
      shape: c.shape,
      frame: {
        position: AutoMovieEngineVector3.add(
          rest.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            carry,
            AutoMovieEngineVector3.subtract(c.frame.position, hand.point),
          ),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(carry, c.frame.rotation),
        ),
      },
    }),
  );
  // The closing digits first, then the tucked ones, whose gaps are no grip's.
  const closing: readonly IAutoMovieMotionHumanGrip.Digit[] = HUMAN_GRIP_CLOSING[kind];
  const tucked: readonly IAutoMovieMotionHumanGrip.Digit[] = HUMAN_GRIP_TUCKED[kind];
  const digits: readonly IAutoMovieMotionHumanGrip.Digit[] = [
    ...closing,
    ...tucked,
  ];
  const chains: IAutoMovieCurlChainUntilContact.IChain[] = digits.map(
    (
      d: IAutoMovieMotionHumanGrip.Digit,
    ): IAutoMovieCurlChainUntilContact.IChain => humanGripChain(body, side, d),
  );
  // Another hand's phalanges, carried into this rest hand's frame as the
  // object is, so no digit closes into them.
  const beside: IAutoMovieCurlChainUntilContact.ICollider[] = others.map(
    (
      c: IAutoMovieCurlChainUntilContact.ICollider,
    ): IAutoMovieCurlChainUntilContact.ICollider => ({
      shape: c.shape,
      frame: {
        position: AutoMovieEngineVector3.add(
          rest.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            carry,
            AutoMovieEngineVector3.subtract(c.frame.position, hand.point),
          ),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(carry, c.frame.rotation),
        ),
      },
    }),
  );
  // A slab held against the palm keeps the digits behind its far face; a
  // pinch or a hook takes a plate between digits on both its faces, so its
  // far face is where a digit closes (a shoe's heel counter pinched across
  // its wall).
  const stops: IAutoMovieCurlChainUntilContact.ICollider[] = PALMED.includes(kind)
    ? farFaces(
        moved,
        rest.worldPosition,
        Math.max(
          ...chains.flatMap(
            (c: IAutoMovieCurlChainUntilContact.IChain): number[] => [
              ...c.radii,
            ],
          ),
        ),
        body.measure.hand,
      )
    : [];
  function curl(
    start: IAutoMovieMotionHumanPosture["joints"],
    curled: IAutoMovieCurlChainUntilContact.IChain,
    fixed: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  ): IAutoMovieCurlChainUntilContact.IResult {
    return AutoMovieEngineKinematicsChains.curlChainUntilContact({
      skeleton: body.skeleton,
      pose: {
        skeleton: body.skeleton.id,
        root: null,
        joints: (
          Object.entries(start) as [
            AutoMovieHumanoidBone,
            readonly [number, number, number],
          ][]
        ).map(
          ([bone, a]): IAutoMovieJointPose => ({
            bone,
            flexion: a[0],
            abduction: a[1],
            twist: a[2],
          }),
        ),
      },
      chains: [curled],
      colliders: [...moved, ...stops, ...beside, ...fixed],
      jointAxes: AutoMovieEngineHumanoidJointAxes,
      restFrames: AutoMovieEngineHumanoidRestFrame,
      topology: body.topology,
      resolution: body.poseResolution,
    });
  }
  // A power grip on a bar wraps the bar along its line across the palm
  // (`wrapped`). A thumb that would start inside the part, in any grip,
  // starts from its base opened instead (`clearThumb`), as a grasp planner
  // opens the hand before it closes it (GraspIt! `83a6d4c`,
  // `src/DBase/graspit_db_planner.cpp`, `testGraspDynamic`): a pinch taken
  // from above a flat part, its palm down, rests the thumb below the
  // fingers' pads.
  const line: IAutoMovieVector3 | undefined =
    kind === "power"
      ? barLine(
          moved,
          AutoMovieEngineVector3.add(
            rest.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              rest.worldRotation,
              HumanHand.offset(body, side, "palm", "flat").point,
            ),
          ),
        )
      : undefined;
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...(line === undefined ? from : wrapped(body, side, rest, line, from)),
  };
  function read(pose: IAutoMoviePose): void {
    for (const j of pose.joints)
      joints[j.bone] = [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0];
  }
  // Each digit curls in closing order against the object and every digit
  // already closed, its phalanges at the body's own radii, so no finger
  // folds through a neighbour (a ring finger through the middle finger's
  // base, a tucked finger through a closed one).
  const gaps: Partial<Record<IAutoMovieMotionHumanGrip.Digit, number>> = {};
  digits.forEach(
    (digit: IAutoMovieMotionHumanGrip.Digit, i: number): void => {
      const curled: IAutoMovieCurlChainUntilContact.IChain = chains[i]!;
      const index: number = WRAPPING.indexOf(digit);
      const previous: IAutoMovieCurlChainUntilContact.IChain | undefined =
        index > 0 && digits[i - 1] === WRAPPING[index - 1]
          ? chains[i - 1]
          : undefined;
      const overlap:
        | IAutoMovieCurlChainUntilContact.IRestOverlap
        | undefined =
        previous === undefined
          ? undefined
          : humanGripRestOverlap(neutral, curled, previous);
      const placed: IAutoMovieCurlChainUntilContact.ICollider[] = humanGripPhalanges(
        body,
        joints,
        digits
          .slice(0, i)
          .flatMap(
            (d: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
              humanGripBones(side, d),
          ),
        previous?.bones[0],
        overlap,
      );
      let result: IAutoMovieCurlChainUntilContact.IResult = curl(
        joints,
        curled,
        placed,
      );
      if (digit === "Thumb" && result.chains[0]!.gap < 0)
        result = curl(clearThumb(body, side, joints), curled, placed);
      if (
        kind === "hook" &&
        overlap !== undefined &&
        result.chains[0]!.gap < 0
      )
        result = spreadHook(body, joints, overlap.bone, result, (start) =>
          curl(start, curled, placed),
        );
      read(result.pose);
      if (i < closing.length) gaps[digit] = result.chains[0]!.gap;
    },
  );
  return { joints, gaps };
}

/*
 * The stops beyond each thin slab's far face that the closing digits curl
 * against (`HumanGrip.close`). A digit wrapping the side of a box thinner than
 * its own phalanx lies with that phalanx's capsule straddling the box's
 * mid-plane, so the capsule reaches past the face away from the palm by its
 * radius less half the thickness (a phone's case and the screen beyond it).
 * The digits of a hand holding a slab against its palm (`PALMED`) stay on its
 * back and sides, behind the far face: a region beyond that face stops every
 * phalanx where its capsule first meets the face's plane. The far face is the
 * one farther from the wrist. The region is a hand's length thick and reaches
 * a hand's length past the slab's other faces, since no digit reaches farther
 * from the wrist.
 * A slab is a plate: thin across one axis alone. A box no broader than a
 * phalanx across a second axis too (a die, a stick) has no back for the digits
 * to stay on; they pinch or wrap it across its sides, so it gets no stop.
 * Parameter colliders: The object's colliders in the rest hand's frame.
 * Parameter wrist: The rest hand's wrist joint, same frame.
 * Parameter radius: The thickest closing phalanx's radius, metres.
 * Parameter hand: The hand's length, metres.
 * Returns: One stop per box thinner than the phalanx's diameter across exactly
 * one axis.
 */
function farFaces(
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  wrist: IAutoMovieVector3,
  radius: number,
  hand: number,
): IAutoMovieCurlChainUntilContact.ICollider[] {
  return colliders.flatMap(
    (
      collider: IAutoMovieCurlChainUntilContact.ICollider,
    ): IAutoMovieCurlChainUntilContact.ICollider[] => {
      const shape: IAutoMoviePhysicalShape = collider.shape;
      if (shape.kind !== "box") return [];
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        collider.frame.rotation,
        shape.transform.rotation,
      );
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        collider.frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          collider.frame.rotation,
          shape.transform.position,
        ),
      );
      // The box's thinnest axis, in its own frame.
      const half: IAutoMovieVector3 = shape.halfExtents;
      const thin: FarFacesAxis =
        half.x <= half.y && half.x <= half.z
          ? "x"
          : half.y <= half.z
            ? "y"
            : "z";
      const across: number = (["x", "y", "z"] as const).filter(
        (axis: FarFacesAxis): boolean => half[axis] < radius,
      ).length;
      if (across !== 1) return [];
      const unit: IAutoMovieVector3 = {
        x: thin === "x" ? 1 : 0,
        y: thin === "y" ? 1 : 0,
        z: thin === "z" ? 1 : 0,
      };
      const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        unit,
      );
      const far: number =
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(centre, wrist),
          axis,
        ) >= 0
          ? 1
          : -1;
      return [
        {
          shape: {
            ...shape,
            id: `${shape.id}:far`,
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
            halfExtents: {
              x: thin === "x" ? hand / 2 : half.x + hand,
              y: thin === "y" ? hand / 2 : half.y + hand,
              z: thin === "z" ? hand / 2 : half.z + hand,
            },
          },
          frame: {
            position: AutoMovieEngineVector3.add(
              centre,
              AutoMovieEngineVector3.scale(axis, far * (half[thin] + hand / 2)),
            ),
            rotation,
          },
        },
      ];
    },
  );
}

/* A hook starts with the least change in knuckle abduction that permits
 * closure against the same contacts. Its trial spacing matches the curl's
 * one-degree flexion scan, including both ROM endpoints.
 */
function spreadHook(
  body: IAutoMovieMotionHumanBody,
  joints: IAutoMovieMotionHumanPosture["joints"],
  bone: AutoMovieHumanoidBone,
  original: IAutoMovieCurlChainUntilContact.IResult,
  curl: (
    start: IAutoMovieMotionHumanPosture["joints"],
  ) => IAutoMovieCurlChainUntilContact.IResult,
): IAutoMovieCurlChainUntilContact.IResult {
  const range =
    AutoMovieEngineKinematics.getConstraint(
      bone,
      body.bones[AutoMovieEngineBoneIndex[bone]]?.constraint ?? null,
    )?.abduction ?? null;
  if (range === null) return original;
  const [flexion, abduction, twist] = joints[bone] ?? [0, 0, 0];
  for (let step: number = 1; ; ++step) {
    const above: number = Math.min(range.max, abduction + step);
    const below: number = Math.max(range.min, abduction - step);
    for (const trial of [above, below]) {
      if (trial === abduction || Math.abs(trial - abduction) <= step - 1)
        continue;
      const result: IAutoMovieCurlChainUntilContact.IResult = curl({
        ...joints,
        [bone]: [flexion, trial, twist],
      });
      if (result.chains[0]!.gap >= 0) return result;
    }
    if (above === range.max && below === range.min) return original;
  }
}

function barLine(
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  socket: IAutoMovieVector3,
): IAutoMovieVector3 | undefined {
  let nearest: number = Infinity;
  let line: IAutoMovieVector3 | undefined;
  for (const { shape, frame } of colliders) {
    if (shape.kind !== "capsule") continue;
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      frame.rotation,
      shape.transform.rotation,
    );
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      { x: 0, y: 1, z: 0 },
    );
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        shape.transform.position,
      ),
    );
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      socket,
      centre,
    );
    const along: number = Math.max(
      -shape.halfLength,
      Math.min(shape.halfLength, AutoMovieEngineVector3.dot(offset, axis)),
    );
    const distance: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.addScaled(offset, axis, -along),
    );
    if (distance <= 2 * shape.radius && distance < nearest) {
      nearest = distance;
      line = axis;
    }
  }
  return line;
}

/*
 * The start a power grip closes from on a bar: each finger's knuckle abducted
 * so the finger flexes in the plane square to the bar's line across the palm,
 * as the fingers of a hand wrapping a handle laid diagonally across its palm
 * deviate toward the little finger's side to wrap it (Napier 1956, J Bone
 * Joint Surg 38-B:902). The abduction is the signed turn, about the palm's
 * normal, from the finger's direction at the start to the bar's
 * perpendicular nearest it, the turn's sense on the knuckle read from one
 * degree of abduction, within the knuckle's range.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter rest: The rest hand bone, whose frame the line is given in.
 * Parameter line: The bar's line, unit, in the rest hand's frame.
 * Parameter from: The digit angles the closure would start from.
 * Returns: Those angles with each finger's knuckle abducted.
 */
function wrapped(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rest: IAutoMovieResolvedBone,
  line: IAutoMovieVector3,
  from: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieMotionHumanPosture["joints"] {
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      rest.worldRotation,
      HumanHand.offset(body, side, "grip", "flat").normal,
    ),
  );
  function onPalm(direction: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.addScaled(
        direction,
        normal,
        -AutoMovieEngineVector3.dot(direction, normal),
      ),
    );
  }
  const square: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(normal, onPalm(line)),
  );
  // The signed angle from one palm direction to another about the normal.
  function turn(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    return (
      (Math.atan2(
        AutoMovieEngineVector3.dot(normal, AutoMovieEngineVector3.cross(a, b)),
        AutoMovieEngineVector3.dot(a, b),
      ) *
        180) /
      Math.PI
    );
  }
  const out: IAutoMovieMotionHumanPosture["joints"] = { ...from };
  for (const digit of WRAPPING) {
    const [proximal, intermediate]: AutoMovieHumanoidBone[] = humanGripBones(
      side,
      digit,
    );
    const at: readonly [number, number, number] = out[proximal!] ?? [0, 0, 0];
    function direction(abduction: number): IAutoMovieVector3 {
      const bones: IAutoMovieResolvedBones =
        poseBones(
          body,
          {
            skeleton: body.skeleton.id,
            root: null,
            joints: [
              {
                bone: proximal!,
                flexion: at[0],
                abduction,
                twist: at[2],
              },
            ],
          },
          [proximal!, intermediate!],
        );
      return onPalm(
        AutoMovieEngineVector3.subtract(
          bones[AutoMovieEngineBoneIndex[intermediate!]]!.worldPosition,
          bones[AutoMovieEngineBoneIndex[proximal!]]!.worldPosition,
        ),
      );
    }
    const finger: IAutoMovieVector3 = direction(at[1]);
    const toward: IAutoMovieVector3 =
      AutoMovieEngineVector3.dot(finger, square) >= 0
        ? square
        : AutoMovieEngineVector3.scale(square, -1);
    // One degree of abduction turns the finger this sense about the normal.
    const sense: number = Math.sign(turn(finger, direction(at[1] + 1))) || 1;
    const range: { min: number; max: number } | null | undefined =
      AutoMovieEngineKinematics.getConstraint(
        proximal!,
        body.bones[AutoMovieEngineBoneIndex[proximal!]]?.constraint ?? null,
      )?.abduction;
    const asked: number = at[1] + sense * turn(finger, toward);
    out[proximal!] = [
      at[0],
      range === null || range === undefined
        ? asked
        : Math.min(range.max, Math.max(range.min, asked)),
      at[2],
    ];
  }
  return out;
}

/*
 * A closure's start with the thumb's base opened: its carpometacarpal joint
 * at the end of its range that carries the thumb back from the palm
 * (retroposition, the low end of its flexion), so a thumb whose start lies
 * inside the object begins clear of it and closes over the fingers.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter from: The digit angles the closure would start from.
 * Returns: Those angles with the thumb's base opened.
 */
function clearThumb(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieMotionHumanPosture["joints"] {
  const base: AutoMovieHumanoidBone = humanGripBones(side, "Thumb")[0]!;
  const at: readonly [number, number, number] = from[base] ?? [0, 0, 0];
  const flexion: { min: number; max: number } | null | undefined =
    AutoMovieEngineKinematics.getConstraint(
      base,
      body.bones[AutoMovieEngineBoneIndex[base]]?.constraint ?? null,
    )?.flexion;
  return {
    ...from,
    [base]: [flexion?.min ?? at[0], at[1], at[2]],
  };
}

/*
 * The grip kinds that hold an object against the palm (each hand of a
 * two-hand hold grips as a power grip), whose digits stay behind a slab's
 * far face (`farFaces`).
 */
const PALMED: readonly AutoMovieGripKind[] = [
  "power",
  "two-hand",
];

/*
 * The fingers a power grip wraps a bar with, whose knuckles `wrapped` turns.
 */
const WRAPPING: readonly IAutoMovieMotionHumanGrip.Digit[] = [
  "Index",
  "Middle",
  "Ring",
  "Little",
];

/*
 * The alternatives of `FarFacesAxis`'s site: a box's own axis.
 */
type FarFacesAxis = "x" | "y" | "z";
