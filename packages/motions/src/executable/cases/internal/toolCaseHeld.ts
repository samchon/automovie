import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanToolWork,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rigidCaptureProp } from "./rigidCaptureProp";
import { toolCaseContact } from "./toolCaseContact";

/*
 * The tool's lay, a quarter turn about x that brings its handle level.
 */
const LAID: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({
  x: 1,
  y: 0,
  z: 0,
})(90);

/*
 * A one-hand tool shaped as `createTool` shapes it, lying level on a bench with
 * its working end ahead: a 0.3 m handle along its `+Y`, its `grip` taken from
 * `-Z` near the butt and its `face` at the working end (a hammer's on the
 * head's `+Z` side, a saw's teeth along `+Z`, a screwdriver's tip and a spoon's
 * bowl).
 */
export function toolCaseHeld(
  kind: IAutoMovieMotionHumanToolWork.Kind,
  at: IAutoMovieVector3,
): IAutoMovieMotionPerformance.IProp {
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const face: IAutoMovieAffordance =
    kind === "hammer"
      ? toolCaseContact("face", "surface", { x: 0, y: 0.285, z: 0.055 }, z, x, { direction: "normal" })
      : kind === "saw"
        ? toolCaseContact("face", "ledge", { x: 0, y: 0.2, z: 0.05 }, z, y, { direction: "normal" })
        : kind === "screwdriver"
          ? toolCaseContact("face", "surface", { x: 0, y: 0.3, z: 0 }, y, x, {
              direction: "along",
              symmetry: "round",
            })
          : toolCaseContact(
              "face",
              "surface",
              { x: 0, y: 0.27, z: 0.001 },
              z,
              x,
              { direction: "normal" },
            );
  const location = {
    file: "packages/motions/src/executable/cases/internal/toolCaseHeld.ts",
    line: 52,
    column: 3,
  };
  return rigidCaptureProp(
    {
      id: "tool",
      location,
      frame: { position: at, rotation: LAID },
      points: {},
    },
    `tool-${kind}`,
    { mass: 0.5, centerOfMass: null, restitution: 0.2 },
    [
      {
        id: "handle",
        material: "wood",
        transform: {
          position: { x: 0, y: 0.15, z: 0 },
          rotation: AutoMovieGeometryQuaternion.identity(),
        },
        kind: "capsule",
        radius: 0.015,
        halfLength: 0.135,
      },
    ],
    [
      toolCaseContact(
        "grip",
        "handle",
        { x: 0, y: 0.06, z: 0 },
        { x: 0, y: 0, z: -1 },
        y,
        {
          grip: "power",
          symmetry: kind === "screwdriver" ? "round" : kind === "saw" ? "none" : "half",
          aperture: 0.03,
          length: 0.1,
        },
      ),
      face,
    ],
  );
}
