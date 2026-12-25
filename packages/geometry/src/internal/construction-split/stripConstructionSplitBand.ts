import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSplit,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometryConstructionPortCurve } from "../../geometry/construction/AutoMovieGeometryConstructionPortCurve";
import type {
  IAutoMovieConstructionBandProfile64,
} from "../../geometry/construction/IAutoMovieConstructionBandProfile64";
import type {
  IAutoMovieConstructionSplitBand,
} from "../../geometry/construction/IAutoMovieConstructionSplitBand";
import type {
  IAutoMovieConstructionSplitBandTrace,
} from "../../geometry/construction/IAutoMovieConstructionSplitBandTrace";
import { AutoMovieGeometrySolidBlendChain } from "../../geometry/solid/AutoMovieGeometrySolidBlendChain";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieBlendColumn } from "../../geometry/solid/IAutoMovieBlendColumn";
import type { IAutoMovieBlendCrossJet } from "../../geometry/solid/IAutoMovieBlendCrossJet";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryConstructionPortOperations from "../../operations/AutoMovieGeometryConstructionPortOperations";
import * as AutoMovieGeometryConstructionSplitOperations from "../../operations/AutoMovieGeometryConstructionSplitOperations";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import type { IPreparedConstructionSkinCut } from "../construction-skin/IPreparedConstructionSkinCut";
import { solidChainSurface } from "../solid-join/solidChainSurface";
import { solidRibbonFromJet } from "../solid-join/solidRibbonFromJet";
import type { IConstructionSplitBandStripColumn } from "./IConstructionSplitBandStripColumn";
import type { IConstructionSplitBandStripPlain } from "./IConstructionSplitBandStripPlain";
import type { IConstructionSplitBandStripPublished } from "./IConstructionSplitBandStripPublished";
import { constructionSplitBandLocal } from "./constructionSplitBandLocal";
import { constructionSplitBandMonotone } from "./constructionSplitBandMonotone";
import { constructionSplitBandSections } from "./constructionSplitBandSections";
import { emitConstructionSplitBandTrace } from "./emitConstructionSplitBandTrace";
import { largestConstructionSplitBand } from "./largestConstructionSplitBand";
import { weightConstructionSplitBand } from "./weightConstructionSplitBand";

const correspondenceConstructionPortCurve = AutoMovieGeometryConstructionPortOperations.correspondenceConstructionPortCurve;
const readGeometryFailureReason = AutoMovieGeometryResultOperations.readGeometryFailureReason;
const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const railAtConstructionSplitBand = AutoMovieGeometryConstructionSplitOperations.railAtConstructionSplitBand;

