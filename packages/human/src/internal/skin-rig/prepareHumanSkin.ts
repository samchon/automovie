import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSkinPreparationStageName,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanMaterialCoordinate,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSkinDiscardSummary,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinPreparationStage,
  IAutoMovieHumanSkinWeightBinding,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanSkinCorrective } from "./IHumanSkinCorrective";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";
import { buildHumanSkinCorrectives } from "./buildHumanSkinCorrectives";
import { chainCoincidentHumanSkinVertices } from "./chainCoincidentHumanSkinVertices";
import { createHumanSkinInstance } from "./createHumanSkinInstance";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";
import { groupCoincidentHumanSkinVertices } from "./groupCoincidentHumanSkinVertices";
import { prepareHumanSkinWeightEvaluator } from "./prepareHumanSkinWeightEvaluator";
import { smoothHumanSkinWeights } from "./smoothHumanSkinWeights";
import { truncateAndNormalizeWeights } from "./truncateAndNormalizeWeights";

/**
 * Prepare an immutable skinned realistic Human from a realized neutral skin
 * mesh and its anatomical segment frames.
 *
 * Every per-vertex table is a flat typed or number array indexed by vertex,
 * owner or palette joint; objects are built only where an API returns one.
 * Each stage's wall-clock time is recorded in `stages`.
 */
