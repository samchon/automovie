import type {
  IAutoMovieQuantity,
  IAutoMovieResolvedRig,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieStagingOutcome,
} from "@automovie/interface";
import type { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

import type { AutoMovieKinematicsRigAsking } from "../../services/AutoMovieKinematicsRigAsking";
import { coordinateName } from "../least-work/coordinateName";
import { limitOf } from "../least-work/limitOf";
import type { IRelationAsk } from "./IRelationAsk";
import type { IRelationFinding } from "./IRelationFinding";
import type { IRelationPair } from "./IRelationPair";
import { readBoxValues } from "./readBoxValues";

/**
 * Make one answer of what is known of all pairs of a relation.
 *
 * A pose that misses a gap decides it, but only when every condition of the rig was
 * tested there. When a condition leaves no pose at all, that is what stands against the
 * relation, and nothing about its distances is told. Then comes what could not be
 * tested, and what was not decided. That holds too when every distance is kept and it stays
 * open whether the conditions leave a pose. Only what is left is met.
 */
export function answerRelation(
  rig: IAutoMovieResolvedRig,
  { id, missing }: IRelationAsk,
  findings: readonly IRelationFinding[],
  proven: AutoMovieKinematicsRigAsking.IWithin | null,
): AutoMovieKinematicsRigAsking.IAnswer {
  const breaches: readonly IBreach[] = findings.flatMap((finding) =>
    (finding.answer === null ? [] : finding.answer.spans).flatMap(({ worst }) =>
      worst === null
        ? []
        : [{ finding, worst, short: finding.pair.gap - worst.distance }],
    ),
  );
  const certain: readonly IBreach[] = breaches.filter(
    ({ finding }) => finding.coordinates.untold === null,
  );
  const deepest: IBreach | null = (certain.length > 0 ? certain : breaches).reduce<IBreach | null>(
    (most, one) => most === null || one.short > most.short ? one : most,
    null,
  );
  return {
    relation: id,
    outcome: conclude(),
    worst: deepest === null ? null : worstOf(deepest),
    proven,
  };

  function conclude(): IAutoMovieStagingOutcome {
    if (missing !== null) return { type: "untested", missing };
    // Without any span and without a proof no pose of the box was one that the rig can take.
    const none: IRelationFinding | undefined = findings.find(
      ({ answer }) => answer !== null && answer.type === "undecided" && answer.spans.length === 0,
    );
    if (none !== undefined)
      return {
        type: "impossible", remains: { value: 0, unit: "m" }, against: conditionsOf(none),
        reason: `No values of ${none.coordinates.counted.map((one) => `"${coordinateName(rig, one)}"`).join(", ")} within the asked ranges meet all conditions of the rig, by a length that is not measured.`,
      };
    if (deepest !== null && certain.length > 0) return missed(deepest);
    const bare: IRelationFinding | undefined = findings.find(
      ({ answer, untested }) => untested || (answer !== null && answer.type === "untested"),
    );
    if (bare !== undefined)
      return { type: "untested", missing: `${namesOf(bare.pair)}: ${bare.answer === null ? bare.doubt! : bare.answer.reason!}` };
    if (deepest !== null)
      return {
        type: "undecided", termination: "missingEvidence",
        reason: `${namesOf(deepest.finding.pair)} miss ${deepest.short} metres at one place, and it is not tested whether the rig allows it: ${deepest.finding.coordinates.untold!}.`,
      };
    const open: IRelationFinding | undefined = findings.find(
      ({ answer }) => answer === null || answer.type !== "clear" || answer.reason !== null,
    );
    if (open !== undefined)
      return {
        type: "undecided", termination: open.spent ? "exhausted" : "missingEvidence",
        reason: `${namesOf(open.pair)}: ${open.answer === null ? open.doubt! : `${open.answer.reason!} ${placeOf(open)}`}`,
      };
    return {
      type: "met",
      by: "proof",
      remains: {
        value: findings.reduce(
          (most, { pair, answer }) => Math.max(most, pair.gap - answer!.least),
          0,
        ),
        unit: "m",
      },
    };
  }

  function missed(breach: IBreach): IAutoMovieStagingOutcome {
    const { finding, short } = breach;
    const remains: IAutoMovieQuantity = { value: short, unit: "m" };
    const { counted } = finding.coordinates;
    if (
      counted.every((one) => rig.coordinates[one]!.least === rig.coordinates[one]!.most)
    )
      return { type: "impossible", remains, against: [], reason: `Nothing moves ${namesOf(finding.pair)} against each other, so they stand like this in every pose.` };
    return { type: "nearest", remains, against: limitsAt(breach) };
  }

  /** The ends of the ranges at which the parameters stand in a pose, as finely as it was looked for. */
  function limitsAt(
    { finding: { box, resolution }, worst }: IBreach,
  ): readonly IAutoMovieStagingOpponentLimit[] {
    return box!.parameters.flatMap((coordinate, index) => {
      const { least, most, unit } = rig.coordinates[coordinate]!;
      // A coordinate that moves neither part holds nothing back.
      if (resolution[index] === Infinity) return [];
      return [least, most].filter((limit) => Math.abs(worst.at[index]! - limit) <= resolution[index]!)
        .map((limit) => limitOf(rig.rig.id, coordinateName(rig, coordinate), "range", limit, unit));
    });
  }

  /** The loops and sums of which one at least cannot hold. */
  function conditionsOf(
    { coordinates: { loops, sums } }: IRelationFinding,
  ): readonly IAutoMovieStagingOpponentLimit[] {
    return [
      ...loops.map(({ index }) => limitOf(rig.rig.id, rig.rig.couplings![index]!.id, "hold", 0, "m")),
      ...sums.flatMap((sum) => {
        const { id: name } = rig.rig.couplings![rig.couplings.indexOf(sum)]!;
        const { unit } = rig.coordinates[sum.coordinates[0]!]!;
        return [...new Set([sum.least, sum.most])].filter((limit) => Math.abs(limit) < Infinity).map((
          limit,
        ) => limitOf(rig.rig.id, name, "range", limit, unit));
      }),
    ];
  }

  function worstOf(
    { finding: { pair, coordinates, box }, worst }: IBreach,
  ): AutoMovieKinematicsRigAsking.IWorst {
    const values: Float64Array = readBoxValues(box!, worst.at);
    return {
      a: pair.a.name,
      b: pair.b.name,
      at: coordinates.counted.map((coordinate) => ({
        coordinate,
        value: values[coordinate]!,
      })),
      distance: worst.distance - pair.drawn,
    };
  }

  function namesOf({ a, b }: IRelationPair): string {
    return `"${a.name}" and "${b.name}"`;
  }

  /** Name the first part of the box that is open, which is all of it when no part is told. */
  function placeOf({ box, answer }: IRelationFinding): string {
    const { from, to } = answer!.spans[0] ??
      { from: box!.domain.map((range) => range.from), to: box!.domain.map((
      range,
    ) => range.to) };
    return `Open: ${box!.parameters.map((coordinate, index) => `"${coordinateName(rig, coordinate)}" from ${from[index]!} to ${to[index]!}`).join(", ")}.`;
  }
}

/** One pose that misses a gap, with what it belongs to. */
interface IBreach {
  readonly finding: IRelationFinding;
  readonly worst: AutoMoviePhysicsClearanceProof.IWorst;
  /** Metres that are missing. */
  readonly short: number;
}
