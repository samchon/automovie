import type { IAutoMovieGatherSoftBodyCorrections } from "@automovie/interface";

import { foldSlot } from "../soft-body-lattice/foldSlot";
import type { ISoftBodyEdge } from "../soft-body-lattice/ISoftBodyEdge";
import {
  SOFT_BODY_NEIGHBOURS,
} from "../soft-body-lattice/SOFT_BODY_NEIGHBOURS";
import { softBodyEdges } from "../soft-body-lattice/softBodyEdges";

/**
 * Prepare one simultaneous Jacobi distance-constraint correction for every
 * particle.
 */
export function prepareGatherSoftBodyCorrections(
  props: Pick<
    IAutoMovieGatherSoftBodyCorrections.IProps,
    "columns" | "rows" | "valence" | "restLength" | "stiffness"
  >,
): (
  moment: Pick<
    IAutoMovieGatherSoftBodyCorrections.IProps,
    "predicted" | "inverseMass"
  >,
) => Float64Array<ArrayBufferLike> {
  const edges: ISoftBodyEdge[][] = softBodyEdges(
    props.columns,
    props.rows,
    props.restLength,
  );
  const inverses: number[] = edges.map(
    (_: ISoftBodyEdge[], particle: number): number =>
      props.valence[particle] === 0 ? 0 : 1 / props.valence[particle],
  );
  const slots: number[] = SOFT_BODY_NEIGHBOURS.map(
    (neighbour): number => 3 * foldSlot(neighbour),
  );
  return (
    moment: Pick<
      IAutoMovieGatherSoftBodyCorrections.IProps,
      "predicted" | "inverseMass"
    >,
  ): Float64Array<ArrayBufferLike> => {
    const { predicted, inverseMass }: typeof moment = moment;
    const correction: Float64Array<ArrayBuffer> = new Float64Array(
      edges.length * 3,
    );
    // Six mirror-partner slots of three components each, in the order the family
    // fold below adds them: structural along the lattice's two axes, the lower
    // and upper diagonal pairs, and bending along the two axes.
    const fold: Float64Array<ArrayBuffer> = new Float64Array(18);
    for (const [particle, around] of edges.entries()) {
      const base: number = particle * 3;
      const inverse: number = inverses[particle]!;
      if (inverseMass[particle] === 0 || inverse === 0) continue;
      fold.fill(0);
      for (const { at, other, rest, family } of around) {
        const dx: number = predicted[other * 3] - predicted[base];
        const dy: number = predicted[other * 3 + 1] - predicted[base + 1];
        const dz: number = predicted[other * 3 + 2] - predicted[base + 2];
        const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (length === 0) continue;
        const share: number =
          inverseMass[particle] / (inverseMass[particle] + inverseMass[other]);
        const factor: number =
          (props.stiffness[family] * share * (length - rest)) / length;
        const slot: number = slots[at]!;
        fold[slot] += factor * dx;
        fold[slot + 1] += factor * dy;
        fold[slot + 2] += factor * dz;
      }
      for (let axis: number = 0; axis < 3; ++axis)
        correction[base + axis] =
          (fold[axis] +
            fold[3 + axis] +
            (fold[6 + axis] + fold[9 + axis]) +
            (fold[12 + axis] + fold[15 + axis])) *
          inverse;
    }
    return correction;
  };
}
