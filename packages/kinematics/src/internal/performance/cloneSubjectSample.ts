import type {
  IAutoMovieExpression,
  IAutoMovieHelperPose,
  IAutoMovieHumanBonePlacement,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

/** Deep-clone a sampled performer record with caller-owned writable buffers. */
export function cloneSubjectSample(
  subject: Reader.ISubject,
  overrides?: {
    readonly frames?: readonly Reader.IFrame[];
    readonly bones?: Reader.ISubject["bones"];
    readonly polygon?: Reader.ISubject["polygon"];
    /** What the face shows, already owned by this sample. */
    readonly face?: Omit<IAutoMovieMotionSample, "pose">;
  },
): Reader.ISubject {
  const frames = overrides?.frames ?? subject.frames;
  const bones = overrides && "bones" in overrides
    ? overrides.bones
    : subject.bones;
  const polygon = overrides && "polygon" in overrides
    ? overrides.polygon
    : subject.polygon;
  return {
    ...subject,
    root: cloneRigid(subject.root),
    frames: frames.length ? cloneFrames(frames) : [],
    motion: !subject.motion
      ? null
      : overrides?.face
        ? { pose: clonePose(subject.motion.pose), ...overrides.face }
        : cloneMotion(subject.motion),
    bones: bones ? cloneBones(bones) : null,
    polygon: polygon ? clonePolygon(polygon) : null,
    velocity: subject.velocity ? cloneVector(subject.velocity) : null,
    angularVelocity: subject.angularVelocity
      ? cloneVector(subject.angularVelocity)
      : null,
    travel: subject.travel.length ? cloneTravel(subject.travel) : [],
    limbs: subject.limbs.length ? cloneLimbs(subject.limbs) : [],
  };
}

function cloneVector(v: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: v.x, y: v.y, z: v.z };
}

function cloneRigid(t: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
  const { position, rotation } = t;
  return {
    position: { x: position.x, y: position.y, z: position.z },
    rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
  };
}

function cloneTransform(t: IAutoMovieTransform): IAutoMovieTransform {
  const { translation, rotation, scale } = t;
  return {
    translation: { x: translation.x, y: translation.y, z: translation.z },
    rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
    scale: { x: scale.x, y: scale.y, z: scale.z },
  };
}

function cloneHelper(h: IAutoMovieHelperPose): IAutoMovieHelperPose {
  const copy: IAutoMovieHelperPose = {
    bone: h.bone,
    flexion: h.flexion,
    abduction: h.abduction,
    twist: h.twist,
  };
  if (h.translation !== undefined)
    copy.translation = h.translation ? cloneVector(h.translation) : null;
  if (h.scale !== undefined) copy.scale = h.scale ? cloneVector(h.scale) : null;
  return copy;
}

function clonePose(pose: IAutoMoviePose): IAutoMoviePose {
  const joints = new Array<IAutoMoviePose["joints"][number]>(
    pose.joints.length,
  );
  for (let i = 0; i < pose.joints.length; ++i) {
    const j = pose.joints[i]!;
    joints[i] =
      { bone: j.bone, flexion: j.flexion, abduction: j.abduction, twist: j.twist };
  }
  const copy: IAutoMoviePose = {
    skeleton: pose.skeleton,
    root: pose.root ? cloneTransform(pose.root) : null,
    joints,
  };
  if (pose.helpers !== undefined) {
    const helpers = new Array<IAutoMovieHelperPose>(pose.helpers.length);
    for (let i = 0; i < pose.helpers.length; ++i)
      helpers[i] = cloneHelper(pose.helpers[i]!);
    copy.helpers = helpers;
  }
  if (pose.compression !== undefined) copy.compression = pose.compression;
  return copy;
}

function cloneExpression(expr: IAutoMovieExpression): IAutoMovieExpression {
  let blendshapes: IAutoMovieExpression["blendshapes"] = null;
  if (expr.blendshapes !== null) {
    blendshapes = new Array(expr.blendshapes.length);
    for (let i = 0; i < expr.blendshapes.length; ++i) {
      const b = expr.blendshapes[i]!;
      blendshapes[i] = { channel: b.channel, weight: b.weight };
    }
  }
  return {
    preset: expr.preset,
    intensity: expr.intensity,
    blendshapes,
    ...(expr.leaving && { leaving: { preset: expr.leaving.preset, intensity: expr.leaving.intensity } }),
  };
}

