import {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
} from "@automovie/interface";

import { AutoMovieCoreTransform } from "../../../math/algebra/AutoMovieCoreTransform";
import { prepareKey } from "./prepareKey";

// A joint stop across the three articulation axes (unset axes stay null). The
// arm gestures are authored in **clinical** space (abduction 0 = arm down, 90 =
// horizontal, 180 = overhead: the same value raises either arm); the per-side
// rest-frame remap that fits it to a rig lives in the render, not these angles.
function gestureJoint(
  bone: AutoMovieHumanoidBone,
  axes: Partial<Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">>,
): IAutoMovieJointPose {
  return {
    bone,
    flexion: axes.flexion ?? null,
    abduction: axes.abduction ?? null,
    twist: axes.twist ?? null,
  };
}

/**
 * Each generic gesture as a list of `[fraction, joints]` stops over the beat:
 * every angle hand-kept inside the humanoid ROM (bow bends the spine forward, a
 * nod dips the head, a shake twists it, a crouch folds hips and knees). The
 * fractions are of the action's `duration`, so the same shape stretches to
 * whatever length the beat asks for.
 */
interface IGestureStop {
  /** Its share of the action's duration. */
  ratio: number;

  /** The joints it states. */
  joints: readonly IAutoMovieJointPose[];
}

const BOW: readonly IGestureStop[] = [
  {
    ratio: 0,
    joints: [
      gestureJoint("spine", { flexion: 0 }),
      gestureJoint("head", { flexion: 0 }),
    ],
  },
  {
    ratio: 0.35,
    joints: [
      gestureJoint("spine", { flexion: 50 }),
      gestureJoint("head", { flexion: 15 }),
    ],
  },
  {
    ratio: 0.7,
    joints: [
      gestureJoint("spine", { flexion: 50 }),
      gestureJoint("head", { flexion: 15 }),
    ],
  },
  {
    ratio: 1,
    joints: [
      gestureJoint("spine", { flexion: 0 }),
      gestureJoint("head", { flexion: 0 }),
    ],
  },
];

const NOD: readonly IGestureStop[] = [
  { ratio: 0, joints: [gestureJoint("head", { flexion: 0 })] },
  { ratio: 0.25, joints: [gestureJoint("head", { flexion: 22 })] },
  { ratio: 0.5, joints: [gestureJoint("head", { flexion: 2 })] },
  { ratio: 0.75, joints: [gestureJoint("head", { flexion: 22 })] },
  { ratio: 1, joints: [gestureJoint("head", { flexion: 0 })] },
];

const SHAKE: readonly IGestureStop[] = [
  { ratio: 0, joints: [gestureJoint("head", { twist: 0 })] },
  { ratio: 0.25, joints: [gestureJoint("head", { twist: 30 })] },
  { ratio: 0.5, joints: [gestureJoint("head", { twist: -30 })] },
  { ratio: 0.75, joints: [gestureJoint("head", { twist: 30 })] },
  { ratio: 1, joints: [gestureJoint("head", { twist: 0 })] },
];

const CROUCH: readonly IGestureStop[] = [
  { ratio: 0, joints: crouchPose(0) },
  { ratio: 0.3, joints: crouchPose(1) },
  { ratio: 0.7, joints: crouchPose(1) },
  { ratio: 1, joints: crouchPose(0) },
];

/**
 * A front kick with the right leg: chamber the knee up, snap the shin out,
 * re-chamber, lower. Hip flexion raises the leg (no abduction, so no mirror
 * issue); the small spine extension counter-balances. All within humanoid
 * ROM (upperLeg flexion ≤120, knee ≤150, spine ≥−30).
 */
