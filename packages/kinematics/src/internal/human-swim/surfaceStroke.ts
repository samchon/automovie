import type { IAutoMovieJointPose } from "@automovie/interface";

interface ISurfaceStroke {
  readonly period: number;
  readonly pitchDeg: number;
  readonly joints: (phase: number) => IAutoMovieJointPose[];
}

const DEG2RAD: number = Math.PI / 180;

/**
 * Sourced in-place surface stroke definitions:
 * - `frontCrawl`: 1.4 s (Kapus et al. 2008, J Sports Sci Med 7:106, Table 1; Matsuda et al. 2014).
 * - `butterfly`: 60 / 53.3 s (Chollet et al. 2006, Tables 1-3, V50 mean 53.3 cycles/min,
 *   https://doi.org/10.1055/s-2005-865658; bilateral symmetry per World Aquatics 8.2-8.3).
 * - `breaststroke`: 1.35 s, `backstroke`: 1.4 s, `dogPaddle`: 1.1 s, `falter`: 1.65 s, `float`: 2.0 s.
 */
export function surfaceStroke(name: string): ISurfaceStroke | undefined {
  switch (name) {
    case "frontCrawl":
      return {
        period: 1.4,
        pitchDeg: 90,
        joints: (phase: number): IAutoMovieJointPose[] =>
          alternatingCrawl(phase, 30, 28, 16, 12),
      };
    case "backstroke":
      return {
        period: 1.4,
        pitchDeg: -90,
        joints: (phase: number): IAutoMovieJointPose[] =>
          alternatingCrawl(phase, 18, 16, 14, 10),
      };
    case "butterfly":
      return {
        period: 60 / 53.3,
        pitchDeg: 90,
        joints: (phase: number): IAutoMovieJointPose[] => {
          const c: number = Math.cos(phase);
          const s2: number = Math.sin(2 * phase);
          const c2: number = Math.cos(2 * phase);
          const armFlex: number = 82 + 48 * c;
          const armAbd: number = outwardAbduction(armFlex, 28);
          const elbowFlex: number = 28 + 28 * (1 - c) * 0.5;
          const hipFlex: number = 10 + 12 * s2;
          const kneeFlex: number = 22 + 16 * (1 - c2) * 0.5;
          return [
            {
              bone: "leftUpperArm",
              flexion: armFlex,
              abduction: armAbd,
              twist: 0,
            },
            {
              bone: "rightUpperArm",
              flexion: armFlex,
              abduction: armAbd,
              twist: 0,
            },
            {
              bone: "leftLowerArm",
              flexion: elbowFlex,
              abduction: null,
              twist: null,
            },
            {
              bone: "rightLowerArm",
              flexion: elbowFlex,
              abduction: null,
              twist: null,
            },
            { bone: "leftUpperLeg", flexion: hipFlex, abduction: 10, twist: 0 },
            { bone: "rightUpperLeg", flexion: hipFlex, abduction: 10, twist: 0 },
            {
              bone: "leftLowerLeg",
              flexion: kneeFlex,
              abduction: null,
              twist: null,
            },
            {
              bone: "rightLowerLeg",
              flexion: kneeFlex,
              abduction: null,
              twist: null,
            },
            { bone: "leftFoot", flexion: -30, abduction: 0, twist: 0 },
            { bone: "rightFoot", flexion: -30, abduction: 0, twist: 0 },
          ];
        },
      };
    case "breaststroke":
      return {
        period: 1.35,
        pitchDeg: 90,
        joints: (phase: number): IAutoMovieJointPose[] => {
          const c: number = Math.cos(phase);
          const armFlex: number = 95 + 38 * c;
          const armAbd: number = outwardAbduction(armFlex, 28);
          const elbowFlex: number = 42 + 38 * (1 - c) * 0.5;
          const hipFlex: number = 24 - 14 * c;
          const hipAbd: number = 18 - 8 * c;
          const kneeFlex: number = 46 - 32 * c;
          return [
            {
              bone: "leftUpperArm",
              flexion: armFlex,
              abduction: armAbd,
              twist: 0,
            },
            {
              bone: "rightUpperArm",
              flexion: armFlex,
              abduction: armAbd,
              twist: 0,
            },
            {
              bone: "leftLowerArm",
              flexion: elbowFlex,
              abduction: null,
              twist: null,
            },
            {
              bone: "rightLowerArm",
              flexion: elbowFlex,
              abduction: null,
              twist: null,
            },
            {
              bone: "leftUpperLeg",
              flexion: hipFlex,
              abduction: hipAbd,
              twist: 0,
            },
            {
              bone: "rightUpperLeg",
              flexion: hipFlex,
              abduction: hipAbd,
              twist: 0,
            },
            {
              bone: "leftLowerLeg",
              flexion: kneeFlex,
              abduction: null,
              twist: null,
            },
            {
              bone: "rightLowerLeg",
              flexion: kneeFlex,
              abduction: null,
              twist: null,
            },
            { bone: "leftFoot", flexion: -20, abduction: 0, twist: 0 },
            { bone: "rightFoot", flexion: -20, abduction: 0, twist: 0 },
          ];
        },
      };
    case "dogPaddle":
      return {
        period: 1.1,
        pitchDeg: 45,
        joints: (phase: number): IAutoMovieJointPose[] => {
          const s: number = Math.sin(phase);
          const c: number = Math.cos(phase);
          const s2: number = Math.sin(2 * phase);
          return [
            {
              bone: "leftUpperArm",
              flexion: 65 + 25 * s,
              abduction: 24,
              twist: 0,
            },
            {
              bone: "rightUpperArm",
              flexion: 65 - 25 * s,
              abduction: 24,
              twist: 0,
            },
            {
              bone: "leftLowerArm",
              flexion: 60 + 18 * c,
              abduction: null,
              twist: null,
            },
            {
              bone: "rightLowerArm",
              flexion: 60 - 18 * c,
              abduction: null,
              twist: null,
            },
            {
              bone: "leftUpperLeg",
              flexion: 20 + 12 * s2,
              abduction: 10,
              twist: 0,
            },
            {
              bone: "rightUpperLeg",
              flexion: 20 - 12 * s2,
              abduction: 10,
              twist: 0,
            },
            {
              bone: "leftLowerLeg",
              flexion: 34 + 14 * s2,
              abduction: null,
              twist: null,
            },
            {
              bone: "rightLowerLeg",
              flexion: 34 - 14 * s2,
              abduction: null,
              twist: null,
            },
            { bone: "leftFoot", flexion: -25, abduction: 0, twist: 0 },
            { bone: "rightFoot", flexion: -25, abduction: 0, twist: 0 },
          ];
        },
      };
    case "falter":
      return {
        period: 1.65,
        pitchDeg: 0,
        joints: (phase: number): IAutoMovieJointPose[] => {
          const s2: number = Math.sin(2 * phase);
          const c: number = Math.cos(phase);
          return [
            {
              bone: "leftUpperArm",
              flexion: 48 + 22 * s2,
              abduction: 34 + 12 * c,
              twist: 0,
            },
            {
              bone: "rightUpperArm",
              flexion: 48 - 22 * s2,
              abduction: 34 - 12 * c,
              twist: 0,
            },
            {
              bone: "leftLowerArm",
              flexion: 55 + 18 * s2,
              abduction: null,
              twist: null,
            },
            {
              bone: "rightLowerArm",
              flexion: 55 - 18 * s2,
              abduction: null,
              twist: null,
            },
            {
              bone: "leftUpperLeg",
              flexion: 16 + 12 * s2,
              abduction: 12,
              twist: 0,
            },
            {
              bone: "rightUpperLeg",
              flexion: 16 - 12 * s2,
              abduction: 12,
              twist: 0,
            },
            {
              bone: "leftLowerLeg",
              flexion: 28 + 14 * (1 + s2) * 0.5,
              abduction: null,
              twist: null,
            },
            {
              bone: "rightLowerLeg",
              flexion: 28 + 14 * (1 - s2) * 0.5,
              abduction: null,
              twist: null,
            },
            { bone: "leftFoot", flexion: -20, abduction: 0, twist: 0 },
            { bone: "rightFoot", flexion: -20, abduction: 0, twist: 0 },
          ];
        },
      };
    case "float":
      return {
        period: 2.0,
        pitchDeg: -90,
        joints: (phase: number): IAutoMovieJointPose[] => {
          const s: number = Math.sin(phase);
          return [
            {
              bone: "leftUpperArm",
              flexion: 6 + 3 * s,
              abduction: 45 + 4 * s,
              twist: 0,
            },
            {
              bone: "rightUpperArm",
              flexion: 6 + 3 * s,
              abduction: 45 + 4 * s,
              twist: 0,
            },
            { bone: "leftLowerArm", flexion: 12, abduction: null, twist: null },
            { bone: "rightLowerArm", flexion: 12, abduction: null, twist: null },
            {
              bone: "leftUpperLeg",
              flexion: 4 + 2 * s,
              abduction: 14,
              twist: 0,
            },
            {
              bone: "rightUpperLeg",
              flexion: 4 + 2 * s,
              abduction: 14,
              twist: 0,
            },
            { bone: "leftLowerLeg", flexion: 8, abduction: null, twist: null },
            { bone: "rightLowerLeg", flexion: 8, abduction: null, twist: null },
            { bone: "leftFoot", flexion: -25, abduction: 0, twist: 0 },
            { bone: "rightFoot", flexion: -25, abduction: 0, twist: 0 },
          ];
        },
      };
    default:
      return undefined;
  }
}

