import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";

/** Admit operations for Human joint-chain topology. */
export namespace AutoMovieHumanChainTopology {
  /**
   * Admit an invocation against an authoritative logical name/parent topology.
   * Offsets and reference rotations remain the caller's actual inputs. The
   * authoritative graph must be valid and unique; this check proves membership,
   * uniqueness and parent identity, not rigid-frame validity, ordering or symmetry.
   */
  export function admit(
    reference: readonly Pick<IAutoMovieHumanSegmentJoint, "name" | "parent">[],
    candidate: readonly IAutoMovieHumanSegmentJoint[],
  ): readonly IAutoMovieHumanSegmentJoint[] {
    const expected: Map<string, string | null> = new Map(
      reference.map(
        (joint: Pick<IAutoMovieHumanSegmentJoint, "name" | "parent">): [string, string | null] => [
          joint.name,
          joint.parent,
        ],
      ),
    );
    const seen: Set<string> = new Set();
    for (const joint of candidate) {
      if (seen.has(joint.name))
        throw new Error("Chain topology: duplicate " + joint.name);
      seen.add(joint.name);
      if (!expected.has(joint.name))
        throw new Error("Chain topology: unexpected " + joint.name);
      const parent: string | null = expected.get(joint.name)!;
      if (parent !== joint.parent)
        throw new Error(
          "Chain topology: parent " +
            joint.name +
            ": expected " +
            String(parent) +
            ", received " +
            String(joint.parent),
        );
    }
    for (const joint of reference)
      if (!seen.has(joint.name))
        throw new Error("Chain topology: missing " + joint.name);
    return candidate;
  }
}
