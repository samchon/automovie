import type { IAutoMovieMotionHumanAuditTangleModel } from "@automovie/interface";

import { prepareHumanLinkCertificatePair } from "../../limb-chain-placement/prepareHumanLinkCertificatePair";
import { prepareHumanLinkCertificateSegment } from "../../limb-chain-placement/prepareHumanLinkCertificateSegment";
import { prepareMotionHumanAuditDepths } from "../prepareMotionHumanAuditDepths";
import type { Depths } from "./Depths";
import type { Due as AutoMovieMotionHumanAuditTangleMarginDue } from "./Due";
import type { EnteringPair as AutoMovieMotionHumanAuditTangleMarginEnteringPair } from "./EnteringPair";
import type { IEnteringFrame as IAutoMovieMotionHumanAuditTangleMarginEnteringFrame } from "./IEnteringFrame";
import type { IReading as IAutoMovieMotionHumanAuditTangleMarginReading } from "./IReading";
import { prepareEnteringPairWith } from "./prepareEnteringPairWith";

/**
 * Read the due pairs of two frames in their original order. A pair's index is
 * `i * other's parts + j`; one that is not `due` is not read, and every pair
 * read gives a reading as `prepareWithin` does, its base being
 * `prepareAcross`'s. Bind an invariant subset once, retaining the original
 * indices for any per-frame filter and for witnesses.
 */
export function prepareEnteringReadings(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  o: IAutoMovieMotionHumanAuditTangleModel.IModel,
  include?: AutoMovieMotionHumanAuditTangleMarginDue,
): (from: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame, to: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame, due?: AutoMovieMotionHumanAuditTangleMarginDue) => IAutoMovieMotionHumanAuditTangleMarginReading[] {
  const targeted: readonly Depths[] = o.parts.map(
    (part: IAutoMovieMotionHumanAuditTangleModel.IPart): Depths =>
      prepareMotionHumanAuditDepths(part.shapes),
  );
  if (m.parts.length === 0 || targeted.length === 0)
    return (): IAutoMovieMotionHumanAuditTangleMarginReading[] => [];
  const sources: ReturnType<typeof prepareHumanLinkCertificateSegment>[] =
    m.parts.map(prepareHumanLinkCertificateSegment);
  const targets: typeof sources = o.parts.map(prepareHumanLinkCertificateSegment);
  const pairs: AutoMovieMotionHumanAuditTangleMarginEnteringPair[] = [];
  const indices: number[] | undefined = include === undefined ? undefined : [];
  for (let i = 0; i < sources.length; ++i)
    for (let j = 0; j < targets.length; ++j) {
      const index: number = i * targets.length + j;
      if (include !== undefined && !include(index)) continue;
      indices?.push(index);
      pairs.push(prepareEnteringPairWith(
        m,
        i,
        o,
        j,
        targeted[j]!,
        prepareHumanLinkCertificatePair(sources[i]!, targets[j]!),
      ));
    }
  return (
    from: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame,
    to: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame,
    due?: AutoMovieMotionHumanAuditTangleMarginDue,
  ): IAutoMovieMotionHumanAuditTangleMarginReading[] => {
    const out: IAutoMovieMotionHumanAuditTangleMarginReading[] = [];
    for (let index: number = 0; index < pairs.length; ++index)
      if (due === undefined || due(indices?.[index] ?? index))
        out.push(pairs[index]!(from, to));
    return out;
  };
}
