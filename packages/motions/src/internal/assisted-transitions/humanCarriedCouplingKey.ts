import type {
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanCarried,
} from "@automovie/interface";
import type { Taken } from "./Taken";
import { HUMAN_CARRIED_COUPLING_HOLDS } from "./HUMAN_CARRIED_COUPLING_HOLDS";
import type { Grip } from "./Grip";
import { HUMAN_CARRIED_COUPLING_NEARER } from "./HUMAN_CARRIED_COUPLING_NEARER";

/**
 * A named carry's key: its row's resting regions, turn, tip, legs and clings,
 * each hold gripping the carry's borne region, or locking with its own or
 * the other bearer's wrist under one, and waiting at the row's own place (a
 * hand seat names no resting regions, its body resting on the locks), the
 * carry's nearer grips, and a drag's floor contact (the armpit, collar and
 * ankle drags drag the borne body, its lowest region bearing on the floor).
 * Parameter carry: The carry.
 * Parameter rows: The carries' rows (`HumanCarried.CARRIES`), passed by the
 * caller so this file does not import its consumer.
 * Returns: The key.
 */
export function humanCarriedCouplingKey(
  carry: IAutoMovieMotionHumanCarried.Carry,
  rows: Readonly<
    Record<
      IAutoMovieMotionHumanCarried.Carry,
      IAutoMovieMotionHumanCarried.IRow
    >
  >,
): IAutoMovieMotionHumanBearing.ICoupleKey {
  const row: IAutoMovieMotionHumanCarried.IRow = rows[carry];
  const hold = (
    index: 0 | 1,
  ): IAutoMovieMotionHumanBearing.ICoupleHold | null => {
    const place: IAutoMovieMotionHumanCarried.IHold | null =
      row.holds[index] ?? null;
    const taken: Taken | null = HUMAN_CARRIED_COUPLING_HOLDS[carry][index] ?? null;
    return place === null || taken === null
      ? null
      : {
          grips:
            typeof taken === "string"
              ? { type: "borne", region: taken }
              : taken,
          place: { region: place.region, offset: place.offset },
          ...(place.fingers === undefined ? {} : { fingers: place.fingers }),
          ...(place.shape === undefined ? {} : { shape: place.shape }),
        };
  };
  // A hand seat rests the body on its locked hands alone.
  const seat: boolean = locks(HUMAN_CARRIED_COUPLING_HOLDS[carry][0]) || locks(HUMAN_CARRIED_COUPLING_HOLDS[carry][1]);
  const nearer: readonly Grip[] | undefined = HUMAN_CARRIED_COUPLING_NEARER[carry];
  return {
    ...(seat ? {} : { rests: row.mine, on: row.theirs }),
    turn: row.turn,
    pitch: row.pitch,
    legs: row.legs,
    ...(row.straddles === undefined ? {} : { straddles: row.straddles }),
    ...(row.arms === undefined ? {} : { arms: row.arms }),
    clings: row.clings,
    holds: [hold(0), hold(1)],
    ...(nearer === undefined ? {} : { nearer }),
    ...(carry === "armpitDrag" ||
    carry === "collarDrag" ||
    carry === "ankleDrag"
      ? { ground: true }
      : {}),
    ...(row.rise === undefined ? {} : { rise: row.rise }),
  };
}

/**
 * Whether a bearer's hand locks with a wrist, its own or the other bearer's.
 */
function locks(taken: Taken | null): boolean {
  return taken !== null && typeof taken !== "string" && taken.at !== undefined;
}
