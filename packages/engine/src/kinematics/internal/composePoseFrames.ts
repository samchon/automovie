import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readRotatedVector } from "../../math/internal/readRotatedVector";

/*
 * The tables and the record view of prepareComposePoseFrames.
 */
export namespace composePoseFrames {
  /*
   * One rooted rig as numeric rows in depth-first pre-order: every bone is
   * followed by its whole subtree before its next sibling, so the rows are
   * parent first and each subtree is one contiguous interval (the nested set
   * of Godot's `Skeleton3D::_update_bone_nested_set`, scene/3d/skeleton_3d.cpp,
   * MIT).
   */
  export interface ITables extends ICompositionTables {
    /*
     * Each bone's subtree span: the bone at row r and its descendants are
     * exactly the rows [r, r + spans[r]).
     */
    spans: Int32Array;
  }

  /** Static inputs to the parent-first composition pass. */
  export interface ICompositionTables {
    /*
     * The count of rooted bones.
     */
    count: number;

    /*
     * Each bone's name, as its public record carries it.
     */
    names: readonly AutoMovieHumanoidBone[];

    /*
     * Each bone's parent row, -1 for a bone without one.
     */
    parents: Int32Array;

    /*
     * Each bone's rest rotation in its parent's frame, four numbers a bone (x,
     * y, z, w).
     */
    rests: Float64Array;

    /*
     * Each bone's rest offset in its parent's frame, metres, three numbers a
     * bone.
     */
    offsets: Float64Array;
  }

  /** A bound ancestor closure and the compact slot of each selected rig row. */
  export interface ISelection {
    tables: ICompositionTables;
    slots: Int32Array;
  }

  /*
   * The frames of one composed pose, in the rig's row order.
   */
  export interface IFrames {
    /*
     * Each bone's local rotation, rest times articulation, four numbers a bone.
     */
    local: Float64Array;

    /*
     * Each bone's world rotation, four numbers a bone.
     */
    rotation: Float64Array;

    /*
     * Each bone's world position, model metres, three numbers a bone.
     */
    position: Float64Array;
  }

  /*
   * What a rig's node gives its row: the name, the parent's row and the rest
   * transform's rotation and translation.
   */
  export interface INode {
    /*
     * The bone's name.
     */
    name: AutoMovieHumanoidBone;

    /*
     * The parent's row, -1 for none.
     */
    parent: number;

    /*
     * The count of rows of this bone's subtree, itself included.
     */
    span: number;

    /*
     * The rest translation in the parent's frame, metres.
     */
    translation: IAutoMovieVector3;

    /*
     * The rest rotation in the parent's frame.
     */
    rotation: IAutoMovieQuaternion;
  }

  /*
   * A rig's tables, built from its nodes in depth-first pre-order.
   */
  export function tables(nodes: readonly INode[]): ITables {
    const count: number = nodes.length;
    const built: ITables = {
      count,
      names: nodes.map((node: INode): AutoMovieHumanoidBone => node.name),
      parents: new Int32Array(count),
      spans: new Int32Array(count),
      rests: new Float64Array(4 * count),
      offsets: new Float64Array(3 * count),
    };
    for (let index: number = 0; index < count; ++index) {
      const node: INode = nodes[index]!;
      built.parents[index] = node.parent;
      built.spans[index] = node.span;
      built.rests[4 * index] = node.rotation.x;
      built.rests[4 * index + 1] = node.rotation.y;
      built.rests[4 * index + 2] = node.rotation.z;
      built.rests[4 * index + 3] = node.rotation.w;
      built.offsets[3 * index] = node.translation.x;
      built.offsets[3 * index + 1] = node.translation.y;
      built.offsets[3 * index + 2] = node.translation.z;
    }
    return built;
  }

