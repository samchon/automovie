import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieResolvedBones as Bones,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { IBodyGeometry } from "../performance/IBodyGeometry";

/** Reuse each collision sweep and differentiate only material pairs that enter the active set. */
export function prepareBearingClearance(
  first: IBodyGeometry,
  second: IBodyGeometry,
) {
  const bodies = [first, second];
  const slots = bodies.map((body) => body.segments.filter((s) => s.shapes.length)
    .map(({ bone }) => ({ bone, index: Index[bone as Bone] })));
  const frames = [new Map<string, Frame>(), new Map<string, Frame>()];
  const tests = [
    preparePairs(first, null),
    preparePairs(second, null),
    preparePairs(first, second),
  ];
  const limit = Film.FILM_SELF - Film.FILM_REFINEMENT;
  return function prepare() {
    const seen = tests.map(() => new Set<number>());
    const active: ((pair: readonly IBody[]) => number)[] = [];
    function inspect(pair: readonly IBody[]) {
      for (const [i, body] of pair.entries()) {
        const place = Rigid.prepareCompose(body.root);
        for (const { bone, index } of slots[i]!) {
          const joint = body.bones[index];
          if (!joint) return undefined;
          frames[i]!.set(bone, place(Rigid.bone(joint)));
        }
      }
      const prior = active.length;
      let depth = 0;
      let where = "";
      for (const [id, test] of tests.entries()) {
        const a = id === 1 ? 1 : 0, b = id === 0 ? 0 : 1;
        const result = test(
          frames[a]!,
          frames[b]!,
          (key, left, right, amount, distance) => {
            if (amount <= limit || seen[id]!.has(key)) return;
            seen[id]!.add(key);
            const i = Index[left as Bone], j = Index[right as Bone];
            active.push((current) => {
              const x = current[a]!, y = current[b]!;
              const p = Rigid.bone(x.bones[i]!), q = Rigid.bone(y.bones[j]!);
              const gap = a === b
                ? distance(p, q)
                : distance(
                    Rigid.prepareCompose(x.root)(p),
                    Rigid.prepareCompose(y.root)(q),
                  );
              return Math.max(0, -gap - (limit - Film.FILM_REFINEMENT));
            });
          },
        );
        if (!result) return undefined;
        if (result.depth > depth) {
          depth = result.depth;
          where = result.where;
        }
      }
      return { depth, where, added: active.length > prior };
    }
    return { inspect, active };
  };
}

interface IBody {
  bones: Bones;
  root: Frame;
}
