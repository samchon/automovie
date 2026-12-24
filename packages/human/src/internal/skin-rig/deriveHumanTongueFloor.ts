import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHelperFloor,
  IAutoMovieHumanSkinWeightBinding,
  IAutoMovieHumanTongueRest,
  IAutoMovieHumanToothPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TONGUE_ROUND } from "../head/mouth-construction/HUMAN_TONGUE_ROUND";
import type { IHumanTongueSection } from "../head/mouth-construction/IHumanTongueSection";
import { readHumanTongueSection } from "../head/mouth-construction/readHumanTongueSection";
import { humanSkeletonMathRotate } from "../kinematics/skeleton-math/humanSkeletonMathRotate";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import { deriveHumanMouthRelief } from "./deriveHumanMouthRelief";
import { swapSkinJointSide } from "./swapSkinJointSide";
import { truncateAndNormalizeWeights } from "./truncateAndNormalizeWeights";

/**
 * Declare the floor of the mouth, on which the tongue rests, and the palate.
 *
 * The pose units were measured in another mouth, and their sum can carry this
 * tongue through its floor. The skeleton's floor stops the finished sum, so no
 * unit is shortened for it. The base of the tongue goes with the jaw and carries
 * the floor and the tongue alike.
 *
 * Given the mouth, the lower teeth and lip stand on the floor, so a tongue put
 * out slides over them. The skull carries the palate, the upper teeth and the
 * upper lip over the tongue, which halts there (`deriveHumanMouthRelief`).
 *
 * The points lie on the corners of the drawn sections, the ends of the tongue
 * included. The floor holds at the points.
 *
 * @param input The tongue, the mouth round it where known, its sections, the chain's joints with their heights
 *   over the underside in metres, the weights of a rest point and the jaw bone's
 *   rest world place, metres, and turn.
 */
export function deriveHumanTongueFloor(input: {
  readonly tongue: Pick<IAutoMovieHumanTongueRest, "back" | "tip" | "tipTop" | "floor">;
  readonly mouth?: Parameters<typeof deriveHumanMouthRelief>[0]["mouth"];
  readonly sections: readonly IHumanTongueSection[];
  readonly chain: IAutoMovieHelperFloor["chain"];
  readonly weigh: IHumanTongueRig["weigh"];
  readonly jaw: { readonly position: readonly number[]; readonly rotation: AutoMovieQuaternionTuple };
}): IAutoMovieHelperFloor {
  const { tongue, mouth, sections, chain, weigh, jaw } = input;
  const [x, y, z, w]: AutoMovieQuaternionTuple = jaw.rotation;
  const turn = (v: AutoMovieVector3Tuple): IAutoMovieVector3 => {
    const local: AutoMovieVector3Tuple = humanSkeletonMathRotate(
      [-x, -y, -z, w],
      v,
    );
    return { x: local[0], y: local[1], z: local[2] };
  };
  const place = (p: AutoMovieVector3Tuple): IAutoMovieVector3 =>
    turn([
      p[0] - jaw.position[0]!,
      p[1] - jaw.position[1]!,
      p[2] - jaw.position[2]!,
    ]);

  const points: IAutoMovieHelperFloor.IPoint[] = [];
  const resting: AutoMovieVector3Tuple[] = [];
  for (let i = 0; i <= SPANS; ++i) {
    const { share, centre, up, down, half }: IHumanTongueSection = readHumanTongueSection(
      sections,
      i / SPANS,
    );
    // An end of the tongue is one point.
    for (const [across, rise] of half === 0 ? [CENTRE] : HUMAN_TONGUE_ROUND) {
      const point: AutoMovieVector3Tuple = [
        (tongue.back + share * (tongue.tip - tongue.back)) / 1000,
        (centre + rise * (rise > 0 ? up : down)) / 1000,
        (across * half) / 1000,
      ];
      resting.push(point);
      const { joints, weights }: IAutoMovieHumanSkinWeightBinding =
        truncateAndNormalizeWeights(
          weigh(point),
          "tongueBase",
          swapSkinJointSide,
        );
      const held: number[] = weights.flatMap((weight, k) => (weight === 0
        ? []
        : [k]));
      points.push({
        position: place(point),
        joints: held.map((k) => joints[k]!),
        weights: held.map((k) => weights[k]!),
      });
    }
  }
  const surface = (
    wall: IAutoMovieHumanToothPlacement["jaw"], up: 1 | -1, plane: number,
  ): Pick<IAutoMovieHelperFloor, "normal" | "offset" | "relief"> => ({
    normal: turn([0, up, 0]),
    offset: up * (plane / 1000 - jaw.position[1]!),
    ...(mouth === undefined
      ? {}
      : { relief: deriveHumanMouthRelief({ mouth, jaw: wall, plane, resting, place, turn }) }),
  });
  return {
    ...surface("lower", 1, tongue.floor),
    ...(mouth === undefined
      ? {}
      : { ceiling: surface("upper", -1, Math.max(...mouth.cavity.map((
        { y, up },
      ) => y + up))) }),
    chain,
    end: { position: place([tongue.tip / 1000, tongue.tipTop / 1000, 0]), clearance: 0 },
    points,
  };
}

const CENTRE: readonly [across: number, up: number] = [0, 0];

/** Spans between the sections from the root to the tip, about 2 mm each. */
const SPANS: number = 32;
