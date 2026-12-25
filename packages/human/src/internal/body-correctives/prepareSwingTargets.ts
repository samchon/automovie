import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
  IAutoMovieRigCoordinate,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";
import { leastHumanShift } from "../skin-rig/leastHumanShift";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";

/**
 * Shape the skin over the swings of the balls of a rig.
 *
 * A ball swings so far that the blend of its bones carries the skin beside it out along an arc,
 * such as the flank under a raised arm. `AutoMovieGeometrySkinning.prepareSkinHold` says how far
 * it has to come back. That is asked here once for each quarter of the space of a ball, at `STEPS`
 * angles from rest to the end, and stored as shapes whose weights rise and fall with the angle.
 * A pose therefore calculates nothing: it reads the angle.
 *
 * The crease beside a ball is evened out at the same angles as wide as its fold lies deep. The
 * folds of a drawn pose take fewer passes than that, and each shape adds what they leave.
 *
 * Joints that turn by axes have no shapes here. Their skin leaves its bones by less, and the
 * shapes of two axes of one hip together creased the groin of the drawn figure more than the
 * blend alone does.
 *
 * @param mesh The skinned rest mesh with its normals.
 * @param rig The rig that the skin follows.
 * @param lines The straight pieces of bone that the joints carry.
 * @param accuracy The greatest error of a point that is allowed, metres.
 * @returns The shapes, none for a side to which no point leaves its bones by more than `SEEN`.
 */
export function prepareSwingTargets(
  mesh: IAutoMovieMesh,
  rig: IAutoMovieSkinRig,
  lines: readonly AutoMovieGeometrySkinning.ISkinBone[],
  accuracy: number,
): IAutoMovieMeshMorphTarget[] {
  const { skin, positions, normals, indices } = mesh;
  const balls: readonly string[] = (rig.rig.joints ?? []).flatMap(({ id, motion }) =>
    motion.type === "ball" ? [id] : []);
  if (balls.length === 0 || !skin?.correctives || !normals || !indices) return [];
  const { poser, rest, place }: IHumanSkinPoser = prepareHumanSkinPoser(rig);
  const hold: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinHold> =
    AutoMovieGeometrySkinning.prepareSkinHold(mesh, lines, rest);
  const plain: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets> =
    AutoMovieGeometrySkinning.prepareSkinOffsets(mesh, rest);
  const correctives: IAutoMovieMeshSkinCorrectives = {
    ...skin.correctives,
    folds: skin.correctives.folds.map((fold) => ({
      ...fold,
      passes: Math.round(fold.passes * WIDER),
    })),
  };
  const smooth: IAutoMovieMeshSkin = { ...skin, correctives };
  const shape: ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape> =
    AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape({ positions, normals, indices });
  const least: number = leastHumanShift(accuracy);

  return balls.flatMap((of) => (["x", "y"] as const).flatMap((axis) => {
    const coordinate: IAutoMovieRigCoordinate = { of, axis };
    const valueOf = poser.valueOf(coordinate)!;
    const start: number = valueOf(poser.rest);
    return ([-1, 1] as const).flatMap((sign): IAutoMovieMeshMorphTarget[] => {
      // The last angle that the ball takes as asked. Beyond it the ball goes elsewhere, and half a
      // turn to one side is the same place as half a turn to the other.
      let end: number = start;
      while (Math.abs(end - start) < 180) {
        const value: number = end + sign;
        const taken: number = valueOf(poser.pose({ root: null, values: [{ coordinate, value }] }));
        if (Math.abs(taken - value) > 1e-9) break;
        end = value;
      }
      if (end === start) return [];
      const samples: readonly ISample[] = Array.from({ length: STEPS }, (_, i): ISample => {
        const { posed, bones } = place([{ coordinate, value: start + ((end - start) * (i + 1)) / STEPS }]);
        return { value: valueOf(posed), ...bend(bones) };
      });
      if (samples.every(({ most }) => most < SEEN)) return [];
      return samples.map(({ value, shift }, i): IAutoMovieMeshMorphTarget => {
        const moved: number[] = [];
        for (let v: number = 0; v < shift.length / 3; ++v)
          if (Math.hypot(shift[3 * v]!, shift[3 * v + 1]!, shift[3 * v + 2]!) >= least) moved.push(v);
        const points = [
          { source: samples[i - 1]?.value ?? start, output: 0 },
          { source: value, output: 1 },
          ...samples.slice(i + 1, i + 2).map((next) => ({ source: next.value, output: 0 })),
        ];
        return {
          name: `${of}_swing_${axis}${sign < 0 ? "Low" : "High"}${i + 1}`,
          ...shape(shift, moved),
          weight: {
            factors: [{ coordinate, curve: { points: sign < 0 ? points.reverse() : points } }],
          },
        };
      });
    });
  }));

  /** What one pose needs beside the blend and the folds that every pose has. */
  function bend(bones: readonly IAutoMovieResolvedBone[]): Omit<ISample, "value"> {
    const shift: Float64Array = new Float64Array(positions.length);
    hold(bones, shift);
    let most: number = 0;
    for (let i: number = 0; i < shift.length; i += 3)
      most = Math.max(most, Math.hypot(shift[i]!, shift[i + 1]!, shift[i + 2]!));
    if (most < SEEN) return { most, shift };
    const held: number[] = Array.from(shift, (way, i): number => positions[i]! + way);
    const wide: Float64Array = AutoMovieGeometrySkinning.prepareSkinOffsets(
      { ...mesh, positions: held, skin: smooth },
      rest,
    )(bones);
    const usual: Float64Array = plain(bones);
    for (let i: number = 0; i < shift.length; ++i) shift[i] = shift[i]! + wide[i]! - usual[i]!;
    return { most, shift };
  }
}

/** Shapes from rest to one end of a swing. Own: with three, the swing between two is straight enough. */
const STEPS: number = 3;

/** Way that the skin has to come back before a side of a ball gets shapes, metres. Own. */
const SEEN: number = 0.01;

/**
 * Passes over those of a drawn fold. Derived: a pass with the share 1/2 spreads by the variance
 * 1/4 of an edge, so 0.58 passes for each squared edge in the reach spread by the plateau of a
 * fold, 0.38 of its reach. A drawn fold has 0.25 (`deriveSkinFolds`).
 */
const WIDER: number = 2.3;

/** One angle of a swing. */
interface ISample {
  /** The angle that the ball took, degrees. */
  readonly value: number;

  /** Greatest way back to the bones, metres. */
  readonly most: number;

  /** What each vertex moves before the blend, metres. */
  readonly shift: Float64Array;
}
