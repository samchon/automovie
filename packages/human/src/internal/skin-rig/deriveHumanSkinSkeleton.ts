import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieBone,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieSkinRollHelper,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_EYE_TURN } from "../eye-rig/HUMAN_EYE_TURN";
import { humanSegmentFrameMirror } from "../kinematics/segment-frame/humanSegmentFrameMirror";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanJawRig } from "./IHumanJawRig";
import { segmentFrameToQuaternion } from "./segmentFrameToQuaternion";

const IDENTITY_AXES: readonly [
  AutoMovieVector3Tuple,
  AutoMovieVector3Tuple,
  AutoMovieVector3Tuple,
] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

const IDENTITY_QUAT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const UNIT_SCALE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

/**
 * Derive the complete 55-bone humanoid skeleton, 6 VRM 1.0 roll-constrained
 * twist helpers, clinical joint axes (ISB conventions with exact bilateral
 * pseudovector symmetry), automatic clinical rest-frame calibration and
 * world joint positions directly from a realized Human's segment frames
 * (millimetres, right-handed +X forward, +Y up, +Z anatomical right).
 *
 * Spine subdivisions follow MPFB2 `rig.default.json` vertebral proportions
 * (`spine04` 15%, `spine03` 41%, `spine01` 68% of pelvis-to-neck-base span)
 * anchored along the internal vertebral column rather than the anterior
 * sternal notch.
 *
 * @param frames The segment frames, millimetres.
 * @param jaw The jaw's joint and channels.
 * @param skeletonId The skeleton's id.
 * @param leftFrames Independent anatomical left frames in the same world basis.
 *   When absent, the right-side measurements also define the mirrored left.
 */
