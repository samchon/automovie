import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionKnownPort,
} from "../../geometry/construction/IAutoMovieConstructionKnownPort";
import type {
  IAutoMovieConstructionKnownPortSource,
} from "../../geometry/construction/IAutoMovieConstructionKnownPortSource";
import type {
  IAutoMoviePreparedConstructionKnownPort,
} from "../../geometry/construction/IAutoMoviePreparedConstructionKnownPort";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometryUnitStepOperations from "../../operations/AutoMovieGeometryUnitStepOperations";
import { smootherstepJet } from "../unit-step/smootherstepJet";
import { constructionKnownPortCombine } from "./constructionKnownPortCombine";
import { constructionKnownPortDifference } from "./constructionKnownPortDifference";
import { constructionKnownPortInterval } from "./constructionKnownPortInterval";
import { constructionKnownPortPoint } from "./constructionKnownPortPoint";
import { constructionKnownPortPullback } from "./constructionKnownPortPullback";
import { constructionKnownPortRegular } from "./constructionKnownPortRegular";
import { constructionKnownPortSide } from "./constructionKnownPortSide";
import { constructionKnownPortTranspose } from "./constructionKnownPortTranspose";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const smootherstep = AutoMovieGeometryUnitStepOperations.smootherstep;

export function constructionKnownPort(
  source: IAutoMovieConstructionKnownPortSource,
): IAutoMovieResult<IAutoMoviePreparedConstructionKnownPort.IPrepared, IAutoMovieGeometryError, null> {
  const definition: IAutoMovieConstructionKnownPort = structuredClone(
    source.definition,
  );
  if (
    !constructionKnownPortInterval(definition.domain) ||
    !definition.name ||
    (definition.orientation !== 1 && definition.orientation !== -1) ||
    (definition.period !== undefined && definition.period <= 0)
  )
    return refuseGeometry("construction",
      "A known port needs increasing clock bounds, identity and outward sign.",
    );
  if (
    definition.period !== undefined &&
    definition.domain[1] !== definition.domain[0] + definition.period
  )
    return refuseGeometry("construction",
      "A periodic known port must own one complete original clock period.",
    );
  const first = constructionKnownPortSide(source, definition.parent);
  if (!first.success) return first;
  const last = constructionKnownPortSide(source, definition.child);
  if (!last.success) return last;
  const parent = first.value;
  const child = last.value;
  for (const current of [parent, child])
    if (
      !constructionKnownPortInterval(current.map.domain) ||
      !constructionKnownPortInterval(current.map.transverse) ||
      current.map.domain[0] > definition.domain[0] ||
      current.map.domain[1] < definition.domain[1] ||
      current.map.transverse[0] > 0 ||
      current.map.transverse[1] < 1
    )
      return refuseGeometry("construction",
        "A known port map does not own the complete band rectangle.",
      );

  /*
   * Preserve actual open limits; a period is metadata, not permission to change
   * clocks.
   */
  function admit(
    u: number,
    v: number,
  ): IAutoMovieResult<null, IAutoMovieGeometryError> {
    if (u < definition.domain[0] || u > definition.domain[1] || v < 0 || v > 1)
      return refuseGeometry("surface",
        "A known port query is outside its actual band domain.",
      );
    return { success: true, value: null };
  }
  function finish(
    jet: IAutoMovieSolidSurface.IJet,
  ): ReturnType<IAutoMovieSolidSurface["jet"]> {
    const regular = constructionKnownPortRegular(jet);
    return regular.success
      ? { success: true, value: constructionKnownPortTranspose(regular.value) }
      : regular;
  }
  const value: IAutoMoviePreparedConstructionKnownPort.IPrepared = {
    name: definition.name,
    domain: [0, 1],
    orientation: definition.orientation === 1 ? -1 : 1,
    definition,
    rails: { parent, child },
    ...(definition.period === undefined ? {} : { period: definition.period }),
    point: (transverse, clock) => {
      const admission = admit(clock, transverse);
      if (!admission.success) return admission;
      if (transverse === 0 || transverse === 1)
        return constructionKnownPortPoint(transverse === 0 ? parent : child, clock, transverse);
      const a = constructionKnownPortPoint(parent, clock, transverse);
      if (!a.success) return a;
      const b = constructionKnownPortPoint(child, clock, transverse);
      if (!b.success) return b;
      return {
        success: true,
        value: constructionKnownPortCombine(a.value, b.value, smootherstep(transverse)),
      };
    },
    jet: (transverse, clock) => {
      const admission = admit(clock, transverse);
      if (!admission.success) return admission;
      if (transverse === 0 || transverse === 1) {
        const edge = constructionKnownPortPullback(
          transverse === 0 ? parent : child, clock, transverse,
        );
        return edge.success ? finish(edge.value) : edge;
      }
      const first = constructionKnownPortPullback(parent, clock, transverse);
      if (!first.success) return first;
      const last = constructionKnownPortPullback(child, clock, transverse);
      if (!last.success) return last;
      const a = first.value;
      const b = last.value;
      const [h, d, dd] = smootherstepJet(transverse);
      const out: IAutoMovieSolidSurface.IJet = {
        p: constructionKnownPortCombine(a.p, b.p, h),
        u: constructionKnownPortCombine(a.u, b.u, h),
        v: AutoMovieGeometrySolidVector.add(
          constructionKnownPortCombine(a.v, b.v, h),
          constructionKnownPortDifference(a.p, b.p, d),
        ),
        uu: constructionKnownPortCombine(a.uu, b.uu, h),
        uv: AutoMovieGeometrySolidVector.add(
          constructionKnownPortCombine(a.uv, b.uv, h),
          constructionKnownPortDifference(a.u, b.u, d),
        ),
        vv: AutoMovieGeometrySolidVector.add(
          AutoMovieGeometrySolidVector.add(
            constructionKnownPortCombine(a.vv, b.vv, h),
            constructionKnownPortDifference(a.v, b.v, 2 * d),
          ),
          constructionKnownPortDifference(a.p, b.p, dd),
        ),
      };
      return finish(out);
    },
  };
  return { success: true, value };
}