function cloneMotion(motion: IAutoMovieMotionSample): IAutoMovieMotionSample {
  return {
    pose: clonePose(motion.pose),
    expression: motion.expression ? cloneExpression(motion.expression) : null,
    ...(motion.visemes && { visemes: { ...motion.visemes } }),
    ...(motion.voiceEffort !== undefined && { voiceEffort: motion.voiceEffort }),
  };
}

function cloneBones(bones: IAutoMovieResolvedBones): IAutoMovieResolvedBones {
  const len = bones.length;
  const out = new Array<IAutoMovieResolvedBone | undefined>(len);
  for (let i = 0; i < len; ++i) {
    const b = bones[i];
    if (b === undefined) continue;
    const { localRotation: lr, worldPosition: wp, worldRotation: wr } = b;
    out[i] = {
      bone: b.bone,
      localRotation: { x: lr.x, y: lr.y, z: lr.z, w: lr.w },
      worldPosition: { x: wp.x, y: wp.y, z: wp.z },
      worldRotation: { x: wr.x, y: wr.y, z: wr.z, w: wr.w },
    };
  }
  return out;
}

function cloneFrames(frames: readonly Reader.IFrame[]): Reader.IFrame[] {
  const len = frames.length;
  const out = new Array<Reader.IFrame>(len);
  for (let i = 0; i < len; ++i) {
    const f = frames[i]!;
    out[i] =
      { ...f, path: [f.path[0], ...f.path.slice(1)], world: cloneTransform(f.world) };
  }
  return out;
}

function clonePolygon(
  polygon: readonly IAutoMovieHumanBonePlacement[],
): IAutoMovieHumanBonePlacement[] {
  const len = polygon.length;
  const out = new Array<IAutoMovieHumanBonePlacement>(len);
  for (let i = 0; i < len; ++i) {
    const p = polygon[i]!;
    const { position, rotation } = p;
    out[i] = {
      bone: p.bone,
      position: { x: position.x, y: position.y, z: position.z },
      rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
    };
  }
  return out;
}

function cloneTravel(travel: readonly Reader.ITravel[]): Reader.ITravel[] {
  const len = travel.length;
  const out = new Array<Reader.ITravel>(len);
  for (let i = 0; i < len; ++i) {
    const t = travel[i]!;
    out[i] =
      { joint: t.joint, channel: t.channel, unit: t.unit, value: t.value, rate: t.rate, driven: t.driven };
  }
  return out;
}

function cloneLimbs(limbs: readonly Reader.ILimb[]): Reader.ILimb[] {
  const len = limbs.length;
  const out = new Array<Reader.ILimb>(len);
  for (let i = 0; i < len; ++i) {
    const l = limbs[i]!;
    const contacts = new Array<Reader.IGoalContact>(l.contacts.length);
    for (let j = 0; j < l.contacts.length; ++j) {
      const c = l.contacts[j]!;
      contacts[j] = {
        requested: cloneVector(c.requested),
        actual: cloneVector(c.actual),
        errorMetres: c.errorMetres,
        boundMetres: c.boundMetres,
      };
    }
    const limits = new Array<Reader.ILimit>(l.limits.length);
    for (let j = 0; j < l.limits.length; ++j) {
      const lim = l.limits[j]!;
      limits[j] = {
        joint: lim.joint,
        axis: lim.axis,
        requestedDegrees: lim.requestedDegrees,
        appliedDegrees: lim.appliedDegrees,
        actualDegrees: lim.actualDegrees,
        excessDegrees: lim.excessDegrees,
      };
    }
    out[i] = {
      limb: l.limb,
      action: l.action,
      reach: l.reach,
      branch: l.branch,
      swivel: l.swivel,
      twist: l.twist,
      requested: cloneRigid(l.requested),
      actual: cloneRigid(l.actual),
      positionErrorMetres: l.positionErrorMetres,
      orientationErrorDegrees: l.orientationErrorDegrees,
      contacts,
      limits,
    };
  }
  return out;
}