const KICK: readonly IGestureStop[] = [
  { ratio: 0, joints: [] },
  {
    ratio: 0.22,
    joints: [
      gestureJoint("rightUpperLeg", { flexion: 55 }),
      gestureJoint("rightLowerLeg", { flexion: 75 }),
      gestureJoint("spine", { flexion: -6 }),
    ],
  },
  {
    ratio: 0.42,
    joints: [
      gestureJoint("rightUpperLeg", { flexion: 68 }),
      gestureJoint("rightLowerLeg", { flexion: 6 }),
      gestureJoint("spine", { flexion: -8 }),
    ],
  },
  {
    ratio: 0.62,
    joints: [
      gestureJoint("rightUpperLeg", { flexion: 52 }),
      gestureJoint("rightLowerLeg", { flexion: 72 }),
      gestureJoint("spine", { flexion: -5 }),
    ],
  },
  { ratio: 1, joints: [] },
];

/**
 * A stagger: the trunk lurches off balance (spine bends and leans to one
 * side), a leg braces, then overcorrects the other way and settles (a
 * trunk/leg loss of balance, no arm abduction). All within humanoid ROM
 * (spine flexion ≤80/extension ≥−30, abduction ±35).
 */
const STAGGER: readonly IGestureStop[] = [
  { ratio: 0, joints: [] },
  {
    ratio: 0.2,
    joints: [
      gestureJoint("spine", { flexion: 18, abduction: 24 }),
      gestureJoint("rightUpperLeg", { flexion: 30 }),
      gestureJoint("rightLowerLeg", { flexion: 22 }),
    ],
  },
  {
    ratio: 0.5,
    joints: [
      gestureJoint("spine", { flexion: 6, abduction: -20 }),
      gestureJoint("leftUpperLeg", { flexion: 24 }),
      gestureJoint("leftLowerLeg", { flexion: 16 }),
    ],
  },
  { ratio: 0.75, joints: [gestureJoint("spine", { flexion: 8, abduction: 6 })] },
  { ratio: 1, joints: [] },
];

/**
 * A one-arm wave: raise the right arm (clinical +abduction, read up through
 * the rest frame) and swing the forearm side to side at the elbow, the idle
 * left arm resting down at the side (not left in the T-pose rest).
 */
const WAVE: readonly IGestureStop[] = [
  { ratio: 0, joints: [] },
  { ratio: 0.15, joints: wavePose(0) },
  { ratio: 0.4, joints: wavePose(55) },
  { ratio: 0.65, joints: wavePose(12) },
  { ratio: 0.85, joints: wavePose(55) },
  { ratio: 1, joints: [] },
];

/**
 * A two-arm celebration: both arms thrown up in a V and pumped. In clinical
 * space the raise is +abduction on both arms alike: no per-side mirror.
 */
const CELEBRATE: readonly IGestureStop[] = [
  { ratio: 0, joints: [] },
  { ratio: 0.22, joints: celebratePose(1) },
  { ratio: 0.45, joints: celebratePose(1.1) },
  { ratio: 0.7, joints: celebratePose(1) },
  { ratio: 1, joints: [] },
];

/**
 * Draw a bow (right-handed): the left arm reaches forward to hold the bow
 * (clinical flexion raises it to the horizontal, elbow near-straight), the
 * right hand draws the string back to the cheek (shoulder abducted to
 * shoulder height, elbow folded hard) and holds, then the loose springs the
 * draw hand forward.
 */
const DRAW: readonly IGestureStop[] = [
  { ratio: 0, joints: [] },
  { ratio: 0.3, joints: drawPose() },
  { ratio: 0.62, joints: drawPose() },
  {
    ratio: 0.82,
    joints: [
      gestureJoint("leftUpperArm", { flexion: 86, abduction: 8 }),
      gestureJoint("rightUpperArm", { abduction: 70, flexion: 34 }),
      gestureJoint("rightLowerArm", { flexion: 30 }),
    ],
  },
  { ratio: 1, joints: [] },
];

