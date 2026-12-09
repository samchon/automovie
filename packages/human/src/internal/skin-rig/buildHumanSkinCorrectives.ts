import type {
  AutoMovieHumanoidBone,
  AutoMovieVector3Tuple,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";

/** C2 compact bump: 1 at r = 0, smoothly 0 for r >= 1. */
function compactBump(r: number): number {
  if (r >= 1) return 0;
  const u: number = 1 - r;
  return u * u * u * (u * (u * 6 - 15) + 10);
}

function addLocalizedRadialDisplacement(
  positions: readonly number[],
  deltas: number[],
  center: AutoMovieVector3Tuple,
  radius: number,
  dir: AutoMovieVector3Tuple,
  amplitude: number,
): void {
  const count: number = positions.length / 3;
  const invR: number = 1 / Math.max(1e-6, radius);
  for (let v: number = 0; v < count; ++v) {
    const dx: number = positions[3 * v]! - center[0];
    const dy: number = positions[3 * v + 1]! - center[1];
    const dz: number = positions[3 * v + 2]! - center[2];
    const r: number = Math.hypot(dx, dy, dz) * invR;
    if (r >= 1) continue;
    const w: number = compactBump(r) * amplitude;
    deltas[3 * v] = deltas[3 * v]! + dir[0] * w;
    deltas[3 * v + 1] = deltas[3 * v + 1]! + dir[1] * w;
    deltas[3 * v + 2] = deltas[3 * v + 2]! + dir[2] * w;
  }
}

/**
 * Build compact, shape-scaled, bilaterally symmetric joint-driven corrective
 * morph targets in rest space.
 *
 * Deltas are evaluated purely from rest position and derived joint proportions
 * (never vertex index or specimen constants), so seam duplicates receive
 * identical displacements and every corrective scales automatically with body
 * size.
 */
export function buildHumanSkinCorrectives(
  positions: readonly number[],
  rig: IHumanDerivedSkinRig,
): IAutoMovieMeshMorphTarget[] {
  const targets: IAutoMovieMeshMorphTarget[] = [];
  const pos = (b: AutoMovieHumanoidBone): AutoMovieVector3Tuple =>
    rig.jointPositions.get(b)!;

  for (const side of ["left", "right"] as const) {
    // +Z is anatomical right (+1), -Z is anatomical left (-1).
    const latSign: 1 | -1 = side === "right" ? 1 : -1;
    const ua = pos(`${side}UpperArm` as AutoMovieHumanoidBone);
    const la = pos(`${side}LowerArm` as AutoMovieHumanoidBone);
    const ul = pos(`${side}UpperLeg` as AutoMovieHumanoidBone);
    const ll = pos(`${side}LowerLeg` as AutoMovieHumanoidBone);
    const humerusLen: number = Math.hypot(
      la[0] - ua[0],
      la[1] - ua[1],
      la[2] - ua[2],
    );
    const femurLen: number = Math.hypot(
      ll[0] - ul[0],
      ll[1] - ul[1],
      ll[2] - ul[2],
    );

    // 1. Shoulder abduction deltoid cap volume preservation (localized to acromion/deltoid).
    const shAbDeltas: number[] = new Array<number>(positions.length).fill(0);
    addLocalizedRadialDisplacement(
      positions,
      shAbDeltas,
      [ua[0], ua[1] + 0.11 * humerusLen, ua[2] + latSign * 0.15 * humerusLen],
      0.24 * humerusLen,
      [0, -0.25, latSign * 0.97],
      0.014 * humerusLen,
    );
    targets.push({
      name: `${side}_shoulder_abduction_corrective`,
      positions: shAbDeltas,
      normals: null,
      driver: {
        bone: `${side}UpperArm` as AutoMovieHumanoidBone,
        axis: "abduction",
        curve: {
          points: [
            { source: 0, output: 0 },
            { source: 65, output: 0 },
            { source: 135, output: 1 },
            { source: 180, output: 1.15 },
          ],
        },
      },
    });

    // 2. Compound shoulder elevation x humeral twist corrective (multi-factor driver).
    const shComboDeltas: number[] = new Array<number>(positions.length).fill(0);
    addLocalizedRadialDisplacement(
      positions,
      shComboDeltas,
      [
        ua[0] + 0.06 * humerusLen,
        ua[1] + 0.02 * humerusLen,
        ua[2] + latSign * 0.12 * humerusLen,
      ],
      0.2 * humerusLen,
      [0.5, 0.25, latSign * 0.83],
      0.012 * humerusLen,
    );
    targets.push({
      name: `${side}_shoulder_elevation_twist_corrective`,
      positions: shComboDeltas,
      normals: null,
      driver: {
        bone: `${side}UpperArm` as AutoMovieHumanoidBone,
        axis: "abduction",
        curve: {
          points: [
            { source: 0, output: 0 },
            { source: 60, output: 0 },
            { source: 120, output: 1 },
          ],
        },
        factors: [
          {
            bone: `${side}UpperArm` as AutoMovieHumanoidBone,
            axis: "twist",
            curve: {
              points: [
                { source: -90, output: 1 },
                { source: -25, output: 0 },
                { source: 25, output: 0 },
                { source: 90, output: 1 },
              ],
            },
          },
        ],
      },
    });

    // 3. Elbow deep-flexion olecranon volume corrective.
    const elDeltas: number[] = new Array<number>(positions.length).fill(0);
    addLocalizedRadialDisplacement(
      positions,
      elDeltas,
      [la[0] - 0.07 * humerusLen, la[1], la[2] + latSign * 0.02 * humerusLen],
      0.18 * humerusLen,
      [-0.95, 0.2, latSign * 0.24],
      0.014 * humerusLen,
    );
    targets.push({
      name: `${side}_elbow_flexion_corrective`,
      positions: elDeltas,
      normals: null,
      driver: {
        bone: `${side}LowerArm` as AutoMovieHumanoidBone,
        axis: "flexion",
        curve: {
          points: [
            { source: 0, output: 0 },
            { source: 75, output: 0 },
            { source: 140, output: 1 },
          ],
        },
      },
    });

    // 4. Hip deep-flexion gluteal fullness corrective.
    const hipDeltas: number[] = new Array<number>(positions.length).fill(0);
    addLocalizedRadialDisplacement(
      positions,
      hipDeltas,
      [
        ul[0] - 0.15 * femurLen,
        ul[1] - 0.07 * femurLen,
        ul[2] + latSign * 0.04 * femurLen,
      ],
      0.26 * femurLen,
      [-0.86, -0.44, latSign * 0.26],
      0.016 * femurLen,
    );
    targets.push({
      name: `${side}_hip_flexion_corrective`,
      positions: hipDeltas,
      normals: null,
      driver: {
        bone: `${side}UpperLeg` as AutoMovieHumanoidBone,
        axis: "flexion",
        curve: {
          points: [
            { source: 0, output: 0 },
            { source: 65, output: 0 },
            { source: 125, output: 1 },
          ],
        },
      },
    });

    // 5. Knee deep-flexion patellar volume corrective.
    const kneeDeltas: number[] = new Array<number>(positions.length).fill(0);
    addLocalizedRadialDisplacement(
      positions,
      kneeDeltas,
      [ll[0] + 0.07 * femurLen, ll[1], ll[2]],
      0.17 * femurLen,
      [0.96, 0.2, latSign * 0.14],
      0.012 * femurLen,
    );
    targets.push({
      name: `${side}_knee_flexion_corrective`,
      positions: kneeDeltas,
      normals: null,
      driver: {
        bone: `${side}LowerLeg` as AutoMovieHumanoidBone,
        axis: "flexion",
        curve: {
          points: [
            { source: 0, output: 0 },
            { source: 75, output: 0 },
            { source: 140, output: 1 },
          ],
        },
      },
    });
  }

  return targets;
}