export function prepareHumanSkin(
  mesh: Pick<
    IAutoMovieConstructionRealization.IMesh,
    "positions" | "indices" | "coordinates" | "owners"
  >,
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  options: IPrepareHumanSkinOptions = {},
): IAutoMovieHumanPreparedSkin {
  const revision: string = options.revision ?? "default";
  const skeletonId: string = options.skeletonId ?? "human-realistic";
  const method: "linear" | "dual-quaternion" =
    options.method ?? "dual-quaternion";
  const includeCorrectives: boolean = options.correctives !== false;
  const stages: IAutoMovieHumanSkinPreparationStage[] = [];
  let clock: number = performance.now();
  const lap = (stage: AutoMovieHumanSkinPreparationStageName): void => {
    const now: number = performance.now();
    stages.push({ stage, milliseconds: now - clock });
    clock = now;
  };

  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(frames, skeletonId);
  const resolveRest = AutoMovieEngineKinematics.prepareResolvePose(
    rig.skeleton,
    rig.jointAxes,
    rig.restFrames,
  );
  const restBones: readonly IAutoMovieResolvedBone[] = resolveRest({
    skeleton: skeletonId,
    root: null,
    joints: [],
  });
  lap("skeleton");

  const vertexCount: number = mesh.positions.length / 3;
  const ownerCount: number = mesh.owners.length;

  // Normalize station coordinate `a` into [0, 1] per surface owner.
  const ownerStationMin: Float64Array = new Float64Array(ownerCount).fill(
    Infinity,
  );
  const ownerStationMax: Float64Array = new Float64Array(ownerCount).fill(
    -Infinity,
  );
  for (let v: number = 0; v < vertexCount; ++v) {
    const oi: number = mesh.coordinates[3 * v]!;
    const a: number = mesh.coordinates[3 * v + 1]!;
    if (a < ownerStationMin[oi]!) ownerStationMin[oi] = a;
    if (a > ownerStationMax[oi]!) ownerStationMax[oi] = a;
  }
  const coordinates: Float64Array = new Float64Array(3 * vertexCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const oi: number = mesh.coordinates[3 * v]!;
    const span: number = ownerStationMax[oi]! - ownerStationMin[oi]!;
    coordinates[3 * v] = oi;
    coordinates[3 * v + 1] =
      span > 1e-9 ? (mesh.coordinates[3 * v + 1]! - ownerStationMin[oi]!) / span : 0;
    coordinates[3 * v + 2] = mesh.coordinates[3 * v + 2]!;
  }
  lap("coordinates");

  // Build joint palette (all 55 humanoid bones + 6 roll helpers).
  const palette: AutoMovieSkinJoint[] = [
    ...rig.skeleton.bones.map((b) => b.bone),
    ...rig.rollHelpers.map((h) => h.name),
  ];
  const paletteIndex: Map<AutoMovieSkinJoint, number> = new Map(
    palette.map(
      (j: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [j, i],
    ),
  );

  const boneIndices: number[] = new Array<number>(vertexCount * 4);
  const weights: number[] = new Array<number>(vertexCount * 4);
  const ownerMaxDiscard: Float64Array = new Float64Array(ownerCount);
  const ownerSumDiscard: Float64Array = new Float64Array(ownerCount);
  const ownerVertCount: Int32Array = new Int32Array(ownerCount);

  // Evaluate shape-invariant weights directly into packed arrays.
  const mouthFrame: IAutoMovieHumanSegmentFrame | undefined =
    frames.get("mouth");
  const mouthOriginMetres: AutoMovieVector3Tuple | undefined =
    mouthFrame !== undefined
      ? [
          mouthFrame.origin[0] / 1000,
          mouthFrame.origin[1] / 1000,
          mouthFrame.origin[2] / 1000,
        ]
      : undefined;
  const evaluateAtPoint = prepareHumanSkinWeightEvaluator(
    rig,
    mouthOriginMetres,
  );
  for (let v: number = 0; v < vertexCount; ++v) {
    const oi: number = mesh.coordinates[3 * v]!;
    const b: IAutoMovieHumanSkinWeightBinding = evaluateAtPoint(
      mesh.owners[oi]!,
      [
        mesh.positions[3 * v]!,
        mesh.positions[3 * v + 1]!,
        mesh.positions[3 * v + 2]!,
      ],
    );
    const off: number = v * 4;
    boneIndices[off] = paletteIndex.get(b.joints[0])!;
    boneIndices[off + 1] = paletteIndex.get(b.joints[1])!;
    boneIndices[off + 2] = paletteIndex.get(b.joints[2])!;
    boneIndices[off + 3] = paletteIndex.get(b.joints[3])!;
    weights[off] = b.weights[0];
    weights[off + 1] = b.weights[1];
    weights[off + 2] = b.weights[2];
    weights[off + 3] = b.weights[3];
    if (b.discardedMass > ownerMaxDiscard[oi]!)
      ownerMaxDiscard[oi] = b.discardedMass;
    ownerSumDiscard[oi] = ownerSumDiscard[oi]! + b.discardedMass;
    ownerVertCount[oi] = ownerVertCount[oi]! + 1;
  }
  lap("weights");

  // Weld weights across seam duplicates (10-micrometre grid, excluding the oral
  // fissure so upper and lower lips keep distinct head/jaw weights) and record
  // `physicalVertices` aliases strictly on the engine's nanometre topology grid.
  const headOrigin = rig.jointPositions.get("head")!;
  const jawOrigin = rig.jointPositions.get("jaw")!;
  const mouthY: number =
    mouthOriginMetres !== undefined
      ? mouthOriginMetres[1]
      : headOrigin[1] - 0.041;
  const micro: Int32Array = groupCoincidentHumanSkinVertices(
    mesh.positions,
    1e5,
  );
  const nano: Int32Array = groupCoincidentHumanSkinVertices(
    mesh.positions,
    1e9,
  );
  const fissure: Uint8Array = new Uint8Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v)
    if (
      Math.abs(mesh.positions[3 * v + 1]! - mouthY) < 0.012 &&
      mesh.positions[3 * v]! > jawOrigin[0] + 0.04 &&
      Math.abs(mesh.positions[3 * v + 2]!) < 0.04
    )
      fissure[v] = 1;
  // Sum each group's weights per palette joint, in vertex then slot order, into
  // one reused accumulator; `touched` keeps first-touch order.
  const accumulated: Float64Array = new Float64Array(palette.length);
  const touched: number[] = [];
  for (const group of chainCoincidentHumanSkinVertices(micro, fissure)) {
    for (const vi of group) {
      const off: number = vi * 4;
      for (let k: number = 0; k < 4; ++k) {
        const w: number = weights[off + k]!;
        if (w > 0) {
          const j: number = boneIndices[off + k]!;
          if (accumulated[j] === 0) touched.push(j);
          accumulated[j] = accumulated[j]! + w;
        }
      }
    }
    const shared: IAutoMovieHumanSkinWeightBinding = truncateAndNormalizeWeights(
      touched.map((j: number): [AutoMovieSkinJoint, number] => [
        palette[j]!,
        accumulated[j]!,
      ]),
    );
    for (const j of touched) accumulated[j] = 0;
    touched.length = 0;
    const j0: number = paletteIndex.get(shared.joints[0])!;
    const j1: number = paletteIndex.get(shared.joints[1])!;
    const j2: number = paletteIndex.get(shared.joints[2])!;
    const j3: number = paletteIndex.get(shared.joints[3])!;
    for (const vi of group) {
      const off: number = vi * 4;
      boneIndices[off] = j0;
      boneIndices[off + 1] = j1;
      boneIndices[off + 2] = j2;
      boneIndices[off + 3] = j3;
      weights[off] = shared.weights[0];
      weights[off + 1] = shared.weights[1];
      weights[off + 2] = shared.weights[2];
      weights[off + 3] = shared.weights[3];
    }
  }
  lap("weld");

  // Geodesic mesh-graph harmonic smoothing across sewn collars (trunk<->root.arm<->arm,
  // trunk<->band.leg<->leg, hand<->finger.*, knee, elbow) with Dirichlet locks on rigid
  // appendages and the oral fissure so zero cross-air-gap or upper-lip bleed occurs.
  const headPos: AutoMovieVector3Tuple = rig.jointPositions.get("head")!;
  const neckPos: AutoMovieVector3Tuple = rig.jointPositions.get("neck")!;
  const jawPos: AutoMovieVector3Tuple = rig.jointPositions.get("jaw")!;
  const pelvisPos: AutoMovieVector3Tuple = rig.jointPositions.get("hips")!;
  const neckSpan: number = Math.max(0.05, headPos[1] - neckPos[1]);
  const resolvedMouth: AutoMovieVector3Tuple = mouthOriginMetres ?? [
    headPos[0] + 0.079 * (neckSpan / 0.148),
    headPos[1] - 0.041 * (neckSpan / 0.148),
    0,
  ];
  smoothHumanSkinWeights({
    vertexCount,
    positions: mesh.positions,
    indices: mesh.indices,
    coordinates: mesh.coordinates,
    owners: mesh.owners,
    coincident: micro,
    jointCount: palette.length,
    boneIndices,
    weights,
    mouthOriginMetres: resolvedMouth,
    jawOriginMetres: jawPos,
    pelvisOriginMetres: pelvisPos,
    neckSpan,
  });
  lap("smoothing");

  // Physical sources in the order each nanometre group meets its second member.
  const nanoGroups: Int32Array[] = chainCoincidentHumanSkinVertices(
    nano,
    fissure,
  );
  const physicalSources: IAutoMovieMeshPhysicalSource[] = new Array(
    nanoGroups.length,
  );
  const physicalVertexMap: (number | null)[] = new Array<number | null>(
    vertexCount,
  ).fill(null);
  nanoGroups.forEach((group: Int32Array, id: number): void => {
    physicalSources[id] = { domain: "human.skin.seam", id };
    for (const vi of group) physicalVertexMap[vi] = id;
  });
  lap("physical");

  // Per-owner (32 x 16) weight grids, flat by owner number, for evaluateWeight.
  const cellCount: number = GRID_S * GRID_P;
  const gridJoints: Int32Array = new Int32Array(ownerCount * cellCount * 4);
  const gridWeights: Float64Array = new Float64Array(ownerCount * cellCount * 4);
  const gridFilled: Uint8Array = new Uint8Array(ownerCount * cellCount);
  const fallbackVertex: Int32Array = new Int32Array(ownerCount).fill(-1);
  for (let v: number = 0; v < vertexCount; ++v) {
    const oi: number = coordinates[3 * v]!;
    const cell: number =
      oi * cellCount +
      stationCell(coordinates[3 * v + 1]!) * GRID_P +
      phaseCell(coordinates[3 * v + 2]!);
    if (gridFilled[cell] === 0) {
      gridFilled[cell] = 1;
      for (let k: number = 0; k < 4; ++k) {
        gridJoints[4 * cell + k] = boneIndices[4 * v + k]!;
        gridWeights[4 * cell + k] = weights[4 * v + k]!;
      }
    }
    if (fallbackVertex[oi] === -1) fallbackVertex[oi] = v;
  }
  const ownerIndex: Map<string, number> = new Map(
    mesh.owners.map((name: string, oi: number): [string, number] => [name, oi]),
  );

  const discardedWeightStats: Record<string, IAutoMovieHumanSkinDiscardSummary> =
    {};
  for (let oi: number = 0; oi < ownerCount; ++oi) {
    const n: number = ownerVertCount[oi]!;
    if (n === 0) continue;
    discardedWeightStats[mesh.owners[oi]!] = {
      max: ownerMaxDiscard[oi]!,
      mean: ownerSumDiscard[oi]! / n,
      vertexCount: n,
    };
  }
  lap("grids");

  const positions: number[] = Array.from(mesh.positions);
  const indices: number[] = Array.from(mesh.indices);
  const normals: number[] = computeSmoothNormals(positions, indices);
  lap("normals");
  // The mesh contract still takes one delta triple per vertex.
  const targets: IAutoMovieMeshMorphTarget[] = includeCorrectives
    ? buildHumanSkinCorrectives(positions, normals, rig, mouthOriginMetres, {
        joints: palette,
        boneIndices,
        weights,
      }).map(
        (corrective: IHumanSkinCorrective): IAutoMovieMeshMorphTarget =>
          densifyCorrective(corrective, positions.length),
      )
    : [];
  lap("correctives");

  const bodyMesh: IAutoMovieMesh = {
    positions,
    normals,
    uvs: null,
    indices,
    ...(physicalSources.length === 0
      ? {}
      : {
          physicalVertices: {
            sources: physicalSources,
            vertices: physicalVertexMap,
          },
        }),
    skin: {
      joints: palette,
      rollHelpers: rig.rollHelpers,
      boneIndices,
      weights,
      method,
    },
    ...(targets.length === 0 ? {} : { targets }),
  };

  // Independent eye globe meshes attached rigidly to leftEye / rightEye.
  const eyeMeshes: IAutoMovieHumanPreparedSkinEye[] = (
    options.eyePieces ?? []
  ).map((piece): IAutoMovieHumanPreparedSkinEye => {
    const bone: "leftEye" | "rightEye" = piece.name.endsWith(".mirror")
      ? "leftEye"
      : "rightEye";
    const eyeOrigin = rig.jointPositions.get(bone)!;
    const localPositions: number[] = new Array<number>(piece.positions.length);
    for (let v: number = 0; v < piece.positions.length; v += 3) {
      localPositions[v] = piece.positions[v]! - eyeOrigin[0];
      localPositions[v + 1] = piece.positions[v + 1]! - eyeOrigin[1];
      localPositions[v + 2] = piece.positions[v + 2]! - eyeOrigin[2];
    }
    const eyeIndices: number[] = Array.from(piece.indices);
    return {
      bone,
      name: piece.name,
      mesh: {
        positions: localPositions,
        normals: computeSmoothNormals(localPositions, eyeIndices),
        uvs: null,
        indices: eyeIndices,
        skin: null,
      },
    };
  });
  lap("eyes");

  const parts: IAutoMovieModelPart[] = [
    {
      id: "body",
      name: "body",
      geometry: { type: "mesh", mesh: bodyMesh },
      material: "human.skin",
      attachedBone: null,
      transform: null,
    },
    ...eyeMeshes.map(
      (eye: IAutoMovieHumanPreparedSkinEye): IAutoMovieModelPart => ({
        id: eye.name,
        name: eye.name,
        geometry: { type: "mesh", mesh: eye.mesh },
        material: "human.eye",
        attachedBone: eye.bone,
        transform: null,
      }),
    ),
  ];

  const model: IAutoMovieModel = {
    id: `human.skin.${revision}`,
    name: `human.skin.${revision}`,
    origin: "generated",
    asset: null,
    parts,
    skeleton: rig.skeleton,
    body: null,
    materials: [
      {
        id: "human.skin",
        name: "human.skin",
        baseColor: { r: 0.85, g: 0.72, b: 0.64, a: 1, hex: null },
        metallic: 0,
        roughness: 0.75,
        emissive: null,
        opacity: 1,
        baseColorTexture: null,
        doubleSided: false,
      },
      {
        id: "human.eye",
        name: "human.eye",
        baseColor: { r: 0.94, g: 0.94, b: 0.95, a: 1, hex: null },
        metallic: 0,
        roughness: 0.15,
        emissive: null,
        opacity: 1,
        baseColorTexture: null,
        doubleSided: false,
      },
    ],
  };

  function bindingAt(cell: number): IAutoMovieHumanSkinWeightBinding {
    return {
      joints: [
        palette[gridJoints[4 * cell]!]!,
        palette[gridJoints[4 * cell + 1]!]!,
        palette[gridJoints[4 * cell + 2]!]!,
        palette[gridJoints[4 * cell + 3]!]!,
      ],
      weights: [
        gridWeights[4 * cell]!,
        gridWeights[4 * cell + 1]!,
        gridWeights[4 * cell + 2]!,
        gridWeights[4 * cell + 3]!,
      ],
      discardedMass: 0,
    };
  }

  function evaluateWeight(
    coord: IAutoMovieHumanMaterialCoordinate,
  ): IAutoMovieHumanSkinWeightBinding {
    const oi: number | undefined = ownerIndex.get(coord.owner);
    if (oi === undefined)
      throw new Error(
        `IAutoMovieHumanPreparedSkin.evaluateWeight: unknown surface owner "${coord.owner}"`,
      );
    const base: number = oi * cellCount;
    const sIdx: number = stationCell(coord.station);
    const pIdx: number = phaseCell(coord.phase);
    let found: number = base + sIdx * GRID_P + pIdx;
    if (gridFilled[found] === 0) {
      // Spiral search to nearest populated cell in the (32 x 16) grid.
      found = -1;
      let bestDist: number = Infinity;
      for (let si: number = 0; si < GRID_S; ++si) {
        const ds: number = si - sIdx;
        for (let pi: number = 0; pi < GRID_P; ++pi) {
          if (gridFilled[base + si * GRID_P + pi] === 0) continue;
          const rawDp: number = Math.abs(pi - pIdx);
          const dp: number = Math.min(rawDp, GRID_P - rawDp);
          const d: number = ds * ds + dp * dp;
          if (d < bestDist) {
            bestDist = d;
            found = base + si * GRID_P + pi;
          }
        }
      }
    }
    if (found !== -1) return bindingAt(found);
    const v: number = fallbackVertex[oi]!;
    if (v === -1)
      return {
        joints: ["hips", "hips", "hips", "hips"],
        weights: [1, 0, 0, 0],
        discardedMass: 0,
      };
    return {
      joints: [
        palette[boneIndices[4 * v]!]!,
        palette[boneIndices[4 * v + 1]!]!,
        palette[boneIndices[4 * v + 2]!]!,
        palette[boneIndices[4 * v + 3]!]!,
      ],
      weights: [
        weights[4 * v]!,
        weights[4 * v + 1]!,
        weights[4 * v + 2]!,
        weights[4 * v + 3]!,
      ],
      discardedMass: 0,
    };
  }

  lap("model");
  const prepared: IAutoMovieHumanPreparedSkin = {
    revision,
    stages,
    skeleton: rig.skeleton,
    jointAxes: rig.jointAxes,
    restFrames: rig.restFrames,
    restBones,
    model,
    bodyMesh,
    eyeMeshes,
    coordinates,
    owners: mesh.owners,
    discardedWeightStats,
    coordinate(vertex: number): IAutoMovieHumanMaterialCoordinate {
      return {
        owner: mesh.owners[coordinates[3 * vertex]!]!,
        station: coordinates[3 * vertex + 1]!,
        phase: coordinates[3 * vertex + 2]!,
      };
    },
    evaluateWeight,
    instantiate(): IAutoMovieHumanSkinInstance {
      return createHumanSkinInstance(prepared);
    },
  };
  return prepared;
}
const GRID_S: number = 32;

