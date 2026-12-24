import type {
  IAutoMovieHumanArmPose,
  IAutoMovieHumanEyePose,
  IAutoMovieHumanHandPose,
  IAutoMovieHumanHeadPose,
  IAutoMovieHumanLegPose,
  IAutoMovieHumanNeckPose,
  IAutoMovieHumanPose,
  IAutoMovieHumanSpinePose,
  IAutoMovieHumanThumbPose,
  IAutoMovieJointPose,
} from "@automovie/interface";

/**
 * Project animated joint coordinates in clinical degrees onto an entry clinical
 * pose using the canonical Human pose channel mapping.
 */
export function projectClinicalPose(
  base: IAutoMovieHumanPose,
  joints: readonly IAutoMovieJointPose[],
): IAutoMovieHumanPose {
  if (!joints.length) return base;
  const pose: Mutable<IAutoMovieHumanPose> = { ...base };
  let arms: { left: Mutable<IAutoMovieHumanArmPose>; right: Mutable<IAutoMovieHumanArmPose> } | undefined;
  let legs: { left: Mutable<IAutoMovieHumanLegPose>; right: Mutable<IAutoMovieHumanLegPose> } | undefined;
  let spine: Mutable<IAutoMovieHumanSpinePose> | undefined;
  let neck: Mutable<IAutoMovieHumanNeckPose> | undefined;
  let head: Mutable<IAutoMovieHumanHeadPose> | undefined;

  function armOf(side: Side): Mutable<IAutoMovieHumanArmPose> {
    if (!arms) {
      arms = {
        left: { ...base.arms?.left },
        right: { ...base.arms?.right },
      };
      pose.arms = arms;
    }
    return arms[side];
  }
  function handOf(side: Side): Mutable<IAutoMovieHumanHandPose> {
    const arm = armOf(side);
    if (!arm.hand || arm.hand === base.arms?.[side]?.hand)
      arm.hand = { ...base.arms?.[side]?.hand };
    return arm.hand as Mutable<IAutoMovieHumanHandPose>;
  }
  function fingerOf(side: Side, digit: Finger): Mutable<FingerPose> {
    const hand = handOf(side);
    if (!hand[digit] || hand[digit] === base.arms?.[side]?.hand?.[digit])
      hand[digit] = { ...base.arms?.[side]?.hand?.[digit] };
    return hand[digit] as Mutable<FingerPose>;
  }
  function thumbOf(side: Side): Mutable<IAutoMovieHumanThumbPose> {
    const hand = handOf(side);
    if (!hand.thumb || hand.thumb === base.arms?.[side]?.hand?.thumb)
      hand.thumb = { ...base.arms?.[side]?.hand?.thumb };
    return hand.thumb as Mutable<IAutoMovieHumanThumbPose>;
  }
  function legOf(side: Side): Mutable<IAutoMovieHumanLegPose> {
    if (!legs) {
      legs = {
        left: { ...base.legs?.left },
        right: { ...base.legs?.right },
      };
      pose.legs = legs;
    }
    return legs[side];
  }
  function spineOf(): Mutable<IAutoMovieHumanSpinePose> {
    if (!spine) {
      spine = { ...base.spine };
      pose.spine = spine;
    }
    return spine;
  }
  function neckOf(): Mutable<IAutoMovieHumanNeckPose> {
    if (!neck) {
      neck = { ...base.neck };
      pose.neck = neck;
    }
    return neck;
  }
  function eyeOf(side: Side): Mutable<IAutoMovieHumanEyePose> {
    if (!head) {
      head = { ...base.head };
      pose.head = head;
    }
    if (!head.eyes || head.eyes === base.head?.eyes) {
      head.eyes = {
        left: { ...base.head?.eyes?.left },
        right: { ...base.head?.eyes?.right },
      };
    }
    return head.eyes[side] as Mutable<IAutoMovieHumanEyePose>;
  }

  for (let i = 0; i < joints.length; ++i) {
    const { bone, flexion, abduction, twist } = joints[i]!;
    if (flexion === null && abduction === null && twist === null) continue;
    if (bone === "hips") {
      const pelvis = { ...pose.pelvis };
      if (flexion !== null) pelvis.tilt = flexion;
      if (abduction !== null) pelvis.obliquity = abduction;
      if (twist !== null) pelvis.rotation = twist;
      pose.pelvis = pelvis;
      continue;
    }
    if (bone === "spine") {
      const s = spineOf();
      const lumbar = { ...s.lumbar };
      if (flexion !== null) lumbar.flexion = flexion;
      if (abduction !== null) lumbar.lateralFlexion = -abduction;
      if (twist !== null) lumbar.rotation = twist;
      s.lumbar = lumbar;
      continue;
    }
    if (bone === "chest") {
      const s = spineOf();
      const thoracic = { ...s.thoracic };
      if (flexion !== null) thoracic.flexion = flexion;
      if (abduction !== null) thoracic.lateralFlexion = -abduction;
      if (twist !== null) thoracic.rotation = twist;
      s.thoracic = thoracic;
      continue;
    }
    if (bone === "neck") {
      const n = neckOf();
      const cervical = { ...n.cervical };
      if (flexion !== null) cervical.flexion = flexion;
      if (abduction !== null) cervical.lateralFlexion = -abduction;
      if (twist !== null) cervical.rotation = twist;
      n.cervical = cervical;
      continue;
    }
    if (bone === "head") {
      const n = neckOf();
      const ao = { ...n.atlantoOccipital };
      if (flexion !== null) ao.flexion = flexion;
      if (abduction !== null) ao.lateralFlexion = -abduction;
      n.atlantoOccipital = ao;
      continue;
    }
    const isLeft = bone.startsWith("left");
    const isRight = !isLeft && bone.startsWith("right");
    if (!isLeft && !isRight) continue;
    const side: Side = isLeft ? "left" : "right";
    const suffix = bone.slice(isLeft ? 4 : 5);
    if (suffix === "Eye") {
      const eye = eyeOf(side);
      if (flexion !== null) eye.vertical = flexion;
      if (twist !== null) eye.horizontal = isRight ? -twist : twist;
      continue;
    }
    if (suffix === "Shoulder") {
      const arm = armOf(side);
      const girdle = { ...arm.shoulderGirdle };
      if (flexion !== null) girdle.protraction = flexion;
      if (abduction !== null) girdle.elevation = abduction;
      arm.shoulderGirdle = girdle;
      continue;
    }
    if (suffix === "UpperArm") {
      const arm = armOf(side);
      const shoulder = { ...arm.shoulder };
      if (flexion !== null) shoulder.flexion = flexion;
      if (abduction !== null) shoulder.abduction = abduction;
      if (twist !== null) shoulder.rotation = twist;
      arm.shoulder = shoulder;
      continue;
    }
    if (suffix === "LowerArm") {
      const arm = armOf(side);
      if (flexion !== null) arm.elbow = { ...arm.elbow, flexion };
      if (twist !== null) arm.forearm = { ...arm.forearm, pronation: twist };
      continue;
    }
    if (suffix === "Hand") {
      const arm = armOf(side);
      const wrist = { ...arm.wrist };
      if (flexion !== null) wrist.flexion = flexion;
      if (abduction !== null) wrist.radialDeviation = abduction;
      arm.wrist = wrist;
      continue;
    }
    if (suffix === "ThumbMetacarpal") {
      const thumb = thumbOf(side);
      if (flexion !== null) thumb.cmcFlexion = flexion;
      if (abduction !== null) thumb.cmcAbduction = abduction;
      if (twist !== null) thumb.cmcOpposition = twist;
      continue;
    }
    if (suffix === "ThumbProximal") {
      if (flexion !== null) thumbOf(side).mcpFlexion = flexion;
      continue;
    }
    if (suffix === "ThumbDistal") {
      if (flexion !== null) thumbOf(side).ipFlexion = flexion;
      continue;
    }
    if (suffix === "UpperLeg") {
      const leg = legOf(side);
      const hip = { ...leg.hip };
      if (flexion !== null) hip.flexion = flexion;
      if (abduction !== null) hip.abduction = abduction;
      if (twist !== null) hip.rotation = twist;
      leg.hip = hip;
      continue;
    }
    if (suffix === "LowerLeg") {
      const leg = legOf(side);
      const knee = { ...leg.knee };
      if (flexion !== null) knee.flexion = flexion;
      if (twist !== null) knee.rotation = twist;
      leg.knee = knee;
      continue;
    }
    if (suffix === "Foot") {
      if (flexion !== null) {
        const leg = legOf(side);
        leg.ankle = { ...leg.ankle, dorsiflexion: flexion };
      }
      continue;
    }
    const digit: Finger | undefined = suffix.startsWith("Index")
      ? "index"
      : suffix.startsWith("Middle")
        ? "middle"
        : suffix.startsWith("Ring")
          ? "ring"
          : suffix.startsWith("Little")
            ? "little"
            : undefined;
    if (!digit) continue;
    const part = suffix.slice(digit.length);
    if (part === "Proximal") {
      const f = fingerOf(side, digit);
      if (flexion !== null) f.mcpFlexion = flexion;
      if (abduction !== null) f.mcpAbduction = abduction;
    } else if (part === "Intermediate") {
      if (flexion !== null) fingerOf(side, digit).pipFlexion = flexion;
    } else if (part === "Distal") {
      if (flexion !== null) fingerOf(side, digit).dipFlexion = flexion;
    }
  }
  return pose;
}
type Mutable<T> = { -readonly [K in keyof T]: T[K] };
type Side = "left" | "right";
type Finger = "index" | "middle" | "ring" | "little";

type FingerPose = NonNullable<IAutoMovieHumanHandPose[Finger]>;
