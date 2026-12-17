import { AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
} from "@automovie/interface";

import { prepareHumanBodyFitFit } from "../../body-fit/prepareHumanBodyFitFit";
import type { IContact } from "./IContact";
import type { IMovable } from "./IMovable";
import type { IPhase } from "./IPhase";
import type { IPin } from "./IPin";
import { movables } from "./movables";

/**
 * Lay the half-open contact phases in normalized plan time. A phase with the
 * same ordered set of coordinates reads the same prepared fitter. Its
 * posture, centre and anchor goals still come from the sampled pose.
 */
export function preparePhases(
  body: IAutoMovieMotionHumanBody,
  window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
  contacts: readonly IContact[],
  pins: readonly IPin[],
): (ratio: number) => IPhase | undefined {
  const boundaries: readonly number[] = Array.from(
    new Set(
      contacts.flatMap(({ contact }: IContact): number[] =>
        contact.end >= 1 ? [contact.start] : [contact.start, contact.end],
      ),
    ),
  ).sort((a, b) => a - b);
  const movable: readonly IMovable[] = movables(window, contacts, pins);
  const active: readonly (readonly IContact[])[] = boundaries.map(
    (ratio: number): readonly IContact[] =>
      contacts.filter(({ open }: IContact): boolean => open(ratio)),
  );
  const bearing: readonly (readonly IContact[])[] = active.map(
    (list: readonly IContact[]): readonly IContact[] =>
      list.filter(({ bears }: IContact): boolean => bears),
  );
  // The coordinates each bearing phase moves, one bit per movable in order.
  const coordinates: readonly bigint[] = boundaries.map(
    (ratio: number, phase: number): bigint => {
      let set: bigint = 0n;
      if (bearing[phase]!.length !== 0)
        for (const [index, { open }] of movable.entries())
          if (open(ratio)) set |= 1n << BigInt(index);
      return set;
    },
  );
  // The bearing phases ordered by their coordinate set, then by time: each
  // run of one set shares the fitter prepared for its first phase.
  const order: readonly number[] = boundaries
    .map((_: number, phase: number): number => phase)
    .filter((phase: number): boolean => bearing[phase]!.length !== 0)
    .sort((a: number, b: number): number =>
      coordinates[a]! < coordinates[b]!
        ? -1
        : coordinates[a]! > coordinates[b]!
          ? 1
          : a - b,
    );
  const fits: ReturnType<typeof prepareHumanBodyFitFit>[] = [];
  for (const [rank, phase] of order.entries()) {
    const previous: number | undefined = order[rank - 1];
    fits[phase] =
      previous !== undefined && coordinates[previous] === coordinates[phase]
        ? fits[previous]!
        : prepareHumanBodyFitFit({
            body,
            variables: movable
              .filter(
                (_: IMovable, index: number): boolean =>
                  ((coordinates[phase]! >> BigInt(index)) & 1n) === 1n,
              )
              .map(
                (
                  { variable }: IMovable,
                ): IAutoMovieMotionHumanJacobian.IVariable =>
                  variable,
              ),
          });
  }
  const phases: readonly (IPhase | undefined)[] = boundaries.map(
    (_: number, phase: number): IPhase | undefined =>
      bearing[phase]!.length === 0
        ? undefined
        : {
            active: active[phase]!,
            bearing: bearing[phase]!,
            fit: fits[phase]!,
          },
  );
  const after: (ratio: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(
      boundaries.length,
      (index: number): number => boundaries[index]!,
    );
  return (ratio) => phases[after(ratio) - 1];
}
