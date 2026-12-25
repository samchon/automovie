import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IQuadrupedBodyProfileProps } from "./IQuadrupedBodyProfileProps";
import type { QuadrupedProportion } from "./QuadrupedProportion";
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
  ears,
  colors,
}: IQuadrupedBodyProfileProps): AutoMovieArchetypeQuadrupedBody.IPitchedBody {
  const h: number = m.withers;
  const over = (value: number): number => value / h;
  const radius = (value: QuadrupedProportion): QuadrupedProportion =>
    typeof value === "number" ? over(value) : value;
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
      // The body ahead of the pelvis' run.
      trunk: over(m.body - m.body * c.pelvisRun),
      breast: true,
    },
    stance: { fore: c.forePitch, hind: c.hindPitch },
    back: 1 - c.withersRadius,
    buttock: over(m.body),
    withers: c.withersRadius,
    neck: {
      root: c.neckRootDrop,
      radius: radius(m.neckRadius),
      ...(m.neckBlend === undefined ? {} : { blend: over(m.neckBlend) }),
    },
    head: {
      poll: { length: over(m.neck), pitch: c.neckPitch },
      nose: {
        length:
          typeof m.headRadius === "number"
            ? over(m.head - 2 * m.headRadius)
            : difference(m.head, scaled(2, m.headRadius)),
        pitch: -c.headPitch,
      },
      radius: radius(m.headRadius),
      mouth: 0,
      ...(ears === undefined ? {} : { ears }),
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
    section: { across: 1, along: 1 },
    track: { flank: 1 - c.inset },
    colors,
  };
}
