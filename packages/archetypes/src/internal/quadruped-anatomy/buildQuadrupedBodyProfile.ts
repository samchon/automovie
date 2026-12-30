import type { IAutoMovieModelDeclaration } from "@automovie/interface";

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
  type Ratio = IAutoMovieModelDeclaration.IExpression<never>;
  const over = (value: Ratio): Ratio => ({ operator: "/", left: value, right: h });
  const size = (metres: QuadrupedProportion): QuadrupedProportion =>
    typeof metres === "object" && "dimension" in metres
      ? metres
      : scaled({ operator: "/", left: metres, right: h }, { dimension: "withersHeight" });
  const share = (
    lengths: IAutoMovieModelDeclaration.IBind<QuadrupedProportionsLimbValues, never>,
  ): IAutoMovieModelDeclaration.IBind<QuadrupedProportionsLimbValues, never> => [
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
      trunk: over(difference(m.body, scaled(c.pelvisRun, m.body))),
      breast: true,
    },
    stance: { fore: c.forePitch, hind: c.hindPitch },
    back: difference(1, c.withersRadius),
    buttock: over(m.body),
    withers: c.withersRadius,
    neck: {
      root: c.neckRootDrop,
      radius: size(m.neckRadius),
      ...(m.neckBlend === undefined ? {} : { blend: size(m.neckBlend) }),
    },
    head: {
      poll: { length: scaled(over(m.neck), { dimension: "withersHeight" }), pitch: c.neckPitch },
      nose: {
        length:
          typeof m.headRadius === "object" && "dimension" in m.headRadius
            ? difference(m.head, scaled(2, m.headRadius))
            : size(difference(m.head, scaled(2, m.headRadius))),
        pitch: scaled<never>(-1, c.headPitch),
      },
      radius: size(m.headRadius),
      mouth: 0,
      ...(ears === undefined ? {} : { ears }),
    },
    tail: {
      radius: c.tailRadius,
      length: scaled(over(m.tail), { dimension: "withersHeight" }),
      pitch: difference(c.tailPitch, 180),
      dock: c.tailDock,
    },
    bones: {
      upperLimb: c.barRadii[0],
      lowerLimb: c.barRadii[1],
      cannon: c.barRadii[2],
      pastern: c.barRadii[3],
    },
    section: { across: 1, along: 1 },
    track: { flank: difference(1, c.inset) },
    colors,
  };
}
