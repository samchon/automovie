import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";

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
  normals: readonly number[],
  rig: IHumanDerivedSkinRig,
  mouthOriginMetres?: AutoMovieVector3Tuple,
  skin?: {
    joints: readonly AutoMovieSkinJoint[];
    boneIndices: readonly number[];
    weights: readonly number[];
  },
): IAutoMovieMeshMorphTarget[] {
  const targets: IAutoMovieMeshMorphTarget[] = [];
  const pos = (b: AutoMovieHumanoidBone): AutoMovieVector3Tuple =>
    rig.jointPositions.get(b)!;
  const vertCount: number = positions.length / 3;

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

    // 1b. Weight-driven PSD overhead shoulder axilla lift corrective:
    // For every vertex in the trunk<->arm blend zone below the glenohumeral pivot
    // (across both the anterior pectoral fold and posterior latissimus/teres fold),
    // the DQS lateral bulge under overhead abduction is directly proportional to
    // `4 * w_arm * (1 - w_arm) * (ua.y - py)`. Lifting the blended axillary band
    // superiorly toward the humeral head shrinks its lever arm anatomically while
    // leaving pure trunk (w_arm = 0) and pure arm (w_arm = 1) at 0.000 mm delta.
    const shAxillaDeltas: number[] = new Array<number>(positions.length).fill(
      0,
    );
    if (skin !== undefined) {
      const armJointFlags: Uint8Array = new Uint8Array(skin.joints.length);
      for (let j: number = 0; j < skin.joints.length; ++j) {
        const jName: AutoMovieSkinJoint = skin.joints[j]!;
        if (
          jName === `${side}UpperArm` ||
          jName === `${side}UpperArmTwist` ||
          jName === `${side}LowerArm` ||
          jName === `${side}LowerArmTwist`
        )
          armJointFlags[j] = 1;
      }
      const minLat: number = 0.42 * Math.abs(ua[2]);
      const maxDrop: number = 0.56 * humerusLen;
      const taperStart: number = 0.36 * humerusLen;
      for (let v: number = 0; v < vertCount; ++v) {
        const py: number = positions[3 * v + 1]!;
        const pz: number = positions[3 * v + 2]!;
        if (latSign * pz < minLat) continue;
        const drop: number = ua[1] - py;
        if (drop <= 0 || drop >= maxDrop) continue;
        const off: number = 4 * v;
        let wArm: number = 0;
        for (let k: number = 0; k < 4; ++k) {
          if (armJointFlags[skin.boneIndices[off + k]!] === 1)
            wArm += skin.weights[off + k]!;
        }
        if (wArm <= 1e-4 || wArm >= 1 - 1e-4) continue;
        const blend: number = 4 * wArm * (1 - wArm);
        const dropGate: number =
          drop <= taperStart
            ? 1
            : compactBump((drop - taperStart) / (maxDrop - taperStart));
        const lift: number = drop * blend * dropGate;
        shAxillaDeltas[3 * v + 1] = 0.88 * lift;
        shAxillaDeltas[3 * v + 2] = -latSign * 0.24 * lift;
      }
    } else {
      addLocalizedRadialDisplacement(
        positions,
        shAxillaDeltas,
        [ua[0], ua[1] - 0.28 * humerusLen, ua[2] + latSign * 0.06 * humerusLen],
        0.34 * humerusLen,
        [0, 0.94, -latSign * 0.34],
        0.22 * humerusLen,
      );
    }
    targets.push({
      name: `${side}_shoulder_overhead_axilla_corrective`,
      positions: shAxillaDeltas,
      normals: null,
      driver: {
        bone: `${side}UpperArm` as AutoMovieHumanoidBone,
        axis: "abduction",
        curve: {
          points: [
            { source: 0, output: 0 },
            { source: 55, output: 0 },
            { source: 95, output: 0.28 },
            { source: 145, output: 1.0 },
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

    // 5. Knee deep-flexion patellar preservation + popliteal anti-pinch fullness.
    const kneeDeltas: number[] = new Array<number>(positions.length).fill(0);
    addLocalizedRadialDisplacement(
      positions,
      kneeDeltas,
      [ll[0] + 0.07 * femurLen, ll[1], ll[2]],
      0.17 * femurLen,
      [0.96, 0.2, latSign * 0.14],
      0.013 * femurLen,
    );
    addLocalizedRadialDisplacement(
      positions,
      kneeDeltas,
      [ll[0] - 0.055 * femurLen, ll[1] - 0.01 * femurLen, ll[2]],
      0.16 * femurLen,
      [-0.92, -0.39, 0],
      0.011 * femurLen,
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
            { source: 55, output: 0 },
            { source: 135, output: 1 },
          ],
        },
      },
    });
  }

  // 6. Jaw-open oral-recess corrective: uniformly tucks the entire stretched
  // inter-lip band inward (-X) and tilts its normal downward into shadow when
  // the jaw opens on a continuous closed-lip mesh, leaving the outer upper lip
  // vermilion at 0.000 mm displacement.
  const headPos = pos("head");
  const neckPos = pos("neck");
  const headScale: number = Math.max(0.5, (headPos[1] - neckPos[1]) / 0.148);
  const stomionY: number =
    mouthOriginMetres !== undefined
      ? mouthOriginMetres[1]
      : headPos[1] - 0.041 * headScale;
  const mouthX: number =
    mouthOriginMetres !== undefined
      ? mouthOriginMetres[0]
      : headPos[0] + 0.079 * headScale;
  const jawRecessDeltas: number[] = new Array<number>(positions.length).fill(0);
  const jawRecessNormals: number[] = new Array<number>(positions.length).fill(
    0,
  );
  const recessCenterY: number = stomionY - 0.0028 * headScale;
  const rx: number = 0.032 * headScale;
  const ry: number = 0.0052 * headScale;
  const rz: number = 0.025 * headScale;
  const recessAmp: number = 0.018 * headScale;
  for (let v: number = 0; v < vertCount; ++v) {
    const px: number = positions[3 * v]!;
    const py: number = positions[3 * v + 1]!;
    const pz: number = positions[3 * v + 2]!;
    const dy: number = Math.abs(py - recessCenterY) / ry;
    if (dy >= 1) continue;
    const dz: number = Math.abs(pz) / rz;
    if (dz >= 1) continue;
    const dx: number = Math.abs(px - (mouthX + 0.014 * headScale)) / rx;
    if (dx >= 1) continue;
    const r: number = Math.min(1, Math.hypot(dx * 0.45, dy, dz));
    if (r >= 1) continue;
    // Flat-topped C2 plateau across the inner oral strip so both upper and lower
    // halves of the stretched mouth opening recede and shade cohesively.
    const bump: number = r <= 0.4 ? 1 : compactBump((r - 0.4) / 0.6);
    jawRecessDeltas[3 * v] = jawRecessDeltas[3 * v]! - bump * recessAmp;
    const nx: number = normals[3 * v]!;
    const ny: number = normals[3 * v + 1]!;
    const nz: number = normals[3 * v + 2]!;
    jawRecessNormals[3 * v] = (-0.25 - nx) * bump;
    jawRecessNormals[3 * v + 1] = (-0.97 - ny) * bump;
    jawRecessNormals[3 * v + 2] = (0 - nz) * bump;
  }
  targets.push({
    name: "jaw_open_oral_recess_corrective",
    positions: jawRecessDeltas,
    normals: jawRecessNormals,
    driver: {
      bone: "jaw",
      axis: "flexion",
      curve: {
        points: [
          { source: 0, output: 0 },
          { source: 4, output: 0.25 },
          { source: 20, output: 1 },
        ],
      },
    },
  });

  return targets;
}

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