  /** Bind an ancestor closure to consecutive frame and articulation slots. */
  export function select(
    source: ICompositionTables,
    rows: readonly number[],
  ): ISelection {
    const count: number = rows.length;
    const slots: Int32Array = new Int32Array(source.count);
    const tables: ICompositionTables = {
      count,
      names: rows.map(
        (row: number): AutoMovieHumanoidBone => source.names[row]!,
      ),
      parents: new Int32Array(count),
      rests: new Float64Array(4 * count),
      offsets: new Float64Array(3 * count),
    };
    for (let slot: number = 0; slot < count; ++slot) {
      const row: number = rows[slot]!;
      slots[row] = slot;
      const parent: number = source.parents[row]!;
      tables.parents[slot] = parent < 0 ? -1 : slots[parent]!;
      for (let axis: number = 0; axis < 4; ++axis)
        tables.rests[4 * slot + axis] = source.rests[4 * row + axis]!;
      for (let axis: number = 0; axis < 3; ++axis)
        tables.offsets[3 * slot + axis] = source.offsets[3 * row + axis]!;
    }
    return { tables, slots };
  }

  /** Allocate privately owned numeric frames for the composed rows. */
  export function frames(count: number): IFrames {
    return {
      local: new Float64Array(4 * count),
      rotation: new Float64Array(4 * count),
      position: new Float64Array(3 * count),
    };
  }

  /*
   * The articulations of a rig at rest: the identity for every bone.
   */
  export function identities(count: number): Float64Array {
    const rows: Float64Array = new Float64Array(4 * count);
    for (let index: number = 0; index < count; ++index) rows[4 * index + 3] = 1;
    return rows;
  }

  /*
   * Prepare a rig's names for one composed bone as a fresh public record, no
   * value of which aliases the frames or another record.
   */
  export function prepareBone(
    names: readonly AutoMovieHumanoidBone[],
  ): (frames: IFrames, index: number) => IAutoMovieResolvedBone {
    return (frames: IFrames, index: number): IAutoMovieResolvedBone => {
      const q: number = 4 * index;
      const v: number = 3 * index;
      return {
        bone: names[index]!,
        localRotation: {
          x: frames.local[q]!,
          y: frames.local[q + 1]!,
          z: frames.local[q + 2]!,
          w: frames.local[q + 3]!,
        },
        worldRotation: {
          x: frames.rotation[q]!,
          y: frames.rotation[q + 1]!,
          z: frames.rotation[q + 2]!,
          w: frames.rotation[q + 3]!,
        },
        worldPosition: {
          x: frames.position[v]!,
          y: frames.position[v + 1]!,
          z: frames.position[v + 2]!,
        },
      };
    };
  }

