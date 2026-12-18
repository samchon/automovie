/** NVIDIA SOMA-X's template rig, in its own frame: centimetres, +X left, +Y up, +Z forward. */
export interface IHumanSomaRig {
  /** The skeleton's joints, parents first. */
  joints: IHumanSomaRig.IJoint[];

  /** The mesh `c_skin_mid`: its points, `[x, y, z, ...]`. */
  points: number[];

  /** Its triangles, fanned from the stored polygons. */
  triangles: number[];

  /** Influences per vertex in `influences` and `shares`. */
  width: number;

  /** Per influence, an index into `joints`. */
  influences: number[];

  /** Per influence, its weight. */
  shares: number[];
}

export namespace IHumanSomaRig {
  export interface IJoint {
    /** The last segment of the joint's path. */
    name: string;

    /** The parent's index, or -1. */
    parent: number;

    /** Bind rotation to world, row-major for column vectors. */
    rotation: number[];

    /** Bind place in world. */
    position: [number, number, number];
  }
}