/** Keep shoulder abduction outward below 90 deg and sagittal overhead to avoid Euler twist holonomy. */
function outwardAbduction(flexionDeg: number, scale: number): number {
  const c: number = Math.cos(flexionDeg * DEG2RAD);
  return c > 0 ? scale * c * c : 0;
}

function alternatingCrawl(
  phase: number,
  elbowBase: number,
  elbowAmp: number,
  kneeBase: number,
  kneeAmp: number,
): IAutoMovieJointPose[] {
  const sL: number = Math.sin(phase);
  const cL: number = Math.cos(phase);
  const sR: number = -sL;
  const cR: number = -cL;
  const kL: number = Math.sin(3 * phase);
  const kcL: number = Math.cos(3 * phase);
  const kR: number = -kL;
  const kcR: number = -kcL;
  const flexL: number = 78 + 52 * sL;
  const flexR: number = 78 + 52 * sR;
  return [
    {
      bone: "leftUpperArm",
      flexion: flexL,
      abduction: outwardAbduction(flexL, 26),
      twist: 0,
    },
    {
      bone: "rightUpperArm",
      flexion: flexR,
      abduction: outwardAbduction(flexR, 26),
      twist: 0,
    },
    {
      bone: "leftLowerArm",
      flexion: elbowBase + elbowAmp * (1 - cL) * 0.5,
      abduction: null,
      twist: null,
    },
    {
      bone: "rightLowerArm",
      flexion: elbowBase + elbowAmp * (1 - cR) * 0.5,
      abduction: null,
      twist: null,
    },
    { bone: "leftUpperLeg", flexion: 6 + 12 * kL, abduction: 10, twist: 0 },
    { bone: "rightUpperLeg", flexion: 6 + 12 * kR, abduction: 10, twist: 0 },
    {
      bone: "leftLowerLeg",
      flexion: kneeBase + kneeAmp * (1 - kcL) * 0.5,
      abduction: null,
      twist: null,
    },
    {
      bone: "rightLowerLeg",
      flexion: kneeBase + kneeAmp * (1 - kcR) * 0.5,
      abduction: null,
      twist: null,
    },
    { bone: "leftFoot", flexion: -30, abduction: 0, twist: 0 },
    { bone: "rightFoot", flexion: -30, abduction: 0, twist: 0 },
  ];
}
