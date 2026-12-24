/** NVIDIA SOMA-X's template rig, in its own frame: centimetres, +X left, +Y up, +Z forward. */
export interface IHumanSomaRig {
  /** The skeleton's joints, parents first. */
  joints: IHumanSomaRig.IJoint[];
}

export namespace IHumanSomaRig {
  export interface IJoint {
    /** The last segment of the joint's path. */
    name: string;

    /** Bind place in world. */
    position: [number, number, number];
  }
}
