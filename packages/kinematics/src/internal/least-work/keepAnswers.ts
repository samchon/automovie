import type { IAutoMovieMotionInterval, IAutoMovieResolvedMass } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { sameContent } from "../frame-reading/sameContent";
import { tracksAlike } from "../frame-reading/tracksAlike";
import type { IBodyChanges } from "./IBodyChanges";
import type { IFindings } from "./IFindings";
import type { IRequirement } from "./IRequirement";
import { curveChanges } from "./curveChanges";
import { cutAnswer } from "./cutAnswer";
import { findChanges } from "./findChanges";
import { readsChange } from "./readsChange";
import { wantedPlace } from "./wantedPlace";

/**
 * Prepare to give the answers of the last look that still stand.
 *
 * @returns Gives the answer to the requirement with a number in one of the two lists, or
 *   `null` where it has to be tested: on a first look, where something that it reads is
 *   not what it was, and where an answer with a miss reaches behind the end of a look that ends earlier.
 */
export function keepAnswers(
  props: AutoMovieKinematicsBaseChecking.IProps,
): (
  list: Exclude<keyof IAnswers, "clearances">,
  number: number,
  read: IRead,
  window?: IAutoMovieMotionInterval,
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
    all.filter(({ load }): boolean => load === null).map(
      ({ bodies, interval }) => ({ bodies, interval }),
    );
  const flown: boolean = sameContent(flights(last.masses), flights(masses));
  // Index the pieces only when a change abuts a frame hold. A change of
  // holder or of the partition already invalidates the body's whole time.
  let byBody: IAutoMovieMotionInterval[][] | null | undefined;
  const covers = (body: number, time: IAutoMovieMotionInterval): boolean => {
    if (byBody === undefined) {
      // Detached links have curves outside the root and coordinate comparison.
      if (last.pieces.some((one) => one.parted?.length) || pieces.some((one) => one.parted?.length))
        byBody = null;
      else {
        byBody = staging.bodies.map(() => []);
        for (const one of pieces) byBody[one.body]!.push(one.interval);
      }
    }
    if (byBody === null) return false;
    const parts = byBody[body]!;
    // Match poseBody's last covering piece on the right and first on the left.
    let first: IAutoMovieMotionInterval | undefined;
    let final: IAutoMovieMotionInterval | undefined;
    for (const part of parts) {
      if (part.start <= time.start && time.start <= part.end) first = part;
      if (part.start <= time.end && time.end <= part.end) final ??= part;
    }
    return first?.start === time.start && first.end > time.start &&
      final?.end === time.end && final.start < time.end;
  };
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
    window,
  ) => {
    const known: IFindings | undefined = last.checked.answers[list][number];
    const rule = window === undefined || statement < 0 ? undefined : staging.statements[statement]!.statement;
    // A frame hold samples its start from the right and its end from
    // the left. Touch speeds, isolated seconds and rolling have other reads.
    const inside = rule?.type === "relation" && rule.meet === "frames" &&
      window !== undefined && window.start < window.end &&
      window.start === interval.start && window.end === interval.end;
    if (
      known === undefined ||
      (flies === true && !flown) ||
      readsChange(
        changes,
        reads,
        [interval, ...anchors],
        inside ? (body) => covers(body, interval) : undefined,
      )
    )
      return null;
    if (
      statement >= 0 &&
      !tracksAlike(staging.statements[statement]!.frames, last.tracks ?? [], props.tracks ?? [])
    )
      return null;
    return target === undefined || wantedAlike(statement, target)
      ? cutAnswer(known, props.interval.end)
      : null;
  };
}
type IAnswers = AutoMovieKinematicsBaseChecking.IAnswers;

type IWanted = AutoMovieKinematicsBaseChecking.IWanted;

/** What a requirement reads of what is handed to a look. */
type IRead = Pick<IRequirement, "statement" | "reads" | "interval" | "anchors" | "target" | "flights">;
