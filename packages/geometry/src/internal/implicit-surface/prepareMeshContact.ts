import type {
  AutoMovieHumanoidBone,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieMesh,
  IAutoMovieMeshContact,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";
import type { IPostStrainMorph } from "../skinning/IPostStrainMorph";
import type { IPreparedSkinStrain } from "../skinning/IPreparedSkinStrain";
import type { ISkinMiss } from "../skinning/ISkinMiss";
import { prepareSkinEvaluation } from "../skinning/prepareSkinEvaluation";
import { prepareSkinMeshInto } from "../skinning/prepareSkinMeshInto";
import { prepareSkinNormalSupport } from "../skinning/prepareSkinNormalSupport";
import { prepareSkinOffsets } from "../skinning/prepareSkinOffsets";
import { prepareSkinStrain } from "../skinning/prepareSkinStrain";
import { pressFlatShift } from "../skinning/pressFlatShift";
import type { IImplicitProjector } from "./IImplicitProjector";
import type { IImplicitRegionIndex } from "./IImplicitRegionIndex";
import type { IPreparedImplicitContact } from "./IPreparedImplicitContact";
import { prepareImplicitRegions } from "./prepareImplicitRegions";

/**
 * Reconstruct a skinned surface and resolve contact when requested.
 *
 * The draw needs a sparse rest displacement obtained through the inverse
 * of the skinning map. A full CPU reader keeps the resulting coordinates
 * directly. Both resolve the post-strain expression before contact.
 *
 * Skinning is affine in the rest position for fixed weights, so skinning the
 * rest positions plus the displacement lands each moved vertex exactly on its
 * projection.
 *
 * @returns Shared model data. Contact alone skins overlapping regions.
 *   Strain uses driven targets. Contact and normals use the resulting
 *   surface plus the remaining expression displacement.
 */
export function prepareMeshContact(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  helpers?: readonly IAutoMovieHelperBone[],
  options?: {
    /**
     * Shared mesh index reused across preparations over the same mesh; every
     * query is a pure function of the mesh, so results are bit-identical.
     */
    index?: IImplicitRegionIndex;
    /**
     * Skip scattering morph targets into the per-region pieces. Only valid
     * when every driven morph weight is exactly zero through the poses this
     * contact evaluates — the morph contribution is then identically zero
     * either way (`prepareMorphedPositionsBuffer` skips zero weights), so
     * the restriction stays bit-exact.
     */
    skipTargets?: boolean;
  },
): AutoMovieGeometryImplicitSkinning.IMeshContact {
  const empty: AutoMovieGeometryImplicitSkinning.IDisplacement = {
    regions: 0,
    vertices: new Int32Array(0),
    positions: new Float64Array(0),
    shifts: new Float64Array(0),
  };
  const contact: IAutoMovieMeshContact | undefined = mesh.contact;
  const strain: ReturnType<typeof prepareSkinStrain> | undefined =
    mesh.skin?.strain === undefined ? undefined : prepareSkinStrain(mesh);
  if (contact === undefined && strain === undefined)
    throw new Error("Mesh contact needs a mesh with contact or strain.");
  if (mesh.skin === null) throw new Error("Mesh contact needs a skinned mesh.");
  const carriers: number[] = (contact?.carriers ?? []).map(
    (bone: AutoMovieHumanoidBone): number => {
      const index: number = rest.findIndex(
        (b: IAutoMovieResolvedBone): boolean => b.bone === bone,
      );
      if (index < 0)
        throw new Error(`Mesh contact's carrier ${bone} is not a rest bone.`);
      return index;
    },
  );
  const prepared: IPreparedImplicitContact | undefined =
    contact === undefined
      ? undefined
      : prepareImplicitRegions(
          {
            regions: contact.regions,
            carriers,
            restBones: rest,
            restPositions: mesh.positions,
            vertexRegions: contact.vertexRegions,
            pairs: contact.pairs,
            clearance: contact.clearance,
            indices: mesh.indices,
            restNormals: mesh.normals,
          },
          options?.index,
        );
  const membersByRegion: readonly Int32Array[] = prepared?.members ?? [];
  let pieceOf: ((r: number) => IAutoMovieMesh | null) | undefined;
  let size: number | undefined;
  return { instantiate, instantiatePositions };

  /** One pose's expression residual, separate from the driven surface. */
  function prepareResidual(): (
    driven?: readonly (number | undefined)[],
    resolved?: readonly (number | undefined)[],
  ) => IPostStrainMorph | undefined {
    let result: IPostStrainMorph | undefined;
    const weights: number[] = [];
    return (driven, resolved): IPostStrainMorph | undefined => {
      if (!resolved || resolved === driven) return undefined;
      let active: boolean = false;
      for (let i: number = 0; i < (mesh.targets?.length ?? 0); ++i) {
        weights[i] = (resolved[i] ?? 0) - (driven?.[i] ?? 0);
        if (weights[i] !== 0) active = true;
      }
      if (!active) return undefined;
      result ??= { weights, vectors: new Float64Array(mesh.positions.length) };
      return result;
    };
  }

  /** What a pose's correctives add to the rest shape, nothing without them. */
  function prepareOffsets(): (
    posed: readonly IAutoMovieResolvedBone[],
    helperPoses?: readonly IAutoMovieHelperPose[],
  ) => Float64Array | undefined {
    let correct: ReturnType<typeof prepareSkinOffsets> | undefined;
    return (posed, helperPoses): Float64Array | undefined =>
      mesh.skin!.correctives === undefined
        ? undefined
        : (correct ??= prepareSkinOffsets(mesh, rest, helpers))(
            posed,
            helperPoses,
          );
  }

  function applyProjection(
    projector: IImplicitProjector,
    positions: Float64Array,
    refine?: AutoMovieGeometryImplicitSkinning.RefineProjection,
  ): void {
    const projection: AutoMovieGeometryImplicitSkinning.IProjection =
      projector.project(positions);
    const { vertices, shifts }: AutoMovieGeometryImplicitSkinning.IProjection =
      refine ? refine(positions, projection) : projection;
    for (let i: number = 0; i < vertices.length; ++i)
      for (let k: number = 0; k < 3; ++k) {
        const offset: number = 3 * vertices[i]! + k;
        positions[offset] = positions[offset]! + shifts[3 * i + k]!;
      }
  }

  // Like ozz-animation 744eb9d9 SkinningJob::Run, select the output
  // domain up front. A caller reading points needs no inverse transform.
  function instantiatePositions(): AutoMovieGeometryImplicitSkinning.IMeshPlacement {
    const projector: IImplicitProjector | undefined = prepared?.instantiate();
    const reconstruct: ReturnType<IPreparedSkinStrain["instantiate"]> | undefined =
      strain?.instantiate();
    let placeCache: ReturnType<typeof prepareSkinEvaluation> | undefined;
    const place = (
      posed: readonly IAutoMovieResolvedBone[],
      helperPoses?: readonly IAutoMovieHelperPose[],
      extra?: IPostStrainMorph,
      offsets?: Float64Array,
    ): ReturnType<ReturnType<typeof prepareSkinEvaluation>> => {
      if (placeCache === undefined)
        placeCache = prepareSkinEvaluation(mesh, rest, helpers);
      return placeCache(posed, helperPoses, extra, offsets);
    };
    const offsetsOf: ReturnType<typeof prepareOffsets> = prepareOffsets();
    const residual: ReturnType<typeof prepareResidual> | undefined =
      reconstruct && prepareResidual();
    const length: number = mesh.positions.length;
    return { skin, project };

    function skin(
      posed: readonly IAutoMovieResolvedBone[],
      positions: Float64Array,
      weights?: readonly (number | undefined)[],
      helperPoses?: readonly IAutoMovieHelperPose[],
    ): void {
      if (positions.length !== length)
        throw new RangeError("Expected one position per mesh vertex.");
      place(posed, helperPoses)(undefined, undefined, positions, weights);
    }

    function project(
      posed: readonly IAutoMovieResolvedBone[],
      positions: Float64Array,
      driven?: readonly (number | undefined)[],
      helperPoses?: readonly IAutoMovieHelperPose[],
      resolved: readonly (number | undefined)[] | undefined = driven,
      jacobians?: Float64Array,
    ): ISkinMiss | undefined {
      let missed: ISkinMiss | undefined;
      if (
        positions.length !== length ||
        (jacobians &&
        jacobians.length !== 3 * length)
      )
        throw new RangeError("Expected one position and, if requested, one Jacobian per mesh vertex.");
      const extra: IPostStrainMorph | undefined = residual?.(driven, resolved);
      const offsets: Float64Array | undefined =
        reconstruct && offsetsOf(posed, helperPoses);
      const evaluate: ReturnType<typeof place> = place(
        posed,
        helperPoses,
        extra,
        offsets,
      );
      if (reconstruct === undefined)
        evaluate(undefined, jacobians, positions, resolved);
      else {
        missed = reconstruct(
          positions,
          (
            vertices: Int32Array,
            matrices: Float64Array,
            slots: Int32Array,
          ): void => {
            if (jacobians === undefined) {
              evaluate(undefined, matrices, positions, driven, undefined, undefined, slots);
              return;
            }
            evaluate(undefined, jacobians, positions, driven);
            for (let i: number = 0; i < vertices.length; ++i) {
              const source: number = 9 * vertices[i]!;
              for (let k: number = 0; k < 9; ++k)
                matrices[9 * i + k] = jacobians[source + k]!;
            }
          },
          offsets,
        );
        if (extra)
          for (let k: number = 0; k < length; ++k)
            positions[k] = positions[k]! + extra.vectors[k]!;
      }
      if (projector && projector.place(posed))
        applyProjection(projector, positions);
      return missed;
    }
  }

  function instantiate(): AutoMovieGeometryImplicitSkinning.IProjectMeshContact {
    const projector: IImplicitProjector | undefined = prepared?.instantiate();
    const reconstruct: ReturnType<IPreparedSkinStrain["instantiate"]> | undefined =
      strain?.instantiate();
    // The full skin evaluation is only invoked through the reconstruct branch
    // or the inverse-skinning path of a displacement, so a contact that never
    // touches never pays its preparation.
    let placeCache: ReturnType<typeof prepareSkinEvaluation> | undefined;
    function placeOf(): ReturnType<typeof prepareSkinEvaluation> {
      if (placeCache === undefined)
        placeCache = prepareSkinEvaluation(mesh, rest, helpers);
      return placeCache;
    }
    // A region that no pose touches is never cut out of the mesh.
    const skins: (ReturnType<typeof prepareSkinMeshInto> | null)[] = [];
    function skinOf(r: number): ReturnType<typeof prepareSkinMeshInto> | null {
      const known: ReturnType<typeof prepareSkinMeshInto> | null | undefined = skins[r];
      if (known !== undefined) return known;
      pieceOf ??=
        restrictRegions(mesh, contact!, membersByRegion, options?.skipTargets ?? false);
      const piece: IAutoMovieMesh | null = pieceOf(r);
      return (skins[r] =
        piece === null ? null : prepareSkinMeshInto(piece, rest, helpers));
    }
    if (reconstruct === undefined)
      size ??= membersByRegion.reduce(
        (max: number, list: Int32Array): number => Math.max(max, list.length), 0,
      );
    const local: Float64Array = new Float64Array(
      reconstruct === undefined ? 3 * size! : mesh.positions.length,
    );
    const union: Int32Array | undefined =
      reconstruct === undefined || !projector
        ? undefined
        : new Int32Array(mesh.positions.length / 3);
    // The full-length posed surface is only read once contact touches (or the
    // strain reconstruction runs), so a pose stream that never invades never
    // allocates it.
    let positionsBuffer: Float64Array | undefined;
    function positionsOf(): Float64Array {
      if (positionsBuffer === undefined)
        positionsBuffer = new Float64Array(mesh.positions.length);
      return positionsBuffer;
    }
    const offsetsOf: ReturnType<typeof prepareOffsets> = prepareOffsets();
    // The pose's corrective offsets, gathered for one region at a time.
    let shared: Float64Array | undefined;
    let matrices: Float64Array = new Float64Array(0);
    let derivatives: Float64Array | undefined;
    let slots: Int32Array | undefined;
    let rotationBuffer: Float64Array | undefined;
    let extraRotations: Float64Array | undefined;
    let support: ReturnType<typeof prepareSkinNormalSupport> | undefined;
    const extra: ReturnType<typeof prepareResidual> | undefined =
      reconstruct && prepareResidual();
    return (
      posed: readonly IAutoMovieResolvedBone[],
      driven?: readonly (number | undefined)[],
      helperPoses?: readonly IAutoMovieHelperPose[],
      normals?: Float64Array,
      readResolved?: () => readonly (number | undefined)[],
      corrected?: Float64Array,
      refine?: AutoMovieGeometryImplicitSkinning.RefineProjection,
    ): AutoMovieGeometryImplicitSkinning.IDisplacement => {
      const touching: boolean = projector?.place(posed) ?? false;
      const regions: number = touching ? projector!.needed.length : 0;
      let evaluate:
        | ReturnType<ReturnType<typeof prepareSkinEvaluation>>
        | undefined;
      let rotations: Float64Array | undefined;
      let selected: Int32Array;
      let missed: ISkinMiss | undefined;
      let extraCount: number = 0;
      const output: Float64Array | undefined =
        strain === undefined || mesh.normals === null ? undefined : normals;
      const resolved: readonly (number | undefined)[] | undefined =
        (touching || output) && readResolved ? readResolved() : driven;
      const residual: IPostStrainMorph | undefined = extra?.(driven, resolved);
      if (reconstruct !== undefined) {
        const positions: Float64Array = positionsOf();
        const moved: Float64Array | undefined =
          corrected ?? offsetsOf(posed, helperPoses);
        evaluate = placeOf()(posed, helperPoses, residual, moved);
        missed = reconstruct(
          positions,
          (
            vertices: Int32Array,
            out: Float64Array,
            offsets: Int32Array,
          ): void => {
            selected = vertices;
            if (touching && union !== undefined) {
              union.set(vertices);
              let count: number = vertices.length;
              for (const r of projector!.needed)
                for (const v of membersByRegion[r]!)
                  if (offsets[v] === -1) union[count++] = v;
              selected = union.subarray(0, count);
            }
            local.fill(0);
            if (
              output && mesh.skin!.method === "dual-quaternion" && helpers?.length
            )
              rotations = rotationBuffer ??= new Float64Array(out.length);
            evaluate!(selected, out, local, driven, rotations);
            positions.set(local);
            derivatives = out;
            slots = offsets;
          },
          moved,
        );
        // Add the same posed expression to both surfaces. Only the strain
        // and contact correction belongs in the returned sparse target.
        if (residual)
          for (const v of selected!)
            for (let d: number = 0; d < 3; ++d) {
              const k: number = 3 * v + d;
              const delta: number = residual.vectors[k]!;
              positions[k] = positions[k]! + delta;
              local[k] = local[k]! + delta;
            }
        if (touching) applyProjection(projector!, positions, refine);
        // A vertex may have moved in both projections. Invert its total once.
        const displaced: number[] = [];
        for (let i: number = 0; i < positions.length; i += 3)
          if (
            positions[i] !== local[i] ||
            positions[i + 1] !== local[i + 1] ||
            positions[i + 2] !== local[i + 2]
          )
            displaced.push(i / 3);
        if (!displaced.length)
          return { ...empty, regions, ...(missed && { missed }) };
        const affected: Int32Array | undefined = output
          ? (support ??= prepareSkinNormalSupport(strain!.vertex, strain!.faces))(
              displaced,
              selected!,
              slots!,
              readBoundary,
              positions,
              output,
            )
          : undefined;
        const delta: Float64Array = new Float64Array(3 * displaced.length);
        for (let i: number = 0; i < displaced.length; ++i)
          for (let d: number = 0; d < 3; ++d) {
            const k: number = 3 * displaced[i]! + d;
            delta[3 * i + d] = positions[k]! - local[k]!;
          }
        return invert(Int32Array.from(displaced), delta, affected);
      }
      if (!touching || projector === undefined) return empty;
      const positions: Float64Array = positionsOf();
      const offsets: Float64Array | undefined =
        corrected ?? offsetsOf(posed, helperPoses);
      for (const r of projector.needed) {
        const skin: ReturnType<typeof prepareSkinMeshInto> | null = skinOf(r);
        if (skin === null) continue;
        const members: Int32Array = membersByRegion[r]!;
        if (offsets !== undefined) {
          shared ??= new Float64Array(local.length);
          for (let i: number = 0; i < members.length; ++i)
            for (let k: number = 0; k < 3; ++k)
              shared[3 * i + k] = offsets[3 * members[i]! + k]!;
        }
        skin(posed, local, resolved, helperPoses, undefined, shared);
        for (let i: number = 0; i < members.length; ++i) {
          const at: number = 3 * members[i]!;
          positions[at] = local[3 * i]!;
          positions[at + 1] = local[3 * i + 1]!;
          positions[at + 2] = local[3 * i + 2]!;
        }
      }
      const projection = projector.project(positions);
      const { vertices, shifts } = refine
        ? refine(positions, projection)
        : projection;
      return invert(vertices, shifts);

      // Additional boundary points follow the same posed transforms.
      // Their prefix needs inverse skinning, the rest only a position.
      function readBoundary(
        vertices: Int32Array,
        count: number,
        needed: Uint8Array,
      ): void {
        extraCount = count;
        const boundaryPositions: Float64Array = positionsOf();
        if (matrices.length < 9 * count) matrices = new Float64Array(9 * count);
        if (rotations && (!extraRotations || extraRotations.length < 9 * count))
          extraRotations = new Float64Array(9 * count);
        evaluate!(
          vertices,
          matrices.subarray(0, 9 * count),
          boundaryPositions,
          driven,
          rotations ? extraRotations!.subarray(0, 9 * count) : undefined,
          needed,
        );
        if (residual)
          for (const vertex of vertices) {
            if (!needed[vertex]) continue;
            for (let d: number = 0; d < 3; ++d) {
              const index: number = 3 * vertex + d;
              boundaryPositions[index] =
                boundaryPositions[index]! + residual.vectors[index]!;
            }
          }
      }

      function invert(
        vertices: Int32Array,
        shifts: Float64Array,
        normalVertices?: Int32Array,
      ): AutoMovieGeometryImplicitSkinning.IDisplacement {
        if (vertices.length === 0) return { ...empty, regions };
        if (!output) {
          const missing: Int32Array = slots === undefined
            ? vertices
            : vertices.filter(
                (vertex: number): boolean => slots![vertex] === -1,
              );
          extraCount = missing.length;
          if (matrices.length < 9 * extraCount)
            matrices = new Float64Array(9 * extraCount);
          if (extraCount)
            (evaluate ?? placeOf()(posed, helperPoses))(missing, matrices);
        }
        const displacements: Float64Array = new Float64Array(shifts.length);
        // Source indices increase. Read the canonical normal of every
        // attribute copy before overwriting its first occurrence.
        let next: number = extraCount;
        let moving: number = vertices.length - 1;
        let flat: number = 0;
        const affected: Int32Array = normalVertices ?? vertices;
        for (let at: number = affected.length - 1; at >= 0; --at) {
          const v: number = affected[at]!;
          const slot: number = slots?.[v] ?? -1;
          const source: number = output ? strain!.vertex[v]! : v;
          const base: number = slot === -1 ? 9 * --next : slot;
          const met: boolean = solve(
            slot === -1 ? matrices : derivatives!,
            base,
            shifts,
            v === vertices[moving] ? 3 * moving-- : -1,
            displacements,
            v,
            source,
            output,
            slot === -1 && rotations ? extraRotations : rotations,
          );
          if (!met) ++flat;
        }
        if (output && resolved)
          mesh.targets?.forEach((
            target: IAutoMovieMeshMorphTarget,
            i: number,
          ): void => {
            const gain: number = resolved[i] ?? 0;
            if (!gain || target.normals === null) return;
            for (let k: number = 0; k < target.normals.length; k += 3) {
              const p: number = 3 * (target.indices?.[k / 3] ?? k / 3);
              for (let d: number = 0; d < 3; ++d)
                output[p + d] = output[p + d]! - gain * target.normals[k + d]!;
            }
          });
        return {
          regions,
          vertices,
          positions: displacements,
          shifts,
          normalVertices,
          ...(flat > 0 ? { missed: { ...(missed ?? { load: 0, stretched: false, leaned: false }), flat } } : missed && { missed }),
        };
      }
    };
  }

  /**
   * Cut regions out of the mesh, each when it is first asked for. Every target is
   * scattered once, preserving its resolved weight index.
   */
  function restrictRegions(
    mesh: IAutoMovieMesh,
    contact: IAutoMovieMeshContact,
    members: readonly Int32Array[],
    skipTargets: boolean,
  ): (r: number) => IAutoMovieMesh | null {
    const skin: IAutoMovieMeshSkin = mesh.skin!;
    const stride: number = skin.influences ?? 4;
    const pieces: (IAutoMovieMesh | null | undefined)[] = [];
    let scattered: IAutoMovieMeshMorphTarget[][] | undefined;
    return (r: number): IAutoMovieMesh | null => {
      const known: IAutoMovieMesh | null | undefined = pieces[r];
      if (known !== undefined) return known;
      const list: Int32Array = members[r]!;
      if (list.length === 0) return (pieces[r] = null);
      const positions: number[] = [];
      const boneIndices: number[] = [];
      const weights: number[] = [];
      for (const v of list) {
        for (let k: number = 0; k < 3; ++k)
          positions.push(mesh.positions[3 * v + k]!);
        for (let k: number = 0; k < stride; ++k) {
          boneIndices.push(skin.boneIndices[stride * v + k]!);
          weights.push(skin.weights[stride * v + k]!);
        }
      }
      return (pieces[r] = {
        positions,
        normals: null,
        indices: null,
        uvs: null,
        // The call hands each piece its share of the offsets.
        skin: { ...skin, boneIndices, weights, correctives: undefined },
        targets: (scattered ??= scatter())[r]!,
      });
    };

    function scatter(): IAutoMovieMeshMorphTarget[][] {
      const out: IAutoMovieMeshMorphTarget[][] = members.map(
        (): IAutoMovieMeshMorphTarget[] => [],
      );
      if (skipTargets || !mesh.targets?.length) return out;
      const local: Int32Array = new Int32Array(contact.vertexRegions.length).fill(
        -1,
      );
      for (const list of members)
        for (let i: number = 0; i < list.length; ++i) local[list[i]!] = i;
      for (const target of mesh.targets) {
        const shares: { indices: number[]; positions: number[] }[] =
          members.map(() => ({ indices: [], positions: [] }));
        for (let k: number = 0; k < target.positions.length; k += 3) {
          const v: number = target.indices?.[k / 3] ?? k / 3;
          if (local[v] === -1) continue;
          const { indices, positions } = shares[contact.vertexRegions[v]!]!;
          indices.push(local[v]!);
          positions.push(
            target.positions[k]!,
            target.positions[k + 1]!,
            target.positions[k + 2]!,
          );
        }
        shares.forEach((share, r: number): void => {
          out[r]!.push({ name: target.name, ...share, normals: null });
        });
      }
      return out;
    }
  }

  /**
   * Solve the 3 x 3 system at `m[base]` for `b[at]` by Cramer's rule.
   *
   * @returns Whether the system has a solution. The nearest one is written without it.
   */
  function solve(
    m: Float64Array,
    base: number,
    b: Float64Array,
    at: number,
    out: Float64Array,
    vertex: number,
    source: number,
    normals: Float64Array | undefined,
    rotations: Float64Array | undefined,
  ): boolean {
    const a00: number = m[base]!;
    const a01: number = m[base + 1]!;
    const a02: number = m[base + 2]!;
    const a10: number = m[base + 3]!;
    const a11: number = m[base + 4]!;
    const a12: number = m[base + 5]!;
    const a20: number = m[base + 6]!;
    const a21: number = m[base + 7]!;
    const a22: number = m[base + 8]!;
    const c00: number = a11 * a22 - a12 * a21;
    const c01: number = a12 * a20 - a10 * a22;
    const c02: number = a10 * a21 - a11 * a20;
    const determinant: number = a00 * c00 + a01 * c01 + a02 * c02;
    const met: boolean = determinant !== 0 ||
      at < 0 ||
      pressFlatShift(m, base, b[at]!, b[at + 1]!, b[at + 2]!, out, at);
    const c10: number = a02 * a21 - a01 * a22;
    const c11: number = a00 * a22 - a02 * a20;
    const c12: number = a01 * a20 - a00 * a21;
    const c20: number = a01 * a12 - a02 * a11;
    const c21: number = a02 * a10 - a00 * a12;
    const c22: number = a00 * a11 - a01 * a10;
    if (at >= 0 && determinant !== 0) {
      const x: number = b[at]!;
      const y: number = b[at + 1]!;
      const z: number = b[at + 2]!;
      out[at] = (c00 * x + c10 * y + c20 * z) / determinant;
      out[at + 1] = (c01 * x + c11 * y + c21 * z) / determinant;
      out[at + 2] = (c02 * x + c12 * y + c22 * z) / determinant;
    }
    if (!normals) return met;
    const i: number = 3 * source;
    const j: number = 3 * vertex;
    const nx: number = normals[i]!;
    const ny: number = normals[i + 1]!;
    const nz: number = normals[i + 2]!;
    if (!nx && !ny && !nz) {
      for (let d: number = 0; d < 3; ++d)
        normals[j + d] = mesh.normals![j + d]!;
      return met;
    }
    // Undo the direction transform used by the shader. Linear skinning
    // uses the blended matrix. Dual quaternions use only its rotation.
    let u: number;
    let v: number;
    let w: number;
    if (rotations) {
      u =
        rotations[base]! * nx + rotations[base +
        3]! * ny + rotations[base +
        6]! * nz;
      v =
        rotations[base +
        1]! * nx + rotations[base +
        4]! * ny + rotations[base +
        7]! * nz;
      w =
        rotations[base +
        2]! * nx + rotations[base +
        5]! * ny + rotations[base +
        8]! * nz;
    } else if (determinant === 0) {
      // Flat skin has no normal to undo. Any that lies nearest does.
      const nearest: Float64Array = new Float64Array(3);
      pressFlatShift(m, base, nx, ny, nz, nearest, 0);
      const none: boolean = nearest.every(
        (value: number): boolean => value === 0,
      );
      u = none ? mesh.normals![j]! : nearest[0]!;
      v = none ? mesh.normals![j + 1]! : nearest[1]!;
      w = none ? mesh.normals![j + 2]! : nearest[2]!;
    } else {
      u = (c00 * nx + c10 * ny + c20 * nz) / determinant;
      v = (c01 * nx + c11 * ny + c21 * nz) / determinant;
      w = (c02 * nx + c12 * ny + c22 * nz) / determinant;
    }
    const unit: number = 1 / Math.hypot(u, v, w);
    normals[j] = unit * u;
    normals[j + 1] = unit * v;
    normals[j + 2] = unit * w;
    return met;
  }
}
