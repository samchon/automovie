import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

export function worldJoints(subject: Reader.ISubject): Map<string, Frame> {
  const frames = new Map<string, Frame>();
  const world = Rigid.prepareCompose(subject.root);
  for (const bone of subject.bones ?? []) if (bone)
    frames.set(bone.bone, world({ position: bone.worldPosition, rotation: bone.worldRotation }));
  for (const frame of subject.frames)
    if (frame.type === "joint" && frame.path.length === 1 && frame.performer === subject.id)
      frames.set(frame.path[0], { position: frame.world.translation, rotation: frame.world.rotation });
  return frames;
}