const GRID_P: number = 16;

function densifyCorrective(
  corrective: IHumanSkinCorrective,
  length: number,
): IAutoMovieMeshMorphTarget {
  const positions: number[] = new Array<number>(length).fill(0);
  const normals: number[] | null =
    corrective.normals === null ? null : new Array<number>(length).fill(0);
  corrective.indices.forEach((v: number, k: number): void => {
    for (let a: number = 0; a < 3; ++a) {
      positions[3 * v + a] = corrective.positions[3 * k + a]!;
      if (normals !== null) normals[3 * v + a] = corrective.normals![3 * k + a]!;
    }
  });
  return {
    name: corrective.name,
    positions,
    normals,
    driver: corrective.driver,
  };
}
function computeSmoothNormals(
  positions: readonly number[],
  indices: readonly number[],
): number[] {
  const normals: Float64Array = new Float64Array(positions.length);
  for (let i: number = 0; i < indices.length; i += 3) {
    const ia: number = indices[i]! * 3;
    const ib: number = indices[i + 1]! * 3;
    const ic: number = indices[i + 2]! * 3;
    const abx: number = positions[ib]! - positions[ia]!;
    const aby: number = positions[ib + 1]! - positions[ia + 1]!;
    const abz: number = positions[ib + 2]! - positions[ia + 2]!;
    const acx: number = positions[ic]! - positions[ia]!;
    const acy: number = positions[ic + 1]! - positions[ia + 1]!;
    const acz: number = positions[ic + 2]! - positions[ia + 2]!;
    const nx: number = aby * acz - abz * acy;
    const ny: number = abz * acx - abx * acz;
    const nz: number = abx * acy - aby * acx;
    normals[ia] = normals[ia]! + nx;
    normals[ia + 1] = normals[ia + 1]! + ny;
    normals[ia + 2] = normals[ia + 2]! + nz;
    normals[ib] = normals[ib]! + nx;
    normals[ib + 1] = normals[ib + 1]! + ny;
    normals[ib + 2] = normals[ib + 2]! + nz;
    normals[ic] = normals[ic]! + nx;
    normals[ic + 1] = normals[ic + 1]! + ny;
    normals[ic + 2] = normals[ic + 2]! + nz;
  }
  const out: number[] = new Array<number>(positions.length);
  for (let v: number = 0; v < positions.length; v += 3) {
    const nx: number = normals[v]!;
    const ny: number = normals[v + 1]!;
    const nz: number = normals[v + 2]!;
    const len: number = Math.hypot(nx, ny, nz);
    if (len > 1e-12) {
      out[v] = nx / len;
      out[v + 1] = ny / len;
      out[v + 2] = nz / len;
    } else {
      out[v] = 0;
      out[v + 1] = 1;
      out[v + 2] = 0;
    }
  }
  return out;
}

function phaseCell(phase: number): number {
  const twoPi: number = 2 * Math.PI;
  const wrapped: number = ((phase % twoPi) + twoPi) % twoPi;
  return Math.min(GRID_P - 1, Math.floor((wrapped / twoPi) * GRID_P));
}

function stationCell(s: number): number {
  const clamped: number = s <= 0 ? 0 : s >= 1 ? 1 : s;
  return Math.min(GRID_S - 1, Math.floor(clamped * GRID_S));
}
