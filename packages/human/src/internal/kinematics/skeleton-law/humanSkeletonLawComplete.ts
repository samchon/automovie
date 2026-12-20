import { AutoMovieGeometryCurveMath64 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanEyeSeat,
  IAutoMovieHumanHeadLane,
  IAutoMovieHumanSkeletonLaw,
} from "@automovie/interface";

/**
 * Add only actual head-owned bones to an existing body definition. The body's
 * bone objects and both hand/material records retain identity. Head bones
 * follow chest before its existing limb children, preserving the original
 * parent-before-child ordering and bind frame arithmetic.
 */
export function humanSkeletonLawComplete(
  body: IAutoMovieHumanSkeletonLaw.IOutput,
  head: IAutoMovieHumanSkeletonLaw.IInputs["head"],
  S: number,
): IAutoMovieHumanSkeletonLaw.IOutput {
  const bones: IAutoMovieHumanCalibrationBone[] = [];
  const neckBase: AutoMovieVector3Tuple = head.skeleton.neckBase;
  function add(
    bone: string,
    parent: string | null,
    position: AutoMovieVector3Tuple,
    toward: AutoMovieVector3Tuple,
    tip: AutoMovieVector3Tuple | null = null,
  ): void {
    bones.push({ bone, parent, position, toward, tip });
  }
  const { occiput, crown }: IAutoMovieHumanHeadLane.ISkeleton = head.skeleton;
  const atlas: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.mix(
    neckBase,
    occiput,
    0.85,
  );
  add("neck", "chest", neckBase, atlas);
  add("atlas", "neck", atlas, occiput);
  add("head", "atlas", occiput, crown, crown);

  // Jaw and eyes (conventional facial placements, see the joint-range note).
  const eyes: IAutoMovieHumanEyeSeat[] = head.eyes;
  const eyeMid: AutoMovieVector3Tuple = [0, 1, 2].map(
    (i: number): number =>
      eyes.reduce(
        (a: number, e: IAutoMovieHumanEyeSeat): number => a + e.centre[i]!,
        0,
      ) / Math.max(1, eyes.length),
  ) as AutoMovieVector3Tuple;
  const tmj: AutoMovieVector3Tuple = [
    occiput[0] + 0.006 * S,
    occiput[1] + 0.008 * S,
    0,
  ];
  const chin: AutoMovieVector3Tuple = [eyeMid[0], eyeMid[1] - 0.068 * S, 0];
  add("jaw", "head", tmj, chin, chin);
  for (const eye of eyes) {
    const gaze: AutoMovieVector3Tuple = [
      eye.centre[0] + 0.03 * S,
      eye.centre[1],
      eye.centre[2],
    ];
    add(`${eye.side}Eye`, "head", eye.centre, gaze, gaze);
  }

  const index: number = body.bones.findIndex(
    (bone: IAutoMovieHumanCalibrationBone): boolean => bone.bone === "chest",
  );
  if (index < 0)
    throw new Error("Head completion requires the actual body chest bone");
  return {
    bones: [
      ...body.bones.slice(0, index + 1),
      ...bones,
      ...body.bones.slice(index + 1),
    ],
    hands: body.hands,
  };
}
