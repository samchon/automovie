import type {
  IAutoMovieConstructionKnownPort,
  IAutoMovieConstructionKnownPortSide,
  IAutoMovieConstructionKnownPortSource,
  IAutoMoviePreparedConstructionKnownPort,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import type { ConstructionKnownPortVector } from "./ConstructionKnownPortVector";
import { constructionKnownPortCombine } from "./constructionKnownPortCombine";
import { constructionKnownPortDifference } from "./constructionKnownPortDifference";
import { constructionKnownPortInterval } from "./constructionKnownPortInterval";
import { constructionKnownPortPoint } from "./constructionKnownPortPoint";
import { constructionKnownPortPullback } from "./constructionKnownPortPullback";
import { constructionKnownPortRegular } from "./constructionKnownPortRegular";
import { constructionKnownPortSide } from "./constructionKnownPortSide";
import { constructionKnownPortTranspose } from "./constructionKnownPortTranspose";
import { constructionKnownPortWeights } from "./constructionKnownPortWeights";

export function constructionKnownPort(
  source: IAutoMovieConstructionKnownPortSource,
): IAutoMoviePreparedConstructionKnownPort.IPrepared {
  const definition: IAutoMovieConstructionKnownPort = structuredClone(
    source.definition,
  );
  if (
    !constructionKnownPortInterval(definition.domain) ||
    !definition.name ||
    (definition.orientation !== 1 && definition.orientation !== -1) ||
    (definition.period !== undefined && definition.period <= 0)
  )
    AutoMovieEngineLoftAdmissionError.refuse(
      "A known port needs increasing clock bounds, identity and outward sign.",
    );
  if (
    definition.period !== undefined &&
    definition.domain[1] !== definition.domain[0] + definition.period
  )
    AutoMovieEngineLoftAdmissionError.refuse(
      "A periodic known port must own one complete original clock period.",
    );
  const parent: IAutoMovieConstructionKnownPortSide = constructionKnownPortSide(
    source,
    definition.parent,
  );
  const child: IAutoMovieConstructionKnownPortSide = constructionKnownPortSide(
    source,
    definition.child,
  );
  for (const current of [parent, child])
    if (
      !constructionKnownPortInterval(current.map.domain) ||
      !constructionKnownPortInterval(current.map.transverse) ||
      current.map.domain[0] > definition.domain[0] ||
      current.map.domain[1] < definition.domain[1] ||
      current.map.transverse[0] > 0 ||
      current.map.transverse[1] < 1
    )
      AutoMovieEngineLoftAdmissionError.refuse(
        "A known port map does not own the complete band rectangle.",
      );

  /*
   * Preserve actual open limits; a period is metadata, not permission to change
   * clocks.
   */
  function admit(u: number, v: number): void {
    if (u < definition.domain[0] || u > definition.domain[1] || v < 0 || v > 1)
      AutoMovieEngineLoftAdmissionError.refuse(
        "A known port query is outside its actual band domain.",
      );
  }
  return {
    name: definition.name,
    domain: [0, 1],
    orientation: definition.orientation === 1 ? -1 : 1,
    definition,
    rails: { parent, child },
    ...(definition.period === undefined ? {} : { period: definition.period }),
    point: (transverse: number, clock: number): ConstructionKnownPortVector => {
      admit(clock, transverse);
      if (transverse === 0 || transverse === 1)
        return constructionKnownPortPoint(transverse === 0 ? parent : child, clock, transverse);
      const weight: readonly [number, number, number] = constructionKnownPortWeights(transverse);
      return constructionKnownPortCombine(
        constructionKnownPortPoint(parent, clock, transverse),
        constructionKnownPortPoint(child, clock, transverse),
        weight[0],
      );
    },
    jet: (transverse: number, clock: number): IAutoMovieSolidSurface.IJet => {
      admit(clock, transverse);
      if (transverse === 0 || transverse === 1)
        return constructionKnownPortTranspose(
          constructionKnownPortRegular(
            constructionKnownPortPullback(transverse === 0 ? parent : child, clock, transverse),
          ),
        );
      const a: IAutoMovieSolidSurface.IJet = constructionKnownPortPullback(
        parent,
        clock,
        transverse,
      );
      const b: IAutoMovieSolidSurface.IJet = constructionKnownPortPullback(child, clock, transverse);
      const [h, d, dd]: readonly [number, number, number] = constructionKnownPortWeights(transverse);
      const out: IAutoMovieSolidSurface.IJet = {
        p: constructionKnownPortCombine(a.p, b.p, h),
        u: constructionKnownPortCombine(a.u, b.u, h),
        v: AutoMovieEngineSolidVector.add(
          constructionKnownPortCombine(a.v, b.v, h),
          constructionKnownPortDifference(a.p, b.p, d),
        ),
        uu: constructionKnownPortCombine(a.uu, b.uu, h),
        uv: AutoMovieEngineSolidVector.add(
          constructionKnownPortCombine(a.uv, b.uv, h),
          constructionKnownPortDifference(a.u, b.u, d),
        ),
        vv: AutoMovieEngineSolidVector.add(
          AutoMovieEngineSolidVector.add(
            constructionKnownPortCombine(a.vv, b.vv, h),
            constructionKnownPortDifference(a.v, b.v, 2 * d),
          ),
          constructionKnownPortDifference(a.p, b.p, dd),
        ),
      };
      return constructionKnownPortTranspose(constructionKnownPortRegular(out));
    },
  };
}
