import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieRigCouplingSum,
  IAutoMovieRigCouplingTable,
  IAutoMovieRigRange,
  IAutoMovieStagingCouplingMember,
} from "@automovie/interface";

import type { IMirroredMember } from "./IMirroredMember";

type Member = IAutoMovieStagingCouplingMember;
type Tie =
  | Omit<IAutoMovieRigCouplingSum<Member>, "id">
  | Omit<IAutoMovieRigCouplingTable<Member>, "id">;

/**
 * State the same tie between the images of its members.
 *
 * A value `v` is `f v + o` in the image, so each member is read as `(v' - o) / f` there. The
 * slack of a sum stays the same number, and with it its range and where it is caught. That of a
 * table is one of its follower and changes as this one does.
 *
 * @param imageOf Gives the image of a member. Its path starts at the tie.
 */
export function mirrorTie(
  tie: Tie,
  imageOf: (member: Member, path: Reading.ReadingPath) => IMirroredMember<Member>,
): Tie {
  const held = tie.while === undefined
    ? {}
    : {
        while: tie.while.map(({ coordinate, range }, index: number) => {
          const { member, factor, offset } = imageOf(coordinate, [
            "while",
            index,
            "coordinate",
          ]);
          return { coordinate: member, range: mapRange(range, factor, offset) };
        }),
      };
  if (tie.type === "table") {
    const leader: IMirroredMember<Member> = imageOf(tie.leader, ["leader"]);
    const follower: IMirroredMember<Member> = imageOf(tie.follower, [
      "follower",
    ]);
    return {
      ...tie,
      ...held,
      leader: leader.member,
      follower: follower.member,
      rows: tie.rows
        .map((row) => ({
          leader: leader.factor * row.leader + leader.offset,
          follower: follower.factor * row.follower + follower.offset,
        }))
        .sort((a, b): number => a.leader - b.leader),
      ...(tie.oneWay !== undefined && {
        oneWay: {
          ...(tie.oneWay.pitch !== undefined && {
            pitch: Math.abs(follower.factor) * tie.oneWay.pitch,
          }),
          toward: follower.factor > 0 ? tie.oneWay.toward : OTHER[tie.oneWay.toward],
        },
      }),
    };
  }
  return {
    ...tie,
    ...held,
    terms: tie.terms.flatMap((term, index: number): readonly Term[] => {
      const own: IMirroredMember<Member> = imageOf(term.coordinate, [
        "terms",
        index,
        "coordinate",
      ]);
      const read: Term = readImage(term, own);
      if (term.times === undefined) return [read];
      const by: IMirroredMember<Member> = imageOf(term.times, [
        "terms",
        index,
        "times",
      ]);
      const whole: Term = {
        ...read,
        factor: read.factor / by.factor,
        times: by.member,
      };
      // What the offset of the second member adds does not depend on it.
      return by.offset === 0
        ? [whole]
        : [
            whole,
            { ...read, factor: (-read.factor * by.offset) / by.factor },
          ];
    }),
    ...(tie.holds !== undefined && {
      holds: imageOf(tie.holds, ["holds"]).member,
    }),
  };
}

type Term = IAutoMovieRigCouplingSum.ITerm<Member>;

/** The factor of a term with what it reads at the image of its coordinate. */
function readImage(
  { factor, table }: Term,
  { member: coordinate, factor: side, offset }: IMirroredMember<Member>,
): Term {
  if (table === undefined && offset === 0)
    return { coordinate, factor: factor / side };
  // One round of a line that goes on is the line itself.
  const { rows, repeats }: IAutoMovieRigCouplingSum.ITable = table ?? {
    rows: [{ at: 0, value: 0 }, { at: 1, value: 1 }],
    repeats: true,
  };
  return {
    coordinate,
    factor,
    table: {
      rows: rows
        .map(({ at, value }) => ({ at: side * at + offset, value }))
        .sort((a, b): number => a.at - b.at),
      ...(repeats && { repeats }),
    },
  };
}

function mapRange(
  { least, most }: IAutoMovieRigRange,
  factor: number,
  offset: number,
): IAutoMovieRigRange {
  const [low, high]: readonly [number, number] = factor < 0
    ? [most, least]
    : [least, most];
  return { least: factor * low + offset, most: factor * high + offset };
}

const OTHER = { greater: "smaller", smaller: "greater" } as const;
