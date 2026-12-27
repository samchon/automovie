import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IBodyCurves } from "./IBodyCurves";
import type { ReportFinding } from "./ReportFinding";
import { gatherParts } from "./gatherParts";
import { holdValue } from "./holdValue";
import { joinCurves } from "./joinCurves";
import { leadingLink } from "./leadingLink";
import { overlaps } from "./overlaps";
import { partLinks } from "./partLinks";
import { standsStill } from "./standsStill";

/**
 * The curves of a body that is still being solved, over an interval in which one thing
 * holds it and none of its links comes off, or `null` with the fault in the report.
 *
 * Entries that follow each other are joined. Two that state one second are a movement and
 * its correction, whose sum has to be folded before anything reads it.
 */
export function solvedCurves(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  { start, end }: IAutoMovieMotionInterval,
  report: ReportFinding,
): IBodyCurves | null {
  const { id, rig } = staging.bodies[body]!;
  const own: readonly IAutoMovieResolvedPieces[] = pieces.filter((one) => one.body === body).sort(
    (a, b) => a.interval.start - b.interval.start,
  );
  const during = (
    listed: readonly IAutoMovieResolvedPieces[],
  ): readonly IAutoMovieResolvedPieces[] =>
    start < end
      ? listed.filter(({ interval }) => overlaps(interval, { start, end }))
      : listed
          .filter(
            ({ interval }) => interval.start <= start && interval.end >= start,
          )
          .slice(-1);
  const entries: readonly IAutoMovieResolvedPieces[] = during(
    partLinks(id, during(own), report),
  );
  const refuse = (
    kind: "missing" | "conflict",
    value: readonly number[],
    expected: string,
    reason: string,
    fix: string,
  ): null => {
    report({
      kind,
      segments: ["movement", "pieces"],
      value: [...value],
      expected,
      reason,
      fix,
    });
    return null;
  };
  const missing = (from: number, to: number, what: string): null =>
    refuse(
      "missing",
      [from, to],
      `Curves of ${what} of ${id} from ${from} to ${to} s`,
      `Nothing states ${what} of ${id} from ${from} to ${to} s.`,
      "Give its movement over the whole interval.",
    );
  let reached: number = start;
  for (
    const [index, { interval, holder, place, attitude, parted }] of
    entries.entries()
  ) {
    if (interval.start > reached)
      return missing(reached, interval.start, "the movement");
    if (index > 0 && interval.start < reached)
      return refuse("conflict", [interval.start, reached], `One movement of ${id} at each second`, `Two movements of ${id} are stated from ${interval.start} to ${Math.min(reached, interval.end)} s.`, "Fold a correction into its movement first.");
    if (holder !== entries[0]!.holder)
      return refuse("conflict", [body, interval.start], `One holder of ${id} from ${start} to ${end} s`, `What holds ${id} changes at ${interval.start} s, inside the interval.`, "Cut the interval at that second.");
    if (parted?.length !== entries[0]!.parted?.length)
      return refuse("conflict", [body, interval.start], `The same links on ${id} from ${start} to ${end} s`, `A link of ${id} comes off at ${interval.start} s, inside the interval.`, "Cut the interval at that second.");
    if (!place || !attitude)
      return missing(interval.start, interval.end, "the root");
    reached = interval.end;
  }
  if (!entries.length || reached < end)
    return missing(reached, end, "the movement");
  const { holder, still, coordinates, parted }: IAutoMovieResolvedPieces =
    entries[0]!;
  const leader: ReturnType<typeof leadingLink> = holder < 0
    ? { body: -1, link: -1 }
    : leadingLink(staging, holder, body);
  if (holder >= 0 && leader.body < 0)
    return refuse("conflict", [body, holder], `A holder of ${id} that is a link of a body`, `The statement ${holder} that holds ${id} names no link of another body.`, "Ask the reading of holders who holds the body, and give its curves in that frame.");

  const join = (
    curveOf: (entry: IAutoMovieResolvedPieces) => IAutoMovieStagedCurve,
    name: string,
  ): IAutoMovieStagedCurve =>
    joinCurves(gatherParts(entries, curveOf, `${name} of ${id}`, report));
  const alone: boolean = entries.length === 1;
  return {
    body,
    still,
    holder,
    carrier: leader.body,
    link: leader.link,
    interval: { start, end },
    place: join((entry) => entry.place!, "the place of the root"),
    attitude: join((entry) => entry.attitude!, "the attitude of the root"),
    ...(parted && {
      parted: parted.map(({ link }) => {
        const own = (kind: "place" | "attitude"): IAutoMovieStagedCurve =>
          join(
            (entry) => entry.parted!.find((one) => one.link === link)![kind],
            `the ${kind} of the link ${link}`,
          );
        return { link, place: own("place"), attitude: own("attitude") };
      }),
    }),
    coordinates: alone
      ? coordinates
      : rig.coordinates.map(({ of }, index) =>
          standsStill(entries, index) ? null : join(
            (entry) => entry.coordinates[index] ?? holdValue("scalar", [entry.still[index]!], entry.interval),
            `the coordinate ${of}`,
          ),
        ),
  };
}
