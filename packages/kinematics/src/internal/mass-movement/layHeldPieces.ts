import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IHeldCut } from "./IHeldCut";
import type { IHeldPiece } from "./IHeldPiece";
import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelHold } from "./ILevelHold";
import type { IMassRepeat } from "./IMassRepeat";
import { placeMassContacts } from "./placeMassContacts";
import { referHeldPiece } from "./referHeldPiece";
import { repeatMassPlace } from "./repeatMassPlace";
import { turnsToSlide } from "./turnsToSlide";

/**
 * Tell what bears a group in each of its cells, and at both ends of each.
 *
 * Where contacts change, only those of both sides bear at that second, so that a contact
 * begins and ends without a load. Where nothing goes on over the change, both sides stand for
 * themselves and the load jumps. Beside a flight nothing bears. A thing that joins brings the
 * load of its own support with it, so all contacts after it bear at once, and before a thing
 * leaves all contacts still do.
 *
 * @param shares Whether a hold still acts behind the end of the group.
 * @param length Size of the movement, metres.
 */
export function layHeldPieces(
  group: ILevelGroup,
  cuts: readonly IHeldCut[],
  shares: (hold: ILevelHold) => boolean,
  length: number,
  tolerance: number,
): readonly IHeldPiece[] {
  const { phases, repeats, turn } = group;
  const parts: readonly Part[] = cuts.map((cut) => {
    const { holds: all, contacts } = phases[cut.phase]!;
    const holds: readonly ILevelHold[] = cut.rest ? all.filter(shares) : all;
    return {
      ...cut,
      holds,
      bears: contacts.length + holds.length > 0,
      ...referHeldPiece(group, cut, holds, length),
    };
  });

  const { turn: [[xx, xz], [zx, zz]], shift }: IMassRepeat = repeatMassPlace(
    group,
  );
  const rise: number = repeats ? turn.enter(repeats.shift).y : 0;
  const goOn = ({ x, y, z }: Vector): Vector => ({
    x: xx * x + xz * z + shift[0],
    y: y + rise,
    z: zx * x + zz * z + shift[1],
  });
  const middles = (part: Part, side: 0 | 1): readonly Vector[] =>
    placeMassContacts(group, { phase: part.phase, begin: part.begin, length: part.end - part.begin }, side * (part.end - part.begin), false).map(
      ({ corners }) => V.mean(corners),
    );

  function lay(index: number, side: 0 | 1): IHeldPiece.ISide {
    const part: Part = parts[index]!;
    const { contacts } = phases[part.phase]!;
    const all: readonly number[] = contacts.map((_, contact) => contact);
    const beyond: number = index + (side ? 1 : -1);
    const wraps: boolean = beyond < 0 || beyond === parts.length;
    if (wraps && !repeats)
      return { contacts: all, free: false, joined: false, inside: false, slips: false };
    const other: Part = parts[wraps ? (side ? 0 : parts.length - 1) : beyond]!;
    const [before, after]: readonly [Part, Part] = side
      ? [part, other]
      : [other, part];
    const slips: boolean = !wraps &&
      turnsToSlide(phases[before.phase]!, phases[after.phase]!, side ? part.end : part.begin);
    if (!wraps && other.phase === part.phase)
      return { contacts: all, free: false, joined: true, inside: true, slips };
    const { joins } = phases[(side ? other : part).phase]!;
    if (!other.bears) {
      const free: boolean = side === 1 || !joins.length;
      return {
        contacts: free ? [] : all,
        free,
        joined: false,
        inside: false,
        slips: false,
      };
    }
    // A repeated movement meets the same places again, though not under the same number.
    const [here, there]: readonly (readonly Vector[])[] = wraps
      ? side
        ? [middles(part, 1), middles(other, 0).map(goOn)]
        : [middles(part, 0).map(goOn), middles(other, 1)]
      : [[], []];
    const common: readonly number[] = all.filter((contact) => (wraps
      ? there!.some((place) => V.distance(place, here![contact]!) <= tolerance)
      : phases[other.phase]!.contacts.some(
          ({ relation }) => relation === contacts[contact]!.relation,
        )));
    const joined: boolean = common.length > 0 ||
      part.holds.some(({ number }) => other.holds.some((
      hold,
    ) => hold.number === number));
    const whole: boolean = !joined ||
      joins.some(({ mass }) => (side ? mass < 0 : mass > 0));
    return {
      contacts: whole ? all : common,
      free: false,
      joined,
      inside: false,
      slips,
    };
  }

  return parts.map(
    (part, index): IHeldPiece => ({
      ...part,
      sides: [lay(index, 0), lay(index, 1)],
    }),
  );
}

type Part = Omit<IHeldPiece, "sides">;