/**
 * An overhand throw (right-handed): the throwing arm cocks up-and-back with
 * the elbow loaded while the trunk coils away and the lead (left) arm points
 * out for aim; then the arm whips forward and down as the trunk uncoils and
 * the lead arm pulls in. A stylised sagittal throw, all inside the humanoid
 * ROM. Both arms are posed so the off arm never hangs in the T-pose rest.
 */
const THROW: readonly IGestureStop[] = [
  { ratio: 0, joints: [] },
  {
    ratio: 0.3,
    joints: [
      gestureJoint("rightUpperArm", { abduction: 92, flexion: -46 }),
      gestureJoint("rightLowerArm", { flexion: 108 }),
      gestureJoint("leftUpperArm", { abduction: 18, flexion: 62 }),
      gestureJoint("leftLowerArm", { flexion: 16 }),
      gestureJoint("spine", { flexion: -8, twist: -22 }),
    ],
  },
  {
    ratio: 0.52,
    joints: [
      gestureJoint("rightUpperArm", { abduction: 104, flexion: 60 }),
      gestureJoint("rightLowerArm", { flexion: 16 }),
      gestureJoint("leftUpperArm", { abduction: 24, flexion: -22 }),
      gestureJoint("leftLowerArm", { flexion: 24 }),
      gestureJoint("spine", { flexion: 16, twist: 16 }),
    ],
  },
  {
    ratio: 0.74,
    joints: [
      gestureJoint("rightUpperArm", { abduction: 62, flexion: 30 }),
      gestureJoint("rightLowerArm", { flexion: 36 }),
      gestureJoint("leftUpperArm", { abduction: 20, flexion: -10 }),
      gestureJoint("spine", { flexion: 12, twist: 4 }),
    ],
  },
  { ratio: 1, joints: [] },
];

/**
 * A generic gesture's stops over the beat, or none for a kind the engine does
 * not author.
 */
function gestureShape(kind: string): readonly IGestureStop[] | null {
  switch (kind) {
    case "bow":
      return BOW;
    case "nod":
      return NOD;
    case "shake":
      return SHAKE;
    case "crouch":
      return CROUCH;
    case "kick":
      return KICK;
    case "stagger":
      return STAGGER;
    case "wave":
      return WAVE;
    case "celebrate":
      return CELEBRATE;
    case "draw":
      return DRAW;
    case "throw":
      return THROW;
    default:
      return null;
  }
}

/**
 * Both arms thrown up in a V, scaled by `s` (a pump raises them higher). The
 * clinical abduction raises either arm alike, so both sides carry the same
 * positive angle (no per-side mirror).
 */
function celebratePose(s: number): IAutoMovieJointPose[] {
  return [
    gestureJoint("leftUpperArm", { abduction: 150 * s, flexion: 10 }),
    gestureJoint("rightUpperArm", { abduction: 150 * s, flexion: 10 }),
  ];
}

/**
 * The held draw stance: bow arm forward, string hand back at the cheek.
 */
function drawPose(): IAutoMovieJointPose[] {
  return [
    gestureJoint("leftUpperArm", { flexion: 88, abduction: 8 }),
    gestureJoint("leftLowerArm", { flexion: 8 }),
    gestureJoint("rightUpperArm", { abduction: 84, flexion: 24 }),
    gestureJoint("rightLowerArm", { flexion: 118 }),
    gestureJoint("head", { twist: 12 }),
  ];
}

/**
 * A raised right arm with the forearm at `fore`; the idle left arm hangs down.
 */
function wavePose(fore: number): IAutoMovieJointPose[] {
  return [
    gestureJoint("rightUpperArm", { abduction: 132, flexion: 6 }),
    gestureJoint("rightLowerArm", { flexion: fore }),
    gestureJoint("leftUpperArm", { abduction: 14 }),
  ];
}

