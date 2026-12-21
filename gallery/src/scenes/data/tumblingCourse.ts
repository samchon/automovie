import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGymnastics,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** A travelling cartwheel with distinct material palm and sole stations. */
export function cartwheel(
  lead: AutoMovieHumanSide,
  x: number,
  z: number,
  heading: number,
): IAutoMovieMotionHumanGymnastics.ICartwheel {
  const side: number = lead === "left" ? 1 : -1;
  const straight: IAutoMovieMotionHumanExerciseKey.IKey = posture(0, 0, side * 360);
  const place = floorMark(x, z, heading);
  return {
    kind: "cartwheel",
    lead,
    hands: {
      left: place(side * (lead === "left" ? 0.68 : 1.02), 0, heading),
      right: place(side * (lead === "right" ? 0.68 : 1.02), 0, heading),
    },
    feet: {
      left: place(side * 1.61 + 0.13, 0, heading),
      right: place(side * 1.61 - 0.13, 0, heading),
    },
    kick: { seconds: 0.3, posture: posture(35, -side * 35, 0, 80) },
    handsDown: { seconds: 0.32, posture: folded(lead, side * 90) },
    // Both arms follow the line between the hand stations.
    inverted: { seconds: 0.3, posture: posture(180, 0, side * 180, 180) },
    // Continue from the inverted pitch and heading without rewinding either axis.
    firstHandUp: { seconds: 0.18, posture: posture(180, -side * 58, side * 180, 142) },
    firstFootDown: {
      seconds: 0.24,
      posture: folded(lead === "left" ? "right" : "left", side * 270),
    },
    feetDown: { seconds: 0.18, posture: straight },
    relax: { seconds: 0.36, posture: straight },
  };
}

/** A travelling round-off with distinct material palm and sole stations. */
export function roundOff(
  lead: AutoMovieHumanSide,
  x: number,
  z: number,
  heading: number,
): IAutoMovieMotionHumanGymnastics.IRoundOff {
  const straight: IAutoMovieMotionHumanExerciseKey.IKey = posture(0, 0, 180);
  const place = floorMark(x, z, heading);
  return {
    kind: "roundOff",
    lead,
    hands: {
      left: place(0.18, 0.95, heading),
      right: place(-0.18, 0.95, heading),
    },
    feet: {
      left: place(-0.13, 2.2, heading + 180),
      right: place(0.13, 2.2, heading + 180),
    },
    kick: { seconds: 0.3, posture: posture(35, 0, 0, 80) },
    handsDown: { seconds: 0.32, posture: folded(lead, 0) },
    // The round-off turns on release, once the hands no longer fix that line.
    inverted: { seconds: 0.3, posture: posture(180, 0, 0, 180) },
    // Both hands still bear on the floor at release (`yaw = 0`); the 180-degree
    // round-off turn happens in flight between `release` and `feetDown`.
    release: { seconds: 0.16, posture: posture(225, 0, 0, 155) },
    feetDown: { seconds: 0.52, posture: straight },
    relax: { seconds: 0.36, posture: straight },
  };
}

/** A travelling front handspring with distinct material palm and sole stations. */
export function frontHandspring(
  lead: AutoMovieHumanSide,
  x: number,
  z: number,
  heading: number,
): IAutoMovieMotionHumanGymnastics.IHandspring {
  const straight: IAutoMovieMotionHumanExerciseKey.IKey = posture(0, 0, 0);
  const place = floorMark(x, z, heading);
  return {
    kind: "frontHandspring",
    lead,
    hands: {
      left: place(0.18, 0.95, heading),
      right: place(-0.18, 0.95, heading),
    },
    feet: {
      left: place(0.13, 2.2, heading),
      right: place(-0.13, 2.2, heading),
    },
    kick: { seconds: 0.3, posture: posture(35, 0, 0, 80) },
    handsDown: { seconds: 0.32, posture: folded(lead, 0) },
    inverted: { seconds: 0.3, posture: posture(180, 0, 0, 180) },
    release: { seconds: 0.16, posture: posture(225, 0, 0, 155) },
    feetDown: { seconds: 0.52, posture: straight },
    relax: { seconds: 0.36, posture: straight },
  };
}

// As in prepareHandstand, fold the hip and shoulder by the trunk's pitch so
// the supporting leg and reaching arm still point down.
function folded(foot: AutoMovieHumanSide, yaw: number): IAutoMovieMotionHumanExerciseKey.IKey {
  const pitch: number = 120; // handstand.fold in AutoMovieMotionHumanDefaults
  const key: IAutoMovieMotionHumanExerciseKey.IKey = posture(pitch, 0, yaw, pitch);
  return {
    ...key,
    joints: {
      ...key.joints,
      [foot === "left" ? "leftUpperLeg" : "rightUpperLeg"]: [pitch, 0, 0],
    },
  };
}

function floorMark(x: number, z: number, heading: number) {
  const angle: number = heading * Math.PI / 180;
  const sin: number = Math.sin(angle);
  const cos: number = Math.cos(angle);
  return (left: number, forward: number, yaw: number): IAutoMovieMotionFrameTarget => ({
    type: "world",
    transform: {
      position: {
        x: x + cos * left + sin * forward,
        y: 0,
        z: z - sin * left + cos * forward,
      },
      rotation: headingRotation(yaw),
    },
  });
}

/** A two-flight vault with actual contacts on the box and the mat. */
export function handspringVault(
  box: string,
  mat: string,
): IAutoMovieMotionHumanGymnastics.IHandspringVault {
  return {
    kind: "handspringVault",
    hands: { left: surface(box, 0.17), right: surface(box, -0.17) },
    feet: { left: surface(mat, 0.13), right: surface(mat, -0.13) },
    kick: { seconds: 0.32, posture: posture(28, 0, 0, 130) },
    handsDown: { seconds: 0.36, posture: posture(140, 0, 0, 160) },
    // The root is still rising at hand contact. Reach inversion while
    // that touchdown velocity fits the remaining vertical travel.
    inverted: { seconds: 0.15, posture: posture(180, 0, 0, 180) },
    release: { seconds: 0.16, posture: posture(220, 0, 0, 155) },
    feetDown: { seconds: 0.52, posture: posture(20, 0, 0) },
    relax: { seconds: 0.45, posture: posture(0, 0, 0) },
  };
}

function surface(entity: string, x: number): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: { type: "site", entity, site: "surface" },
    transform: { position: { x, y: 0, z: 0 }, rotation: headingRotation(0) },
  };
}

function headingRotation(yaw: number): IAutoMovieQuaternion {
  const half: number = yaw * Math.PI / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}

function posture(
  pitch: number,
  roll: number,
  yaw: number,
  arm: number = 0,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return {
    pitch, roll, yaw, lift: 0,
    joints: arm === 0 ? {} : { leftUpperArm: [arm, 0, 0], rightUpperArm: [arm, 0, 0] },
  };
}
