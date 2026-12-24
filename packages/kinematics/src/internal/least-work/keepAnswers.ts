import type { IAutoMovieResolvedMass } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { sameContent } from "../frame-reading/sameContent";
import { tracksAlike } from "../frame-reading/tracksAlike";
import type { IBodyChanges } from "./IBodyChanges";
import type { IFindings } from "./IFindings";
import type { IRequirement } from "./IRequirement";
import { curveChanges } from "./curveChanges";
import { findChanges } from "./findChanges";
import { readsChange } from "./readsChange";
import { wantedPlace } from "./wantedPlace";

/**
 * Prepare to give the answers of the last look that still stand.
 *
 * @returns Gives the answer to the requirement with a number in one of the two lists, or
 *   `null` where it has to be tested: on a first look, and where something that it reads is
 *   not what it was.
 */
export function keepAnswers(
  props: AutoMovieKinematicsBaseChecking.IProps,
): (
  list: Exclude<keyof IAnswers, "clearances">,
  number: number,
  read: IRead,
) => IFindings | null {
  const { staging, pieces, masses, last } = props;
  if (last === null) return () => null;
  const changes: readonly IBodyChanges[] = findChanges(
    last.pieces,
    pieces,
    staging.bodies.length,
  );
  const flights = (
    all: readonly IAutoMovieResolvedMass[],
  ): readonly unknown[] =>
    all.filter(({ loads }): boolean => loads.length === 0).map(
      ({ bodies, interval }) => ({ bodies, interval }),
    );
  const flown: boolean = sameContent(flights(last.masses), flights(masses));
  const wantedAlike = (number: number, target: number): boolean => {
    const [was, is]: readonly (IWanted | null)[] = [
      wantedPlace({ staging, wanted: last.wanted }, number, target),
      wantedPlace(props, number, target),
    ];
    if (!was || !is) return was === is;
    return curveChanges(was.place, is.place, props.interval).length === 0 &&
      curveChanges(was.attitude, is.attitude, props.interval).length === 0;
  };
  return (
    list,
    number,
    { statement, reads, interval, anchors, target, flights: flies },
  ) => {
    const known: IFindings | undefined = last.checked.answers[list][number];
    if (
      known === undefined ||
      (flies === true &&
      !flown) ||
      readsChange(changes, reads, [interval, ...anchors])
    )
      return null;
    if (
      statement >= 0 &&
      !tracksAlike(staging.statements[statement]!.frames, last.tracks ?? [], props.tracks ?? [])
    )
      return null;
    return target === undefined || wantedAlike(statement, target)
      ? known
      : null;
  };
}
type IAnswers = AutoMovieKinematicsBaseChecking.IAnswers;

type IWanted = AutoMovieKinematicsBaseChecking.IWanted;

/** What a requirement reads of what is handed to a look. */
type IRead = Pick<IRequirement, "statement" | "reads" | "interval" | "anchors" | "target" | "flights">;
