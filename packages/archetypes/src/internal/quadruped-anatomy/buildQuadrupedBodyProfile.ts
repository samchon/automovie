import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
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
  const over = (value: number): number => value / h;
  const barrel: number = m.girth / (2 * Math.PI);
  const share = (
    lengths: QuadrupedProportionsLimbValues,
  ): QuadrupedProportionsLimbValues => [
    over(lengths[0]),
    over(lengths[1]),
    over(lengths[2]),
    over(lengths[3]),
  ];
  return {
    lengths: {
      fore: share(fore),
      hind: share(hind),
      // The body behind the pelvis' run, less the barrel's radius.
      trunk: over(m.body - m.body * c.pelvisRun - barrel),
    },
    stance: { fore: c.forePitch, hind: c.hindPitch },
    back: 1 - c.withersRadius,
    buttock: over(m.body),
    withers: c.withersRadius,
    neck: { root: c.neckRootDrop, radius: over(m.neckRadius) },
    head: {
      poll: { length: over(m.neck), pitch: c.neckPitch },
      nose: {
        length: over(m.head - m.headDiameter),
        pitch: -c.headPitch,
      },
      radius: (0.5 * m.headDiameter) / h,
      mouth: 0,
    },
    tail: {
      radius: c.tailRadius,
      length: over(m.tail),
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
    track: {
      shoulders: over(barrel - barrel * c.inset),
    },
    colors,
  };
}
