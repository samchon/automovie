import type {
  IAutoMovieHumanBodyIdentity,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

/** Place a supplied Human hip-support separation. */
export namespace AutoMovieHumanHipSupportPlacement {
  /**
   * Place a supplied hip-support separation before skin construction.
   * In the fixed bilateral pelvis frame z=0, the stored-side support is B/2
   * and the existing reflection supplies -B/2. AP, height, reference rotations
   * and every other relative record are independent inputs and remain unchanged.
   * The caller supplies a complete valid chain with exactly one selected support
   * joint and the stated pelvis-frame convention; this function does not infer
   * clinical joints, validate arbitrary topology or pin a distal world stance.
   */
  export function place(
    inputs: Required<Pick<IAutoMovieHumanBodyIdentity, "hipJointCentreBreadth">>,
    chain: readonly IAutoMovieHumanSegmentJoint[],
    joint: string,
  ): readonly IAutoMovieHumanSegmentJoint[] {
    const breadth: number = inputs.hipJointCentreBreadth;
    if (
      breadth <= 0 || breadth > 800 || breadth / 2 <= 0
    )
      throw new Error(
        "hipJointCentreBreadth must be in (0,800] mm with a representable positive half-span",
      );
    const selected: number = chain.findIndex(
      (entry: IAutoMovieHumanSegmentJoint): boolean => entry.name === joint,
    );
    if (selected < 0) throw new Error("Hip support joint is absent: " + joint);
    const half: number = breadth / 2;
    const original: IAutoMovieHumanSegmentJoint = chain[selected]!;
    if (original.offset[2] === half) return chain;
    return chain.map(
      (entry: IAutoMovieHumanSegmentJoint, index: number): IAutoMovieHumanSegmentJoint =>
        index === selected
          ? { ...entry, offset: [entry.offset[0], entry.offset[1], half] }
          : entry,
    );
  }
}
