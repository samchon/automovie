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
 * indices for any per-frame filter and for witnesses. When supplied,
 * `recorded` requests only witnesses deeper than the current directed
 * record, retaining the travel bound for every due pair.
 */
export function prepareEnteringReadings(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  o: IAutoMovieMotionHumanAuditTangleModel.IModel,
  include?: AutoMovieMotionHumanAuditTangleMarginDue,
  recorded?: (index: number) => number,
): (
  from: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame,
  to: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame,
  due?: AutoMovieMotionHumanAuditTangleMarginDue,
) => IAutoMovieMotionHumanAuditTangleMarginReading[] {
  if (m.parts.length === 0 || o.parts.length === 0)
    return (): IAutoMovieMotionHumanAuditTangleMarginReading[] => [];
  // A segment outside the other body's reach needs no solid or plane readers.
  const targeted: Depths[] = new Array(o.parts.length);
  const sources: ReturnType<typeof prepareHumanLinkCertificateSegment>[] = new Array(
    m.parts.length,
  );
  const targets: typeof sources = new Array(o.parts.length);
  const pairs: AutoMovieMotionHumanAuditTangleMarginEnteringPair[] = [];
  const indices: number[] | undefined = include === undefined ? undefined : [];
  for (let i = 0; i < sources.length; ++i)
    for (let j = 0; j < targets.length; ++j) {
      const index: number = i * targets.length + j;
      if (include !== undefined && !include(index)) continue;
      indices?.push(index);
      pairs.push(
        prepareEnteringPairWith(
          m,
          i,
          o,
          j,
          targeted[j] ??= prepareMotionHumanAuditDepths(o.parts[j]!.shapes),
          prepareHumanLinkCertificatePair(
            sources[i] ??= prepareHumanLinkCertificateSegment(m.parts[i]!),
            targets[j] ??= prepareHumanLinkCertificateSegment(o.parts[j]!),
          ),
          recorded,
        ),
      );
    }
  return (
    from: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame,
    to: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame,
    due?: AutoMovieMotionHumanAuditTangleMarginDue,
  ): IAutoMovieMotionHumanAuditTangleMarginReading[] => {
    const out: IAutoMovieMotionHumanAuditTangleMarginReading[] = [];
    // The target pose is common to all due sources in this reading.
    // Bind it only when a source survives the segment sphere screen.
    const placed: ReturnType<Depths>[] = [];
    for (let index: number = 0; index < pairs.length; ++index)
      if (due === undefined || due(indices?.[index] ?? index))
        out.push(pairs[index]!(from, to, placed));
    return out;
  };
}