export function deriveHumanSkinSkeleton(
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  jaw: IHumanJawRig,
  skeletonId: string = "human-realistic",
  leftFrames?: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
): IHumanDerivedSkinRig {
  const pelvis: IAutoMovieHumanSegmentFrame = requireFrame(frames, "pelvis");
  const thorax: IAutoMovieHumanSegmentFrame = requireFrame(frames, "thorax");
  const head: IAutoMovieHumanSegmentFrame = requireFrame(frames, "head");
  const right = prepareSkinSide(frames, 1, leftFrames !== undefined);
  const left = leftFrames === undefined
    ? right
    : prepareSkinSide(leftFrames, -1, true);
  const eyeX = (right.eye.origin[0] + left.eye.origin[0]) / 2;
  const eyeY = (right.eye.origin[1] + left.eye.origin[1]) / 2;

  // The body law supplies its vertebral pivots and neck base. Split its
  // chest-to-neck span at the relative station of MPFB2's upper chest.
  // Without those pivots use the original MPFB2 rig.default.json fractions
  // (spine04, spine03, spine01) along the estimated internal spinal column.
  const measured = leftFrames !== undefined &&
    frames.has("spine") &&
    frames.has("chest");
  const shoulderX = measured
    ? 0
    : (right.humerus.origin[0] + left.humerus.origin[0]) / 2;
  const neckFrame = measured
    ? thorax
    : axial([head.origin[0] * 0.5 + shoulderX * 0.5, thorax.origin[1], 0]);
  const base: AutoMovieVector3Tuple = measured
    ? pelvis.origin
    : [pelvis.origin[0] * 0.55 + shoulderX * 0.45, pelvis.origin[1], 0];
  const spineFrame = measured
    ? requireFrame(frames, "spine")
    : axial(lerp3(base, neckFrame.origin, 0.15));
  const chestFrame = measured
    ? requireFrame(frames, "chest")
    : axial(lerp3(base, neckFrame.origin, 0.41));
  const upperChestFrame = axial(
    measured
      ? lerp3(chestFrame.origin, neckFrame.origin, (0.68 - 0.41) / (1 - 0.41))
      : lerp3(base, neckFrame.origin, 0.68),
  );
  // Place the articulated head pivot at the occipital-condyle / C1-C2 centre
  // of rotation rather than the superficial bitragion midpoint (`head.origin`).
  // Source: Chancey et al. (2007), "A biomechanical model of the cervical
  // spine", J. Biomech. 40(9):1953-1959, Table 1 (50th-percentile male
  // Frankfort-plane OC-C2 mean: 17.0 mm posterior, 33.1 mm inferior to the
  // external auditory meatus), scaled homogeneously by sagittal tragion-to-eye
  // span against Farkas (1994) adult mean (77.7 mm) so all statures and
  // proportions preserve exact geometric similarity.
  const headSpan: number = Math.hypot(
    eyeX - head.origin[0],
    eyeY - head.origin[1],
  );
  const headScale: number =
    headSpan > 1e-6 ? headSpan / FARKAS_TRAGION_EYE_SPAN_M : 1;
  const headFrame: IAutoMovieHumanSegmentFrame = {
    origin: [
      head.origin[0] - CHANCEY_OC_C2_POSTERIOR_M * headScale,
      head.origin[1] - CHANCEY_OC_C2_INFERIOR_M * headScale,
      head.origin[2],
    ],
    axes: [[...IDENTITY_AXES[0]], [...IDENTITY_AXES[1]], [...IDENTITY_AXES[2]]],
  };
  // Rest remains in the figure frame. Joint axes carry the recipient tilt.
  const jawFrame: IAutoMovieHumanSegmentFrame = {
    origin: [...jaw.pivot],
    axes: [[...IDENTITY_AXES[0]], [...IDENTITY_AXES[1]], [...IDENTITY_AXES[2]]],
  };
  let abduction: number = 0;
  let twist: number = 0;
  for (const channel of jaw.channels) {
    abduction = Math.max(abduction, Math.abs(channel.abduction));
    twist = Math.max(twist, Math.abs(channel.twist));
  }
  const axialAxes: IAutoMovieJointAxes = {
    flexion: { x: 0, y: 0, z: -1 },
    abduction: { x: 1, y: 0, z: 0 },
    twist: { x: 0, y: 1, z: 0 },
  };
  const jawAxes: IAutoMovieJointAxes = jaw.registration
    ? {
        flexion: direction(jaw.registration.axes[2], -1),
        abduction: direction(jaw.registration.axes[1], -1),
        twist: direction(jaw.registration.axes[0], 1),
      }
    : {
        flexion: { x: 0, y: 0, z: -1 },
        abduction: { x: 0, y: -1, z: 0 },
        twist: { x: 1, y: 0, z: 0 },
      };
  function direction(
    v: AutoMovieVector3Tuple,
    sign: number,
  ): IAutoMovieVector3 {
    return { x: sign * v[0], y: sign * v[1], z: sign * v[2] };
  }
  // The eye turns down by flexion and toward the model's left by twist, as
  // the engine's gaze channels turn it; its roll about the line of sight is
  // closed, as Listing's law holds it (Source: von Helmholtz, Handbuch der
  // physiologischen Optik, 1867, section 27).
  const eyeAxes: IAutoMovieJointAxes = {
    flexion: { x: 0, y: 0, z: -1 },
    abduction: { x: 1, y: 0, z: 0 },
    twist: { x: 0, y: 1, z: 0 },
  };
  // latSign: +1 on right (+Z), -1 on left (-Z).
  function clavicleAxes(latSign: 1 | -1): IAutoMovieJointAxes {
    return {
      flexion: { x: 0, y: latSign, z: 0 },
      abduction: { x: -latSign, y: 0, z: 0 },
      twist: { x: 0, y: 0, z: latSign },
    };
  }
  function limbDistalAxes(latSign: 1 | -1): IAutoMovieJointAxes {
    return {
      flexion: { x: 0, y: 0, z: 1 },
      abduction: { x: -latSign, y: 0, z: 0 },
      twist: { x: 0, y: -latSign, z: 0 },
      twistPlacement: "distal",
    };
  }
  function elbowAxes(
    latSign: 1 | -1,
    forearmIsNeutralPronated: boolean,
  ): IAutoMovieJointAxes {
    if (forearmIsNeutralPronated) {
      return {
        flexion: { x: -latSign, y: 0, z: 0 },
        abduction: { x: 0, y: 0, z: 1 },
        twist: { x: 0, y: latSign, z: 0 },
        twistPlacement: "distal",
      };
    }
    return {
      flexion: { x: 0, y: 0, z: 1 },
      abduction: { x: -latSign, y: 0, z: 0 },
      twist: { x: 0, y: latSign, z: 0 },
      twistPlacement: "distal",
    };
  }
  function thumbAxes(
    latSign: 1 | -1,
    thumbIsMedialZ: boolean,
  ): IAutoMovieJointAxes {
    if (thumbIsMedialZ) {
      return {
        flexion: { x: -latSign, y: 0, z: 0 },
        abduction: { x: 0, y: 0, z: 1 },
        twist: { x: 0, y: -latSign, z: 0 },
      };
    }
    return {
      flexion: { x: 0, y: 0, z: 1 },
      abduction: { x: -latSign, y: 0, z: 0 },
      twist: { x: 0, y: -latSign, z: 0 },
    };
  }
  function kneeAxes(latSign: 1 | -1): IAutoMovieJointAxes {
    return {
      flexion: { x: 0, y: 0, z: -1 },
      abduction: { x: -latSign, y: 0, z: 0 },
      twist: { x: 0, y: -latSign, z: 0 },
    };
  }
  function footAxes(latSign: 1 | -1): IAutoMovieJointAxes {
    return {
      flexion: { x: 0, y: 0, z: 1 },
      abduction: { x: -latSign, y: 0, z: 0 },
      twist: { x: 0, y: -latSign, z: 0 },
    };
  }
  function digitAxes(latSign: 1 | -1): IAutoMovieJointAxes {
    return {
      flexion: { x: 0, y: 0, z: 1 },
      abduction: { x: -latSign, y: 0, z: 0 },
      twist: { x: 0, y: -latSign, z: 0 },
    };
  }

  const rightEye: IAutoMovieHumanSegmentFrame = {
    origin: [...right.eye.origin],
    axes: [[...IDENTITY_AXES[0]], [...IDENTITY_AXES[1]], [...IDENTITY_AXES[2]]],
  };
  const worldBones: IWorldBoneFrame[] = [
    {
      bone: "hips",
      parent: null,
      frame: pelvis,
      axes: axialAxes,
      constraint: {
        flexion: range(-180, 180),
        abduction: range(-180, 180),
        twist: range(-180, 180),
      },
    },
    {
      bone: "spine",
      parent: "hips",
      frame: spineFrame,
      axes: axialAxes,
      constraint: {
        flexion: range(-30, 50),
        abduction: range(-30, 30),
        twist: range(-30, 30),
      },
    },
    {
      bone: "chest",
      parent: "spine",
      frame: chestFrame,
      axes: axialAxes,
      constraint: {
        flexion: range(-25, 45),
        abduction: range(-25, 25),
        twist: range(-35, 35),
      },
    },
    {
      bone: "upperChest",
      parent: "chest",
      frame: upperChestFrame,
      axes: axialAxes,
      constraint: {
        flexion: range(-20, 30),
        abduction: range(-20, 20),
        twist: range(-25, 25),
      },
    },
    {
      bone: "neck",
      parent: "upperChest",
      frame: neckFrame,
      axes: axialAxes,
      constraint: {
        flexion: range(-45, 50),
        abduction: range(-40, 40),
        twist: range(-60, 60),
      },
    },
    {
      bone: "head",
      parent: "neck",
      frame: headFrame,
      axes: axialAxes,
      constraint: {
        flexion: range(-35, 40),
        abduction: range(-30, 30),
        twist: range(-50, 50),
      },
    },
    {
      bone: "jaw",
      parent: "head",
      frame: jawFrame,
      axes: jawAxes,
      // The jaw closes no further than rest, where the lips touch and the
      // teeth stand in occlusion: past it the lower crowns and lip would pass
      // through the upper ones. It opens to the maximal opening and turns
      // aside as far as its channels turn it.
      constraint: {
        flexion: range(0, jaw.flexionLimit),
        abduction: range(-abduction, abduction),
        twist: range(-twist, twist),
      },
    },
    {
      bone: "leftEye",
      parent: "head",
      frame: leftFrames === undefined
        ? humanSegmentFrameMirror(rightEye)
        : { ...rightEye, origin: [...left.eye.origin] },
      axes: eyeAxes,
      // Positive twist turns the left eye out.
      constraint: {
        flexion: range(-HUMAN_EYE_TURN.up, HUMAN_EYE_TURN.down),
        abduction: null,
        twist: range(-HUMAN_EYE_TURN.inner, HUMAN_EYE_TURN.outer),
      },
    },
    {
      bone: "rightEye",
      parent: "head",
      frame: rightEye,
      axes: eyeAxes,
      // Positive twist turns the right eye in.
      constraint: {
        flexion: range(-HUMAN_EYE_TURN.up, HUMAN_EYE_TURN.down),
        abduction: null,
        twist: range(-HUMAN_EYE_TURN.outer, HUMAN_EYE_TURN.inner),
      },
    },
  ];

  const fingerDefs: readonly {
    prefix: "Thumb" | "Index" | "Middle" | "Ring" | "Little";
    sourcePrefix: "thumb" | "index" | "middle" | "ring" | "pinky";
    segments: readonly [
      { boneSuffix: string; frameSuffix: string; maxFlex: number },
      { boneSuffix: string; frameSuffix: string; maxFlex: number },
      { boneSuffix: string; frameSuffix: string; maxFlex: number },
    ];
  }[] = [
    {
      prefix: "Thumb",
      sourcePrefix: "thumb",
      segments: [
        { boneSuffix: "Metacarpal", frameSuffix: "metacarpal", maxFlex: 60 },
        { boneSuffix: "Proximal", frameSuffix: "proximal", maxFlex: 70 },
        { boneSuffix: "Distal", frameSuffix: "distal", maxFlex: 85 },
      ],
    },
    {
      prefix: "Index",
      sourcePrefix: "index",
      segments: [
        { boneSuffix: "Proximal", frameSuffix: "proximal", maxFlex: 95 },
        { boneSuffix: "Intermediate", frameSuffix: "middle", maxFlex: 110 },
        { boneSuffix: "Distal", frameSuffix: "distal", maxFlex: 80 },
      ],
    },
    {
      prefix: "Middle",
      sourcePrefix: "middle",
      segments: [
        { boneSuffix: "Proximal", frameSuffix: "proximal", maxFlex: 95 },
        { boneSuffix: "Intermediate", frameSuffix: "middle", maxFlex: 110 },
        { boneSuffix: "Distal", frameSuffix: "distal", maxFlex: 80 },
      ],
    },
    {
      prefix: "Ring",
      sourcePrefix: "ring",
      segments: [
        { boneSuffix: "Proximal", frameSuffix: "proximal", maxFlex: 95 },
        { boneSuffix: "Intermediate", frameSuffix: "middle", maxFlex: 110 },
        { boneSuffix: "Distal", frameSuffix: "distal", maxFlex: 80 },
      ],
    },
    {
      prefix: "Little",
      sourcePrefix: "pinky",
      segments: [
        { boneSuffix: "Proximal", frameSuffix: "proximal", maxFlex: 95 },
        { boneSuffix: "Intermediate", frameSuffix: "middle", maxFlex: 110 },
        { boneSuffix: "Distal", frameSuffix: "distal", maxFlex: 80 },
      ],
    },
  ];

  const restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>> =
    {};

  for (const side of ["left", "right"] as const) {
    const latSign: 1 | -1 = side === "right" ? 1 : -1;
    const limb = side === "right" ? right : left;
    const {
      humerus, forearm, hand, femur, tibia, foot,
      toes, clavicle, armRestAbductionDeg, elbowRestFlexDeg,
    } = limb;
    const oriented = (
      source: IAutoMovieHumanSegmentFrame,
    ): IAutoMovieHumanSegmentFrame =>
      side === "left" && leftFrames === undefined
        ? humanSegmentFrameMirror(source)
        : source;

    const shoulderBone = `${side}Shoulder` as AutoMovieHumanoidBone;
    const upperArmBone = `${side}UpperArm` as AutoMovieHumanoidBone;
    const lowerArmBone = `${side}LowerArm` as AutoMovieHumanoidBone;
    const handBone = `${side}Hand` as AutoMovieHumanoidBone;

    if (armRestAbductionDeg > 5) {
      restFrames[upperArmBone] = {
        abduction: { sign: 1, neutral: armRestAbductionDeg },
      };
    }
    if (elbowRestFlexDeg > 5) {
      restFrames[lowerArmBone] = {
        flexion: { sign: 1, neutral: elbowRestFlexDeg },
      };
    }

    worldBones.push(
      {
        bone: shoulderBone,
        parent: "upperChest",
        frame: oriented(clavicle),
        axes: clavicleAxes(latSign),
        constraint: {
          flexion: range(-20, 25),
          abduction: range(-15, 35),
          twist: range(-20, 20),
        },
      },
      {
        bone: upperArmBone,
        parent: shoulderBone,
        frame: oriented(humerus),
        axes: limbDistalAxes(latSign),
        constraint: {
          flexion: range(-65, 180),
          abduction: range(-45, 180),
          twist: range(-95, 95),
        },
      },
      {
        bone: lowerArmBone,
        parent: upperArmBone,
        frame: oriented(forearm),
        axes: elbowAxes(latSign, limb.forearmIsNeutralPronated),
        constraint: {
          flexion: range(-10, 150),
          abduction: range(-10, 10),
          twist: range(-90, 90),
        },
      },
      {
        bone: handBone,
        parent: lowerArmBone,
        frame: oriented(hand),
        axes: digitAxes(latSign),
        constraint: {
          flexion: range(-75, 80),
          abduction: range(-35, 25),
          twist: range(-15, 15),
        },
      },
    );

    for (const finger of fingerDefs) {
      let parentBone: AutoMovieHumanoidBone = handBone;
      for (let s: number = 0; s < finger.segments.length; ++s) {
        const seg = finger.segments[s]!;
        const bone =
          `${side}${finger.prefix}${seg.boneSuffix}` as AutoMovieHumanoidBone;
        const digitFrame: IAutoMovieHumanSegmentFrame = limb.read(
          `${finger.sourcePrefix}.${seg.frameSuffix}`,
        );
        worldBones.push({
          bone,
          parent: parentBone,
          frame: oriented(digitFrame),
          axes:
            finger.prefix === "Thumb"
              ? thumbAxes(latSign, limb.thumbIsMedialZ)
              : digitAxes(latSign),
          constraint: {
            flexion: range(-25, seg.maxFlex),
            abduction: s === 0 ? range(-30, 30) : range(-8, 8),
            twist:
              finger.prefix === "Thumb" && s === 0
                ? range(-45, 45)
                : range(-10, 10),
          },
        });
        parentBone = bone;
      }
    }

    const upperLegBone = `${side}UpperLeg` as AutoMovieHumanoidBone;
    const lowerLegBone = `${side}LowerLeg` as AutoMovieHumanoidBone;
    const footBone = `${side}Foot` as AutoMovieHumanoidBone;
    const toesBone = `${side}Toes` as AutoMovieHumanoidBone;

    worldBones.push(
      {
        bone: upperLegBone,
        parent: "hips",
        frame: oriented(femur),
        // ISB hip JCS (https://www.isbweb.org/standards/hip.pdf, p. 3).
        // Flexion stays on the pelvis. The abduction axis moves with
        // flexion so a seated thigh can still swing toward the midline.
        axes: {
          ...limbDistalAxes(latSign),
          rotationOrder: "flexion-abduction-twist",
        },
        constraint: {
          flexion: range(-35, 135),
          abduction: range(-35, 70),
          twist: range(-55, 55),
        },
      },
      {
        bone: lowerLegBone,
        parent: upperLegBone,
        frame: oriented(tibia),
        axes: kneeAxes(latSign),
        constraint: {
          flexion: range(-5, 150),
          abduction: range(-8, 8),
          twist: range(-30, 30),
        },
      },
      {
        bone: footBone,
        parent: lowerLegBone,
        frame: oriented(foot),
        axes: footAxes(latSign),
        constraint: {
          flexion: range(-55, 35),
          abduction: range(-30, 30),
          twist: range(-25, 25),
        },
      },
      {
        bone: toesBone,
        parent: footBone,
        frame: oriented(toes),
        axes: footAxes(latSign),
        constraint: {
          flexion: range(-45, 70),
          abduction: range(-15, 15),
          twist: range(-10, 10),
        },
      },
    );
  }

  const byName: Map<AutoMovieHumanoidBone, IWorldBoneFrame> = new Map(
    worldBones.map((w): [AutoMovieHumanoidBone, IWorldBoneFrame] => [w.bone, w]),
  );
  const bones: IAutoMovieBone[] = worldBones.map(
    (entry: IWorldBoneFrame): IAutoMovieBone => {
      const parentEntry: IWorldBoneFrame | null =
        entry.parent === null ? null : (byName.get(entry.parent) ?? null);
      return {
        bone: entry.bone,
        parent: entry.parent,
        rest: relativeTransform(parentEntry?.frame ?? null, entry.frame),
        constraint: entry.constraint,
        axes: entry.axes,
      };
    },
  );

  const jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    {};
  for (const entry of worldBones) jointAxes[entry.bone] = entry.axes;

  // Six VRM 1.0 roll-constrained limb twist helpers (MPFB2 01/02 split convention).
  const identityTransform: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: IDENTITY_QUAT,
    scale: UNIT_SCALE,
  };
  const rollHelpers: IAutoMovieSkinRollHelper[] = [
    {
      name: "leftUpperArmTwist",
      parent: "leftUpperArm",
      source: "leftUpperArm",
      rest: identityTransform,
      rollAxis: "y",
      weight: -1,
    },
    {
      name: "rightUpperArmTwist",
      parent: "rightUpperArm",
      source: "rightUpperArm",
      rest: identityTransform,
      rollAxis: "y",
      weight: -1,
    },
    {
      name: "leftLowerArmTwist",
      parent: "leftLowerArm",
      source: "leftLowerArm",
      rest: identityTransform,
      rollAxis: "y",
      weight: -1,
    },
    {
      name: "rightLowerArmTwist",
      parent: "rightLowerArm",
      source: "rightLowerArm",
      rest: identityTransform,
      rollAxis: "y",
      weight: -1,
    },
    {
      name: "leftUpperLegTwist",
      parent: "leftUpperLeg",
      source: "leftUpperLeg",
      rest: identityTransform,
      rollAxis: "y",
      weight: -1,
    },
    {
      name: "rightUpperLegTwist",
      parent: "rightUpperLeg",
      source: "rightUpperLeg",
      rest: identityTransform,
      rollAxis: "y",
      weight: -1,
    },
  ];

  // Keep only the registered origins used by transfer and the weight kernel.
  const jointPositions: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> =
    new Map();
  for (const entry of worldBones)
    jointPositions.set(entry.bone, [...entry.frame.origin]);
  for (const helper of rollHelpers)
    jointPositions.set(helper.name, [...byName.get(helper.parent)!.frame.origin]);

  return {
    skeleton: { id: skeletonId, bones },
    rollHelpers,
    jointAxes,
    restFrames,
    jointPositions,
    ...(leftFrames === undefined ? {} : { bilateral: true }),
  };
}
/**
 * Chancey et al. (2007), J. Biomech. 40(9):1953-1959, Table 1: OC-C2 centre
 * of head rotation relative to the external auditory meatus (bitragion) in
 * the Frankfort plane, metres.
 */