  /*
   * Prepare one rooted rig for the composition of every bone's frame from its
   * articulations, on numeric tables: one parent-first pass with no name lookup and no
   * record made.
   *
   * A bone's local rotation is its rest rotation times its articulation; its
   * world rotation is its parent's world rotation times that; and its world
   * position is its parent's world position plus the parent-rotated rest offset.
   * A bone with no parent stands under the given root. The rows are in depth-first
   * pre-order, which is parent first, so a parent's frame is complete when its
   * child reads it, and a bone's subtree is the contiguous rows its span names
   * (`ITables.spans`). Scale is not read.
   * Nothing is admitted or normalized: the articulations and the root are what an
   * admission wrote, and a component that is not a number propagates as
   * arithmetic gives it.
   *
   * The expressions are those of `Quaternion.multiply`, `Quaternion.rotateVector`
   * and `Vector3.add`, in their grouping, so a frame has the components the
   * record forms of the same operands give.
   * Parameter tables: The rig's rows (`composePoseFrames.tables`).
   * Parameter indices: Optional parent-first row selection. Each parent must
   * have been composed earlier in the selection or already be in the output.
   * Every row when absent.
   * Parameter output: Optional private frame buffers for repeated fills. Rows
   * outside the selection retain their values.
   * Returns: A reader of the pose's frames from each bone's rest-relative
   * articulation, four numbers a bone (x, y, z, w) in the rig's row order, the
   * rotation the rootless bones stand under, their origin in model metres,
   * and an optional call-owned frame buffer that takes precedence over `output`.
   */
  export function prepareComposePoseFrames(
    tables: ICompositionTables,
    indices?: readonly number[],
    output?: IFrames,
  ): (
    articulations: Float64Array,
    rootRotation: IAutoMovieQuaternion,
    rootTranslation: IAutoMovieVector3,
    into?: IFrames,
  ) => composePoseFrames.IFrames {
    const parents: Int32Array = tables.parents;
    const rests: Float64Array = tables.rests;
    const offsets: Float64Array = tables.offsets;
    return (
      articulations: Float64Array,
      rootRotation: IAutoMovieQuaternion,
      rootTranslation: IAutoMovieVector3,
      into?: IFrames,
    ): composePoseFrames.IFrames => {
      const work: IFrames = into ?? output ?? frames(tables.count);
      const { local, rotation: world, position: place }: IFrames = work;
      const rootX: number = rootRotation.x;
      const rootY: number = rootRotation.y;
      const rootZ: number = rootRotation.z;
      const rootW: number = rootRotation.w;
      const originX: number = rootTranslation.x;
      const originY: number = rootTranslation.y;
      const originZ: number = rootTranslation.z;
      const count: number = indices?.length ?? tables.count;
      for (let ordinal: number = 0; ordinal < count; ++ordinal) {
        const index: number = indices === undefined
          ? ordinal
          : indices[ordinal]!;
        const q: number = 4 * index;
        const v: number = 3 * index;

        // local = rest x articulation
        const ax: number = rests[q]!;
        const ay: number = rests[q + 1]!;
        const az: number = rests[q + 2]!;
        const aw: number = rests[q + 3]!;
        const bx: number = articulations[q]!;
        const by: number = articulations[q + 1]!;
        const bz: number = articulations[q + 2]!;
        const bw: number = articulations[q + 3]!;
        const lx: number = aw * bx + ax * bw + ay * bz - az * by;
        const ly: number = aw * by - ax * bz + ay * bw + az * bx;
        const lz: number = aw * bz + ax * by - ay * bx + az * bw;
        const lw: number = aw * bw - ax * bx - ay * by - az * bz;
        local[q] = lx;
        local[q + 1] = ly;
        local[q + 2] = lz;
        local[q + 3] = lw;

        // The parent's frame, or the root for a bone without one.
        const parent: number = parents[index]!;
        let px: number = rootX;
        let py: number = rootY;
        let pz: number = rootZ;
        let pw: number = rootW;
        let ox: number = originX;
        let oy: number = originY;
        let oz: number = originZ;
        if (parent >= 0) {
          const pq: number = 4 * parent;
          const pv: number = 3 * parent;
          px = world[pq]!;
          py = world[pq + 1]!;
          pz = world[pq + 2]!;
          pw = world[pq + 3]!;
          ox = place[pv]!;
          oy = place[pv + 1]!;
          oz = place[pv + 2]!;
        }

        // world = parent x local
        world[q] = pw * lx + px * lw + py * lz - pz * ly;
        world[q + 1] = pw * ly - px * lz + py * lw + pz * lx;
        world[q + 2] = pw * lz + px * ly - py * lx + pz * lw;
        world[q + 3] = pw * lw - px * lx - py * ly - pz * lz;

        // position = parent position + parent-rotated rest offset
        const vx: number = offsets[v]!;
        const vy: number = offsets[v + 1]!;
        const vz: number = offsets[v + 2]!;
        const tx: number = 2 * (py * vz - pz * vy);
        const ty: number = 2 * (pz * vx - px * vz);
        const tz: number = 2 * (px * vy - py * vx);
        let rx: number = vx + pw * tx + (py * tz - pz * ty);
        let ry: number = vy + pw * ty + (pz * tx - px * tz);
        let rz: number = vz + pw * tz + (px * ty - py * tx);
        if (!(Math.max(Math.abs(rx), Math.abs(ry), Math.abs(rz)) < Infinity)) {
          const recovered: IAutoMovieVector3 | null = readRotatedVector.recoverRotation(
            { x: px, y: py, z: pz, w: pw },
            { x: vx, y: vy, z: vz },
          );
          if (recovered !== null) {
            if (!(Math.abs(rx) < Infinity)) rx = recovered.x;
            if (!(Math.abs(ry) < Infinity)) ry = recovered.y;
            if (!(Math.abs(rz) < Infinity)) rz = recovered.z;
          }
        }
        place[v] = ox + rx;
        place[v + 1] = oy + ry;
        place[v + 2] = oz + rz;
      }
      return work;
    };
  }
}
