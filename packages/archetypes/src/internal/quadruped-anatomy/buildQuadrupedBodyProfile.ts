import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedBodyProfileProps } from "./IQuadrupedBodyProfileProps";
import type { QuadrupedProportionsLimbValues } from "./QuadrupedProportionsLimbValues";

/**
 * Express a species' reference measures, in metres, as proportions of its height
 * at the withers.
 *
 * The barrel is round, since no body width or depth is read at the girth. The
 * head's measured length includes both rounded ends of its bar.
 */
export function buildQuadrupedBodyProfile({
  measures: m,
  construction: c,
  fore,
  hind,
  colors,
}: IQuadrupedBodyProfileProps): AutoMovieArchetypeQuadrupedBody.IBody {
  const h: number = m.withers;
  const barrel: number = m.girth / (2 * Math.PI);
  const share = (
    lengths: QuadrupedProportionsLimbValues,
  ): QuadrupedProportionsLimbValues => [
    lengths[0] / h,
    lengths[1] / h,
    lengths[2] / h,
    lengths[3] / h,
  ];
  return {
    lengths: {
      fore: share(fore),
      hind: share(hind),
      trunk: (m.body * (1 - c.pelvisRun) - barrel) / h,
    },
    stance: { fore: c.forePitch, hind: c.hindPitch },
    back: 1 - c.withersRadius,
    buttock: m.body / h,
    withers: c.withersRadius,
    neck: { root: c.neckRootDrop, radius: m.neckRadius / h },
    head: {
      poll: { length: m.neck / h, pitch: c.neckPitch },
      nose: { length: (m.head - m.headDiameter) / h, pitch: -c.headPitch },
      radius: m.headDiameter / h / 2,
      mouth: 0,
    },
    tail: {
      radius: c.tailRadius,
      length: m.tail / h,
      pitch: c.tailPitch - 180,
      dock: c.tailDock,
    },
    bones: {
      upperLimb: c.barRadii[0],
      lowerLimb: c.barRadii[1],
      cannon: c.barRadii[2],
      pastern: c.barRadii[3],
    },
    section: { across: 1 / (2 * Math.PI), along: 1 / (2 * Math.PI) },
    track: { shoulders: (barrel * (1 - c.inset)) / h },
    colors,
  };
}
