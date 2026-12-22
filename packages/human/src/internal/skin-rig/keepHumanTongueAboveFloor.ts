import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieHumanSkinWeightBinding,
  IAutoMovieHumanTongueMotion,
  IAutoMovieHumanTonguePose,
  IAutoMovieHumanTongueRest,
} from "@automovie/interface";

import type { IHumanTongueSection } from "../head/mouth-construction/IHumanTongueSection";
import { readHumanTongueSection } from "../head/mouth-construction/readHumanTongueSection";
import { humanTonguePosePrepare } from "../head/tongue-pose/humanTonguePosePrepare";
import { humanSkeletonMathMultiply } from "../kinematics/skeleton-math/humanSkeletonMathMultiply";
import { humanSkeletonMathRotate } from "../kinematics/skeleton-math/humanSkeletonMathRotate";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import { swapSkinJointSide } from "./swapSkinJointSide";
import { truncateAndNormalizeWeights } from "./truncateAndNormalizeWeights";

/**
 * Shorten each lowering motion of the tongue to the one that lays its underside
 * on the floor of the mouth.
 *
 * A measured unit lowers the tongue of its own mouth. In another mouth the same
 * turn can pass the floor. The midline of the underside is skinned as the
 * tongue is, and each field takes the largest share of its motion that keeps
 * every sample on or above the floor. The jaw carries the floor and the tongue
 * alike, so the closed jaw decides for every opening.
 *
 * Each field is limited alone. Two lowering fields at once can still pass the
 * floor.
 *
 * @param input The tongue, its sections, its rig before the limit and the jaw
 *   bone's rest world place, metres, and turn.
 * @returns The motions, with those of the limited fields scaled.
 */
export function keepHumanTongueAboveFloor(input: {
  readonly tongue: IAutoMovieHumanTongueRest;
  readonly sections: readonly IHumanTongueSection[];
  readonly rig: Pick<IHumanTongueRig, "helpers" | "motions" | "weigh">;
  readonly jaw: { readonly position: readonly number[]; readonly rotation: AutoMovieQuaternionTuple };
}): IAutoMovieHumanTongueMotion[] {
  const { tongue, sections, rig, jaw } = input;
  const locals: ReturnType<typeof AutoMovieGeometrySkinning.prepareHelperLocals> =
    AutoMovieGeometrySkinning.prepareHelperLocals(rig.helpers);
  const pose: ReturnType<typeof humanTonguePosePrepare> = humanTonguePosePrepare({
    skeleton: { id: "tongue", bones: [], helpers: rig.helpers },
    tongueMotions: rig.motions,
  });

  /** World frame of every joint under a pose. */
  function place(helpers: IAutoMovieHelperPose[]): Map<AutoMovieSkinJoint, IFrame> {
    const frames: Map<AutoMovieSkinJoint, IFrame> = new Map([
      ["jaw", { position: [jaw.position[0]!, jaw.position[1]!, jaw.position[2]!], rotation: jaw.rotation }],
    ]);
    const local: ReturnType<typeof locals> = locals({ helpers });
    rig.helpers.forEach(({ bone, parent }: IAutoMovieHelperBone, i: number): void => {
      const { position, rotation }: IFrame = frames.get(parent)!;
      const { translation: t, rotation: r } = local[i]!;
      const offset: AutoMovieVector3Tuple = humanSkeletonMathRotate(rotation, [t.x, t.y, t.z]);
      frames.set(bone, {
        position: [position[0] + offset[0], position[1] + offset[1], position[2] + offset[2]],
        rotation: humanSkeletonMathMultiply(rotation, [r.x, r.y, r.z, r.w]),
      });
    });
    return frames;
  }

  const rest: Map<AutoMovieSkinJoint, IFrame> = place([]);
  // Each sample keeps its place in the frame of every joint that carries it.
  const samples: ISample[][] = Array.from({ length: SAMPLES + 1 }, (_, i): ISample[] => {
    const { share, centre, down }: IHumanTongueSection = readHumanTongueSection(sections, i / SAMPLES);
    const point: AutoMovieVector3Tuple = [
      (tongue.back + share * (tongue.tip - tongue.back)) / 1000, (centre - down) / 1000, 0,
    ];
    const { joints, weights }: IAutoMovieHumanSkinWeightBinding =
      truncateAndNormalizeWeights(rig.weigh(point), "jaw", swapSkinJointSide);
    return joints.map((joint, k): ISample => {
      const { position: p, rotation: [x, y, z, w] }: IFrame = rest.get(joint)!;
      const offset: AutoMovieVector3Tuple =
        humanSkeletonMathRotate([-x, -y, -z, w], [point[0] - p[0], point[1] - p[1], point[2] - p[2]]);
      return { joint, weight: weights[k]!, offset };
    });
  });
  const clear = (field: keyof IAutoMovieHumanTonguePose, share: number): boolean => {
    const frames: Map<AutoMovieSkinJoint, IFrame> = place(pose({ [field]: -share }));
    return samples.every((sample) => {
      let height: number = 0;
      for (const { joint, weight, offset } of sample) {
        const { position, rotation }: IFrame = frames.get(joint)!;
        height += weight * (position[1] + humanSkeletonMathRotate(rotation, offset)[1]);
      }
      return 1000 * height >= tongue.floor;
    });
  };

  const shares: Map<keyof IAutoMovieHumanTonguePose, number> = new Map();
  for (const field of LOWERING) {
    if (clear(field, 1)) continue;
    let [low, high]: [number, number] = [0, 1];
    for (let i = 0; i < HALVINGS; ++i) {
      const middle: number = (low + high) / 2;
      if (clear(field, middle)) low = middle;
      else high = middle;
    }
    shares.set(field, low);
  }
  return rig.motions.map((motion): IAutoMovieHumanTongueMotion => {
    const share: number | undefined = motion.direction === -1 ? shares.get(motion.field) : undefined;
    if (share === undefined) return motion;
    const { flexion, abduction, twist, translation } = motion;
    return {
      ...motion,
      flexion: share * flexion, abduction: share * abduction, twist: share * twist,
      translation: translation && {
        x: share * translation.x, y: share * translation.y, z: share * translation.z,
      },
    };
  });
}

interface IFrame {
  readonly position: AutoMovieVector3Tuple;
  readonly rotation: AutoMovieQuaternionTuple;
}

interface ISample {
  readonly joint: AutoMovieSkinJoint;
  readonly weight: number;
  readonly offset: AutoMovieVector3Tuple;
}

/** Fields whose motion at -1 lowers the tongue. */
const LOWERING: readonly (keyof IAutoMovieHumanTonguePose)[] = ["height", "tipElevation", "curl"];

/** Spans between the samples from the root to the tip, about 2 mm each. */
const SAMPLES: number = 32;

/** Halvings of a motion, which find its share within a millionth. */
const HALVINGS: number = 20;
