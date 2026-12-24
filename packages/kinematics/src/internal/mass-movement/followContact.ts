import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IContactRound } from "./IContactRound";
import type { IMovementSource } from "./IMovementSource";
import type { IRelationSide } from "./IRelationSide";
import type { ISitePlace } from "./ISitePlace";
import { findBodyPieces } from "./findBodyPieces";
import { fitContactWay } from "./fitContactWay";
import { liesWhole } from "./liesWhole";
import { moveContactBearer } from "./moveContactBearer";
import { takeRelationSide } from "./takeRelationSide";

/**
 * Tell how a contact goes over an interval, from the second at which it was read.
 *
 * A round side touches below the point about which it turns, so the contact shifts with that point
 * and does not turn, whichever side bears. One that slides goes with the borne side as long as that
 * lies on the bearing one as a whole. Every other contact goes with what bears it. So does one
 * whose better way is not known.
 *
 * @param sides The bearing side, then the borne one.
 * @param places Both of them at that second.
 * @param corners Those of the contact at that second, in the world.
 * @param slides Whether it slides at any second of the interval.
 */
export function followContact(
  producer: string,
  source: IMovementSource,
  interval: IAutoMovieMotionInterval,
  second: number,
  sides: readonly [IRelationSide, IRelationSide],
  places: readonly [ISitePlace, ISitePlace],
  corners: readonly IAutoMovieVector3[],
  round: IContactRound | null,
  slides: boolean,
): Way {
  const { staging, pieces } = source;
  const { tolerance } = staging.staging;
  const move = (side: IRelationSide): Way => moveContactBearer(
    producer,
    source,
    interval,
    second,
    side,
    corners,
    tolerance,
  );
  const borne: Way = move(sides[0]);
  if (!borne.success) return borne;
  if (
    round &&
    round.pair.round.body >= 0 &&
    findBodyPieces(pieces, round.pair.round.body, interval)?.place
  ) {
    const flat: Way = round.borne ? borne : move(sides[1]);
    const side: IAutoMovieStagingResult<IRelationSide> = takeRelationSide(
      staging,
      round.pair.round,
    );
    if (!flat.value?.attitude && side.success) {
      const rolled: Way = fitContactWay(
        producer,
        source,
        interval,
        second,
        side.value,
        corners,
        tolerance,
        false,
      );
      if (rolled.success) return rolled;
    }
    return borne;
  }
  if (!slides || !liesWhole(places[0], places[1], corners, tolerance.distance))
    return borne;
  const own: Way = move(sides[1]);
  return own.success ? own : borne;
}

type Way = IAutoMovieStagingResult<IAutoMovieResolvedPieces | null>;
