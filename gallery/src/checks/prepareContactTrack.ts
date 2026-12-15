import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { SceneTrack } from "../scenes/SceneTrack";
import type { ITake } from "../takes/structures/ITake";

/** Bind the same decoded pose reader as the scene player once per take. */
export function prepareContactTrack(baked: Pick<ITake, "track" | "figures" | "props">) {
  const track = SceneTrack.prepare(baked.track);
  function read(offset: number): SceneTrack.ITransform {
    const frame = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    track.read(offset, frame);
    return frame;
  }

  function prop(subject: string): () => SceneTrack.ITransform {
    const index = baked.props.indexOf(subject);
    assert(index >= 0, `missing displayed prop ${subject}`);
    const offset = track.offsets[baked.figures.length + index]!;
    return () => read(offset);
  }

  function bones(
    subject: string,
    rig: readonly Pick<IAutoMovieBone, "bone" | "parent">[],
    demand: ReadonlySet<AutoMovieHumanoidBone>,
  ): (time: number) => IAutoMovieResolvedBones {
    const group = baked.figures.findIndex((figure) => figure.subject === subject);
    assert(group >= 0, `missing displayed performer ${subject}`);
    const parents = new Map(rig.map(({ bone, parent }) => [bone, parent]));
    const needed = new Set(demand);
    for (const bone of demand) {
      const parent = parents.get(bone);
      assert(parent !== undefined, `missing ${subject} rig bone ${bone}`);
      if (parent !== null) needed.add(parent);
    }
    const slots = [...needed].map((bone) => {
      // Human's canonical Toes carrier starts at the first hallux joint.
      const name = bone.replace(/Toes$/, "HalluxProximal");
      const i = baked.track.orders[group]!.indexOf(name);
      assert(i >= 0, `missing displayed ${subject} ${name}`);
      const parent = parents.get(bone);
      return {
        bone,
        index: AutoMovieCoreBoneIndex[bone],
        parent: parent === undefined || parent === null ? null : AutoMovieCoreBoneIndex[parent],
        offset: track.offsets[group]! + i * SceneTrack.STRIDE,
      };
    });
    const demanded = slots.filter(({ bone }) => demand.has(bone));
    const extra = slots.filter(({ bone }) => !demand.has(bone));
    return (time) => {
      track.seek(time);
      const pose: IAutoMovieResolvedBone[] = [];
      for (const { bone, index, offset } of slots) {
        const { position: p, rotation: q } = read(offset);
        // Invert humanCanonicalBodyPrepareDisplay's X/Z reflection.
        const worldRotation = { x: -q.z, y: -q.y, z: -q.x, w: q.w };
        pose[index] = {
          bone, worldRotation, localRotation: worldRotation,
          worldPosition: { x: p.z, y: p.y, z: p.x },
        };
      }
      for (const { index, parent } of demanded)
        if (parent !== null)
          pose[index]!.localRotation = AutoMovieCoreQuaternion.multiply(
            AutoMovieCoreQuaternion.inverse(pose[parent]!.worldRotation),
            pose[index]!.worldRotation,
          );
      for (const { index } of extra) delete pose[index];
      return pose;
    };
  }
  // A bones read seeks the whole take. Read a simultaneous prop without
  // evaluating all figure hierarchies again, or seek for a prop-only cue.
  return { bones, prop, seek: track.seek };
}