function crouchPose(depth: number): IAutoMovieJointPose[] {
  return [
    gestureJoint("leftUpperLeg", { flexion: 55 * depth }),
    gestureJoint("rightUpperLeg", { flexion: 55 * depth }),
    gestureJoint("leftLowerLeg", { flexion: 65 * depth }),
    gestureJoint("rightLowerLeg", { flexion: 65 * depth }),
    gestureJoint("spine", { flexion: 15 * depth }),
  ];
}

/**
 * A **jump** as `[fraction, rootY, legFlex]` stops: the body coils (knees bend,
 * hips dip), pushes off, arcs up with the legs tucked, and absorbs the landing.
 * A whole-body verb, so unlike the postural gestures it carries **root**
 * translation (the ballistic rise on Y). Every leg angle stays inside the same
 * ROM the crouch uses, so no arm/abduction is involved and it needs no
 * left/right mirror.
 */
const JUMP_STOPS: readonly IJumpStop[] = [
  { ratio: 0, rootY: 0, legFlex: 0 }, // rest
  { ratio: 0.2, rootY: -0.05, legFlex: 40 }, // coil: dip and bend
  { ratio: 0.36, rootY: 0.03, legFlex: 6 }, // push off: extend
  { ratio: 0.58, rootY: 0.34, legFlex: 24 }, // apex: peak, legs tucked
  { ratio: 0.8, rootY: 0, legFlex: 46 }, // land: absorb
  { ratio: 1, rootY: 0, legFlex: 0 }, // recover
];

/**
 * Bake a supported generic gesture or jump over the requested duration using
 * engine-authored clinical stops; targeted strike and unknown kinds return
 * null. Angles fit the default humanoid ROM, while custom rig admission
 * belongs to validateMotion. The caller supplies finite positive duration.
 */
export function gestureMotion(
  id: string,
  skeleton: string,
  kind: string,
  duration: number,
): IAutoMovieMotion | null {
  const key: (time: number, pose: IAutoMoviePose) => IAutoMovieKeyframe =
    prepareKey("easeInOut");
  if (kind === "jump") {
    const keyframes: IAutoMovieKeyframe[] = JUMP_STOPS.map(
      ({ ratio, rootY, legFlex }: IJumpStop): IAutoMovieKeyframe =>
        key(ratio * duration, jumpPose(skeleton, rootY, legFlex)),
    );
    return { id, skeleton, duration, loop: "none", keyframes };
  }
  const shape: readonly IGestureStop[] | null = gestureShape(kind);
  if (shape === null) return null;
  const keyframes: IAutoMovieKeyframe[] = shape.map(
    ({ ratio, joints }: IGestureStop): IAutoMovieKeyframe =>
      key(ratio * duration, {
        skeleton,
        root: null,
        joints: joints.map(
          (joint: IAutoMovieJointPose): IAutoMovieJointPose => ({ ...joint }),
        ),
      }),
  );
  return { id, skeleton, duration, loop: "none", keyframes };
}

interface IJumpStop {
  /** Its share of the jump's duration. */
  ratio: number;

  /** The root's rise, metres. */
  rootY: number;

  /** The legs' bend, degrees. */
  legFlex: number;
}

/**
 * The pose at a jump stop: symmetric leg bend + a root risen to `rootY`.
 */
function jumpPose(
  skeleton: string,
  rootY: number,
  legFlex: number,
): IAutoMoviePose {
  const knee: number = Math.min(legFlex * 1.4, 62);
  return {
    skeleton,
    root: AutoMovieCoreTransform.of(
      { x: 0, y: rootY, z: 0 },
      { x: 0, y: 0, z: 0, w: 1 },
    ),
    joints: [
      gestureJoint("leftUpperLeg", { flexion: legFlex }),
      gestureJoint("rightUpperLeg", { flexion: legFlex }),
      gestureJoint("leftLowerLeg", { flexion: knee }),
      gestureJoint("rightLowerLeg", { flexion: knee }),
      gestureJoint("spine", { flexion: legFlex * 0.12 }),
    ],
  };
}
