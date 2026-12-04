import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanGymnasticsWheel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/** Prepare the body's supported wheel and the continuous root over its bearing spokes. */
export function prepareGymnasticsRollingWheel(
  props: IAutoMovieMotionHumanGymnasticsWheel.IRollProps,
): IAutoMovieMotionHumanGymnasticsWheel.IWheel {
  const count: number = Math.max(1, Math.ceil(props.until / props.step));
  const rows: IAutoMovieMotionHumanGymnasticsWheel.IRow[] = [];
  const requested: AutoMovieHumanoidBone[] = [];
  for (const spoke of props.spokes)
    for (const bone of spoke.bones)
      if (!requested.includes(bone)) requested.push(bone);
  const readBones: IHumanPoseBones = preparePoseBones(props.body, requested);
  const resolve = prepareResolveHumanPosture(props.body);
  const spokes = props.spokes.map((spoke) => ({
    indices: spoke.bones.map((bone) => AutoMovieEngineBoneIndex[bone]),
    height: spoke.height,
  }));
  let place: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (let i: number = 0; i <= count; i++) {
    const angle: number = (props.until * i) / count;
    const shaped: IAutoMovieMotionHumanPosture = props.shaped(angle);
    const bones: IAutoMovieResolvedBones = readBones(
      resolve({ ...shaped, limbs: {} }).pose,
    );
    const middles: IAutoMovieVector3[] = spokes.map(
      (spoke): IAutoMovieVector3 => {
        let x: number = 0;
        let y: number = 0;
        let z: number = 0;
        for (const index of spoke.indices) {
          const p: IAutoMovieVector3 = bones[index]!.worldPosition;
          x += p.x;
          y += p.y;
          z += p.z;
        }
        const n: number = spoke.indices.length;
        return { x: x / n, y: y / n, z: z / n };
      },
    );
    function reach(index: number): number {
      return middles[index]!.y - spokes[index]!.height;
    }
    let bears: number = 0;
    for (let s: number = 1; s < spokes.length; s++)
      if (reach(s) < reach(bears) - LEVEL) bears = s;
    const at: IAutoMovieVector3 = middles[bears]!;
    const before: IAutoMovieMotionHumanGymnasticsWheel.IRow | undefined =
      rows.at(-1);
    if (before === undefined)
      place = { x: props.start.x + at.x, y: 0, z: props.start.z + at.z };
    else if (before.bears !== bears) {
      // Both spokes are down: the new one takes its place from where the
      // old one holds the root.
      const old: IAutoMovieVector3 = middles[before.bears]!;
      place = {
        x: place.x - old.x + at.x,
        y: 0,
        z: place.z - old.z + at.z,
      };
    }
    rows.push({
      angle,
      root: {
        x: place.x - at.x,
        y: spokes[bears]!.height - at.y,
        z: place.z - at.z,
      },
      bears,
    });
  }
  const roots = rows
    .slice(0, -1)
    .map((row, index) =>
      AutoMovieEngineVector3.prepareLerp(row.root, rows[index + 1]!.root),
    );
  return {
    rows,
    root: (angle: number): IAutoMovieVector3 => {
      const u: number =
        (Math.min(props.until, Math.max(0, angle)) / props.until) * count;
      const index: number = Math.min(count - 1, Math.floor(u));
      return roots[index]!(u - index);
    },
  };
}

/**
   * How much lower a later spoke must reach to take the weight from an earlier
   * one, metres: two spokes level within it keep the earlier.
   */
const LEVEL: number = 1e-3;
