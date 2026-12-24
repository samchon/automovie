import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

export function worldJoints(subject: Reader.ISubject): Map<string, Frame> {
  const frames = new Map<string, Frame>();
  const bones = subject.bones;
  if (bones?.length) {
    const world = Rigid.prepareCompose(subject.root);
    const local: Frame = {
      position: subject.root.position,
      rotation: subject.root.rotation,
    };
    for (let i = 0; i < bones.length; ++i) {
      const bone = bones[i];
      if (!bone) continue;
      (local as { position: Frame["position"]; rotation: Frame["rotation"] }).position =
        bone.worldPosition;
      (local as { position: Frame["position"]; rotation: Frame["rotation"] }).rotation =
        bone.worldRotation;
      frames.set(bone.bone, world(local));
    }
  }
  const subjectFrames = subject.frames;
  for (let i = 0; i < subjectFrames.length; ++i) {
    const frame = subjectFrames[i]!;
    if (
      frame.type === "joint" &&
      frame.path.length === 1 &&
      frame.performer === subject.id
    )
      frames.set(frame.path[0], { position: frame.world.translation, rotation: frame.world.rotation });
  }
  return frames;
}
