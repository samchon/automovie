import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedBodyProfileProps } from "./IQuadrupedBodyProfileProps";
import type { QuadrupedProportionsLimbValues } from "./QuadrupedProportionsLimbValues";
import { ratioQuadrupedMeasure } from "./ratioQuadrupedMeasure";
import { scaleQuadrupedMeasure } from "./scaleQuadrupedMeasure";
import { sumQuadrupedMeasures } from "./sumQuadrupedMeasures";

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
  const over = (value: number): number => ratioQuadrupedMeasure(value, h);
  const barrel: number = ratioQuadrupedMeasure(m.girth, 2 * Math.PI);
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
      trunk: over(
        sumQuadrupedMeasures(
          [1, m.body],
          [-1, scaleQuadrupedMeasure(m.body, c.pelvisRun)],
          [-1, barrel],
        ),
      ),
    },
    stance: { fore: c.forePitch, hind: c.hindPitch },
    back: sumQuadrupedMeasures([1, 1], [-1, c.withersRadius]),
    buttock: over(m.body),
    withers: c.withersRadius,
    neck: { root: c.neckRootDrop, radius: over(m.neckRadius) },
    head: {
      poll: { length: over(m.neck), pitch: c.neckPitch },
      nose: {
        length: over(
          sumQuadrupedMeasures([1, m.head], [-1, m.headDiameter]),
        ),
        pitch: -c.headPitch,
      },
      radius: ratioQuadrupedMeasure(m.headDiameter, h, 0.5),
      mouth: 0,
    },
    tail: {
      radius: c.tailRadius,
      length: over(m.tail),
      pitch: sumQuadrupedMeasures([1, c.tailPitch], [-1, 180]),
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
      shoulders: over(
        sumQuadrupedMeasures(
          [1, barrel],
          [-1, scaleQuadrupedMeasure(barrel, c.inset)],
        ),
      ),
    },
    colors,
  };
}