export function stripConstructionSplitBand(
  name: string,
  loop: readonly AutoMovieVector3Tuple[],
  near: (
    k: number,
    L: number,
  ) => IAutoMovieResult<IAutoMovieBlendCrossJet, IAutoMovieGeometryError, null>,
  outward: AutoMovieVector3Tuple,
  child: IAutoMovieConstructionSplitBand.ISide,
  crease?: IAutoMovieConstructionSplit.ICrease,
  correspondence: "angle" | "length" = "angle",
  ribbons: "common" | "column" = "common",
  profiles: readonly IAutoMovieConstructionBandProfile64[] = [],
  trace?: IAutoMovieConstructionSplitBandTrace.Sink,
  railPoint?: IPreparedConstructionSkinCut["pointAt"],
): IAutoMovieResult<IAutoMovieConstructionSplitBand.IStrip, IAutoMovieGeometryError, null> {
  const n: number = loop.length;
  const correspondenceResult: ReturnType<typeof AutoMovieGeometryConstructionPortCurve.correspondence> =
    correspondenceConstructionPortCurve(child, loop, correspondence, railPoint);
  if (!correspondenceResult.success) {
    if (trace !== undefined)
      emitConstructionSplitBandTrace(trace, {
        kind: "refusal",
        stage: "correspondence",
        reason: readGeometryFailureReason(correspondenceResult),
        pass: null,
      });
    return correspondenceResult;
  }
  const childPhases: number[] = correspondenceResult.value;
  const columns: IConstructionSplitBandStripColumn[] = [];
  for (let k: number = 0; k < n; ++k) {
    const station = railAtConstructionSplitBand(child, childPhases[k]!);
    if (!station.success) return station;
    const sample = child.surface.jet(station.value, childPhases[k]!);
    if (!sample.success) return sample;
    const far: IAutoMovieSolidSurface.IJet = sample.value;
    const chord: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      far.p,
      loop[k]!,
    );
    const L: number = AutoMovieGeometrySolidVector.norm(chord);
    const childSpeed: number = AutoMovieGeometrySolidVector.norm(far.u);
    if (L <= 0 || childSpeed <= 0) {
      const reason: string = `column ${k}: the loop point and the child's rail point coincide or the child's station speed vanishes`;
      if (trace !== undefined)
        emitConstructionSplitBandTrace(trace, {
          kind: "refusal",
          stage: "columns",
          reason,
          pass: null,
        });
      return refuseGeometry("construction", reason);
    }
    const start: IAutoMovieResult<IAutoMovieBlendCrossJet, IAutoMovieGeometryError, null> = near(
      k,
      L,
    );
    if (!start.success) {
      if (trace !== undefined)
        emitConstructionSplitBandTrace(trace, {
          kind: "refusal",
          stage: "columns",
          reason: readGeometryFailureReason(start),
          pass: null,
        });
      return start;
    }
    const own: IAutoMovieBlendCrossJet = solidRibbonFromJet(
      far,
      child.into,
      0,
      L / childSpeed,
    );
    const w: number = weightConstructionSplitBand(
      (2 * Math.PI * k) / n,
      crease,
    );
    const end: IAutoMovieBlendCrossJet =
      w === 0
        ? own
        : {
            point: own.point,
            first: AutoMovieGeometrySolidVector.combine([
              [1 - w, own.first],
              [w, chord],
            ]),
            second: AutoMovieGeometrySolidVector.scale(own.second, 1 - w),
          };
    columns.push({ start: start.value, end });
  }

  // The ribbons' common scale: the largest found factor `f <= 1` of the
  // chord law at which every column advances monotonically along its own
  // chord (`monotone`), so no column turns back on itself; scaling a
  // ribbon's first derivative by `f` and its second by `f^2` changes only
  // the cross parameter's speed, so both rails stay G2. One factor for the
  // whole band keeps the ribbon fields as smooth along the loop as the
  // chord law's; a factor varying smoothly along the loop (`local`) keeps
  // longer tangents where the turn is gentle.
  // A column whose ribbon points back against its chord turns back at any
  // scale (its child rail point lies behind the side's own tangent
  // continuation, as where a port's ring and the child's rail differ in
  // shape); it is kept, published in `scale.backward`, and turns back by
  // at most the scaled ribbon's reach, which the factor below shortens, so
  // the band joins and its consumers measure the turn instead of losing
  // the part. One pointing along its chord is monotone for every small
  // enough factor (its control projections tend to 0, 0+, 0+, 1-, 1-, 1),
  // so the search below, over the forward columns, ends. Each failing
  // column lowers the factor by halving, then bisection between its last
  // failing and first passing values; a pass repeats until every forward
  // column holds at the final factor.
  const backward: number[] = [];
  for (const [k, column] of columns.entries()) {
    const chord: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      column.end.point,
      column.start.point,
    );
    if (
      AutoMovieGeometrySolidVector.dot(chord, column.start.first) <= 0 ||
      AutoMovieGeometrySolidVector.dot(chord, column.end.first) <= 0
    )
      backward.push(k);
  }
  const forward: typeof columns = columns.filter(
    (_: (typeof columns)[number], k: number): boolean =>
      !backward.includes(k),
  );
  const factors: number[] = [];
  for (const column of forward) {
    const own: number | null = largestConstructionSplitBand(column, 1);
    if (own === null) {
      const reason: string =
        "no ribbon scale keeps every column monotone along its chord";
      if (trace !== undefined)
        emitConstructionSplitBandTrace(trace, {
          kind: "refusal",
          stage: "common",
          reason,
          pass: null,
        });
      return refuseGeometry("construction", reason);
    }
    factors.push(own);
  }
  let factor: number = factors.length === 0 ? 1 : Math.min(...factors);
  for (let settled: boolean = false; !settled; ) {
    settled = true;
    for (const column of forward) {
      if (constructionSplitBandMonotone(column, factor)) continue;
      const lower: number | null = largestConstructionSplitBand(column, factor);
      if (lower === null) {
        const reason: string =
          "no ribbon scale keeps every column monotone along its chord";
        if (trace !== undefined)
          emitConstructionSplitBandTrace(trace, {
            kind: "refusal",
            stage: "common",
            reason,
            pass: null,
          });
        return refuseGeometry("construction", reason);
      }
      factor = lower;
      settled = false;
    }
  }
  if (trace !== undefined)
    emitConstructionSplitBandTrace(trace, {
      kind: "prepared",
      name,
      childPhases,
      columns,
      backward,
      forwardIndices: columns.flatMap(
        (_: IAutoMovieBlendColumn, k: number): number[] =>
          backward.includes(k) ? [] : [k],
      ),
      factors,
      commonFactor: factor,
    });

  // Each column's own factor, when the band asks for it (`ribbons:
  // "column"`): the smooth field below each forward column's largest
  // monotone factor, so one hard stretch shortens only its own
  // neighbourhood. A port's single hard stretch (the arm's band behind the
  // armpit held every one of its 192 columns at 0.093 where nine in ten
  // hold at 1) otherwise turns the whole band within a tenth of its chord
  // at both rails, which shows as a line along each rail.
  let field: number[];
  if (ribbons === "column") {
    const result = constructionSplitBandLocal(
      columns,
      backward,
      factors,
      forward,
      trace,
    );
    if (!result.success) return result;
    field = result.value;
  } else field = columns.map((): number => factor);
  const scaled: typeof columns = columns.map(
    (
      column: (typeof columns)[number],
      k: number,
    ): (typeof columns)[number] => ({
      start: {
        point: column.start.point,
        first: AutoMovieGeometrySolidVector.scale(column.start.first, field[k]!),
        second: AutoMovieGeometrySolidVector.scale(column.start.second, field[k]! * field[k]!),
      },
      end: {
        point: column.end.point,
        first: AutoMovieGeometrySolidVector.scale(column.end.first, field[k]!),
        second: AutoMovieGeometrySolidVector.scale(column.end.second, field[k]! * field[k]!),
      },
    }),
  );

  const plain: IConstructionSplitBandStripPlain | null = AutoMovieGeometrySolidBlendChain.strip(
    name,
    scaled,
    outward,
  );
  const flat = profiles.length === 0 || plain === null
    ? null
    : solidChainSurface(plain.chain);
  if (flat?.success === false) return flat;
  const sections: ReturnType<typeof constructionSplitBandSections> | null =
    plain === null || flat === null
      ? null
      : constructionSplitBandSections(flat.value, plain.length, n, profiles);
  if (sections?.success === false) return sections;
  const published: IConstructionSplitBandStripPublished | null =
    sections === null
      ? plain
      : AutoMovieGeometrySolidBlendChain.strip(
          name,
          scaled,
          outward,
          sections.value,
        );
  if (published === null) {
    const reason: string =
      "the strip has no positive span or no outward side";
    if (trace !== undefined)
      emitConstructionSplitBandTrace(trace, {
        kind: "refusal",
        stage: "publication",
        reason,
        pass: null,
      });
    return refuseGeometry("construction", reason);
  }
  const preparedSurface = solidChainSurface(published.chain);
  if (!preparedSurface.success) {
    const reason: string = "the strip chain carries no surface";
    if (trace !== undefined)
      emitConstructionSplitBandTrace(trace, {
        kind: "refusal",
        stage: "publication",
        reason,
        pass: null,
      });
    return preparedSurface;
  }
  const value: IAutoMovieConstructionSplitBand.IStrip = {
    chain: published.chain,
    surface: preparedSurface.value,
    length: published.length,
    loop: [...loop],
    childPhases,
    scale: { applied: Math.min(...field), columns: factors, backward },
    field: [...field],
    columns: scaled,
    outward,
  };
  return { success: true, value };
}