const CHANCEY_OC_C2_POSTERIOR_M: number = 0.017;

const CHANCEY_OC_C2_INFERIOR_M: number = 0.0331;

/**
 * Farkas (1994), Anthropometry of the Head and Face: reference sagittal
 * tragion-to-orbit/eye span for scaling the OC-C2 offset proportionally to
 * head size, metres.
 */
const FARKAS_TRAGION_EYE_SPAN_M: number = 0.0777;

interface IWorldBoneFrame {
  bone: AutoMovieHumanoidBone;
  parent: AutoMovieHumanoidBone | null;
  frame: IAutoMovieHumanSegmentFrame; // origin in metres
  axes: IAutoMovieJointAxes;
  constraint: IAutoMovieJointConstraint;
}

function mmToMetresFrame(
  frame: IAutoMovieHumanSegmentFrame,
): IAutoMovieHumanSegmentFrame {
  return {
    origin: [
      frame.origin[0] / 1000,
      frame.origin[1] / 1000,
      frame.origin[2] / 1000,
    ],
    axes: [[...frame.axes[0]], [...frame.axes[1]], [...frame.axes[2]]],
  };
}

function lerp3(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  t: number,
): AutoMovieVector3Tuple {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function dot3(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function unitSub(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const dx: number = a[0] - b[0];
  const dy: number = a[1] - b[1];
  const dz: number = a[2] - b[2];
  const len: number = Math.hypot(dx, dy, dz);
  if (len <= 1e-9) return [0, -1, 0];
  return [dx / len, dy / len, dz / len];
}

function relativeTransform(
  parent: IAutoMovieHumanSegmentFrame | null,
  child: IAutoMovieHumanSegmentFrame,
): IAutoMovieTransform {
  if (parent === null) {
    return {
      translation: {
        x: child.origin[0],
        y: child.origin[1],
        z: child.origin[2],
      },
      rotation: segmentFrameToQuaternion(child.axes),
      scale: UNIT_SCALE,
    };
  }
  const d: AutoMovieVector3Tuple = [
    child.origin[0] - parent.origin[0],
    child.origin[1] - parent.origin[1],
    child.origin[2] - parent.origin[2],
  ];
  const [px, py, pz] = parent.axes;
  const [cx, cy, cz] = child.axes;
  const translation: IAutoMovieVector3 = {
    x: dot3(px, d),
    y: dot3(py, d),
    z: dot3(pz, d),
  };
  const relAxes: [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ] = [
    [dot3(px, cx), dot3(py, cx), dot3(pz, cx)],
    [dot3(px, cy), dot3(py, cy), dot3(pz, cy)],
    [dot3(px, cz), dot3(py, cz), dot3(pz, cz)],
  ];
  return {
    translation,
    rotation: segmentFrameToQuaternion(relAxes),
    scale: UNIT_SCALE,
  };
}

function requireFrame(
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  name: string,
): IAutoMovieHumanSegmentFrame {
  const f: IAutoMovieHumanSegmentFrame | undefined = frames.get(name);
  if (f === undefined)
    throw new Error(`deriveHumanSkinSkeleton: missing anatomical frame "${name}"`);
  return mmToMetresFrame(f);
}

function axial(origin: AutoMovieVector3Tuple): IAutoMovieHumanSegmentFrame {
  return {
    origin,
    axes: [[...IDENTITY_AXES[0]], [...IDENTITY_AXES[1]], [...IDENTITY_AXES[2]]],
  };
}

function range(min: number, max: number): { min: number; max: number } {
  return { min, max };
}

/** Express either measured side in the same right-handed +Z construction chart. */
function prepareSkinSide(
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  lateral: 1 | -1,
  bilateral: boolean,
) {
  const retained = new Map<string, IAutoMovieHumanSegmentFrame>();
  function read(name: string): IAutoMovieHumanSegmentFrame {
    const known = retained.get(name);
    if (known !== undefined) return known;
    const value = requireFrame(frames, name);
    retained.set(name, value);
    return value;
  }
  const eye: IAutoMovieHumanSegmentFrame = read("eye");
  const humerus: IAutoMovieHumanSegmentFrame = read("humerus");
  const forearm: IAutoMovieHumanSegmentFrame = read("forearm");
  const hand: IAutoMovieHumanSegmentFrame = read("hand");
  const femur: IAutoMovieHumanSegmentFrame = read("femur");
  const tibia: IAutoMovieHumanSegmentFrame = read("tibia");
  const foot: IAutoMovieHumanSegmentFrame = read("foot");

  const toeProxNames: readonly string[] = [
    "bigtoe.proximal",
    "indextoe.proximal",
    "middletoe.proximal",
    "ringtoe.proximal",
    "littletoe.proximal",
  ];
  const toeProxFrames: IAutoMovieHumanSegmentFrame[] = toeProxNames.map(
    (name: string): IAutoMovieHumanSegmentFrame => read(name),
  );
  const toesOrigin: AutoMovieVector3Tuple = [
    toeProxFrames.reduce((s, f) => s + f.origin[0], 0) / toeProxFrames.length,
    toeProxFrames.reduce((s, f) => s + f.origin[1], 0) / toeProxFrames.length,
    toeProxFrames.reduce((s, f) => s + f.origin[2], 0) / toeProxFrames.length,
  ];
  const toes: IAutoMovieHumanSegmentFrame = {
    origin: toesOrigin,
    axes: [[...foot.axes[0]], [...foot.axes[1]], [...foot.axes[2]]],
  };

  // Sternoclavicular pivot at the superolateral manubrium border, aligned in
  // the coronal humeral plane and ~8% of the glenohumeral half-span from the
  // sagittal midline (Wu et al. 2005 ISB shoulder JCS, J. Biomech. 38(5):981-992).
  // Placing the pivot near the midline preserves the full clavicular lever arm
  // during overhead elevation rather than hinging at mid-clavicle.
  const clavicle = bilateral && frames.has("clavicle")
    ? read("clavicle")
    : axial([
        humerus.origin[0],
        humerus.origin[1] + 0.015,
        humerus.origin[2] * 0.08,
      ]);

  // A reflection preserves local X but reverses the sign of the cross
  // product forming local Z. Compare X to the outward epicondylar axis.
  const forearmIsNeutralPronated: boolean =
    lateral * dot3(forearm.axes[0], humerus.axes[2]) < -0.5;
  const thumbFrame: IAutoMovieHumanSegmentFrame = read("thumb.metacarpal");
  const thumbIsMedialZ: boolean =
    thumbFrame.axes[2][2] < -0.5;

  // Compute natural rest-pose clinical offsets directly from the realized limb geometry
  // so clinical angles are shape- and rest-pose-invariant (0 deg = anatomical neutral).
  const humDir: AutoMovieVector3Tuple = unitSub(forearm.origin, humerus.origin);
  const armRestAbductionDeg: number =
    (Math.atan2(Math.max(0, lateral * humDir[2]), Math.max(1e-6, -humDir[1])) *
      180) /
    Math.PI;
  const foreDir: AutoMovieVector3Tuple = unitSub(hand.origin, forearm.origin);
  const elbowRestCos: number = Math.max(-1, Math.min(1, dot3(humDir, foreDir)));
  const elbowRestFlexDeg: number = (Math.acos(elbowRestCos) * 180) / Math.PI;
  return {
    read,
    eye,
    humerus,
    forearm,
    hand,
    femur,
    tibia,
    foot,
    toes,
    clavicle,
    forearmIsNeutralPronated,
    thumbIsMedialZ,
    armRestAbductionDeg,
    elbowRestFlexDeg,
  };
}
