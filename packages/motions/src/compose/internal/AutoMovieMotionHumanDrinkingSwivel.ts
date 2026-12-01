import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSwivelBound,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HUMAN_DRINKING_ARM_ABDUCTION, HUMAN_DRINKING_ARM_FLEXION } from "./AutoMovieMotionHumanDrinkingArm";
import { humanSwivelBoundAdmits, humanSwivelBoundBounded } from "./AutoMovieMotionHumanSwivelBound";

/*
 * The drinking range on one posture's arm, read once: the hint `bounded`
 * gives, and whether a wrist's place leaves any reaching elbow inside the
 * range at all (`humanSwivelBoundAdmits`), which a drink's
 * search reads before fitting a candidate.
 */
export interface IHumanDrinkingSwivelRanged {
  /*
   * From the wrist's place and a hint, world metres, the hint in the range
   * (`bounded`).
   */
  hint: (
    point: IAutoMovieVector3,
    hint: IAutoMovieVector3,
  ) => IAutoMovieVector3;

  /*
   * Whether the wrist's place, world metres, leaves a reaching elbow in the
   * range.
   */
  admits: (point: IAutoMovieVector3) => boolean;
}

/*
 * The drinking range's two readers on one posture's arm (`IRanged`), the
 * trunk solved and the four bounds built once for both.
 * Parameter body: The body.
 * Parameter posture: The posture the arm is solved on.
 * Parameter side: The arm.
 * Returns: The hint and the admission.
 */
export function humanDrinkingSwivelRanged(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
): IHumanDrinkingSwivelRanged {
  const requested: ReadonlySet<AutoMovieHumanoidBone> =
    new Set<AutoMovieHumanoidBone>([
      `${side}UpperArm`,
      `${side}LowerArm`,
      `${side}Hand`,
      `${side}UpperLeg`,
    ]);
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture(
      body,
      { ...posture, limbs: {} },
      undefined,
      undefined,
      resolution,
      requested,
    ).pose,
    resolution(),
    requested,
  );
  function at(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return bones.get(bone)!.worldPosition;
  }
  const shoulder: IAutoMovieVector3 = at(`${side}UpperArm`);
  const hip: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    at(`${side}UpperLeg`),
    shoulder,
  );
  const upper: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(at(`${side}LowerArm`), shoulder),
  );
  const lower: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(at(`${side}Hand`), at(`${side}LowerArm`)),
  );
  const heading: number = (posture.yaw * Math.PI) / 180;
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const planes: [IAutoMovieVector3, number][] = [
    [
      { x: Math.sin(heading), y: 0, z: Math.cos(heading) },
      HUMAN_DRINKING_ARM_FLEXION,
    ],
    [
      { x: Math.cos(heading), y: 0, z: -Math.sin(heading) },
      HUMAN_DRINKING_ARM_ABDUCTION,
    ],
  ];
  // Each bound's two inward normals, as world directions whose dot with
  // the shoulder-to-elbow vector is its projected normal's dot.
  const normals: IAutoMovieVector3[] = planes.flatMap(
    ([along, bound]: [IAutoMovieVector3, number]): IAutoMovieVector3[] => {
      const h: [number, number] = [
        AutoMovieEngineVector3.dot(hip, along),
        AutoMovieEngineVector3.dot(hip, up),
      ];
      if (Math.hypot(...h) <= 1e-9) return [];
      function turn(by: number): [number, number] {
        return [
          h[0] * Math.cos(by) - h[1] * Math.sin(by),
          h[0] * Math.sin(by) + h[1] * Math.cos(by),
        ];
      }
      const b: number = (bound * Math.PI) / 180;
      const p: [number, number] = turn(b);
      const q: [number, number] = turn(-b);
      const sides: [number, number][] = [
        [p[1], -p[0]],
        [-q[1], q[0]],
      ];
      return sides.map(
        ([x, y]: [number, number]): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(along, x),
            AutoMovieEngineVector3.scale(up, y),
          ),
      );
    },
  );
  const of: IAutoMovieMotionHumanSwivelBound.IArm = {
    shoulder,
    upper,
    lower,
  };
  const bounds: IAutoMovieMotionHumanSwivelBound.IHalfPlane[] = normals.map(
    (
      normal: IAutoMovieVector3,
    ): IAutoMovieMotionHumanSwivelBound.IHalfPlane => ({
      normal,
      point: shoulder,
      margin: 0,
    }),
  );
  return {
    hint: hints(of, bounds),
    admits: (point: IAutoMovieVector3): boolean =>
      humanSwivelBoundAdmits(of, point, bounds),
  };
}

/*
 * Keep the numerical bound reader outside the canonical/FK preparation scope.
 */
function hints(
  arm: IAutoMovieMotionHumanSwivelBound.IArm,
  bounds: readonly IAutoMovieMotionHumanSwivelBound.IHalfPlane[],
): (point: IAutoMovieVector3, hint: IAutoMovieVector3) => IAutoMovieVector3 {
  return (
    point: IAutoMovieVector3,
    hint: IAutoMovieVector3,
  ): IAutoMovieVector3 =>
    humanSwivelBoundBounded(arm, point, hint, bounds);
}
