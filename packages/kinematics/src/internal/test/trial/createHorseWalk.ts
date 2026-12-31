import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieStaging,
  IAutoMovieStagingBaseRoot,
  IAutoMovieStagingKeys,
  IAutoMovieStagingRelation,
} from "@automovie/interface";

import { askBalance } from "./askBalance";
import { atEdge } from "./atEdge";
import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { createHorseRig } from "./createHorseRig";
import { HORSE_FOLDS } from "./HORSE_FOLDS";
import { HORSE_WALK } from "./HORSE_WALK";
import { meetAt } from "./meetAt";
import { momentAt } from "./momentAt";
import { offsetFrom } from "./offsetFrom";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { readHorseWalk } from "./readHorseWalk";
import { spanOf } from "./spanOf";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import type { TrialVariant } from "./TrialVariant";
import { TRIAL_WORLD } from "./TRIAL_WORLD";

/** Shares of the pass that a fore and a hind hoof stand. */
const STANCE = {
  Fore: HORSE_WALK.stance.Fore / HORSE_WALK.period,
  Hind: HORSE_WALK.stance.Hind / HORSE_WALK.period,
} as const;

/**
 * Height of the path of the trunk, share of the withers. Test data.
 *
 * The square stance has 0.7. There the elbow meets its end before a flat fore hoof
 * has done its stance, and 0.67 is the greatest height at which both sizes keep
 * every hoof.
 */
const HEIGHT: number = 0.66;

/**
 * One pass of a steady walk with the contacts that its begin and its end cut.
 *
 * Only a hoof whose stance is cut has a stated place, because the middle of what is
 * left is not the middle of its stance.
 *
 * The phase of the trunk and of the head is test data.
 *
 * @reference Rhodin et al. 2022, Animals 12:3053: the rise of the trunk by 33.4 mm at
 *   withers of 1.655 m.
 * @reference Dunbar et al. 2008, J Exp Biol 211:3889: the nod of the head by 9 degrees in
 *   all, so 4.5 to either side.
 */
export function createHorseWalk(withers: number, variant: TrialVariant): IAutoMovieStaging {
  const w: number = withers;
  const { speed, period } = readHorseWalk(w);
  const last: number = 0.75 + STANCE.Hind;
  const lowest: number = (0.5 + STANCE.Fore - 1) / 2;
  const cut = (index: number, id: string, landed: number, during: IAutoMovieStagingRelation["during"]): IAutoMovieStagingRelation => {
    const { side, place } = HORSE_WALK.landing[index] ?? HORSE_WALK.landing[0];
    const middle: number = (landed + STANCE[place] / 2) * speed * period;
    return meetAt(
      id, during,
      offsetFrom(onBody("ground", "floor"), { x: (side === "left" ? 1 : -1) * 0.105 * w, y: 0, z: middle + (place === "Fore" ? 0.4065 : -0.4065) * w }),
      onBody("horse", `${side}${place}Hoof`), { hold: {} },
    );
  };
  const bob = (share: number): number => -AutoMovieGeometryMath.cos(4 * Math.PI * (share - lowest));
  const beats: readonly number[] = [0, ...[0, 1, 2, 3, 4, 5].map((half) => lowest + half / 4), last].filter((share) => share <= last);
  const folds: readonly IAutoMovieStagingKeys.IKey[] = HORSE_WALK.landing.flatMap(({ side, place, share }) => {
    const swing: number = 1 - STANCE[place];
    const key = (at: number, size: number): IAutoMovieStagingKeys.IKey => ({
      at: atMoment("begin", at * period),
      values: HORSE_FOLDS[place].map(({ of, axis, value }) => ({ of: `${side}${of}`, axis, value: size * value })),
    });
    return [share - 1, share, share + 1].flatMap((landed) => {
      const lifted: number = landed - swing;
      const inside = [0, last].filter((at) => at > lifted && at < landed).map((at) => key(at, (1 - AutoMovieGeometryMath.cos((2 * Math.PI * (at - lifted)) / swing)) / 2));
      const whole = [{ at: lifted, size: 0 }, { at: lifted + swing / 2, size: 1 }, { at: landed, size: 0 }];
      return [...whole.filter(({ at }) => at >= 0 && at <= last).map(({ at, size }) => key(at, size)), ...inside];
    });
  });
  const nod: readonly IAutoMovieStagingKeys.IKey[] = beats.map((share) => ({
    at: atMoment("begin", share * period), values: [{ of: "poll", axis: "bend", value: 4.5 * bob(share) }],
  }));
  const root: IAutoMovieStagingBaseRoot = {
    keys: beats.map((share) => ({
      at: atMoment("begin", share * period),
      place: { position: { x: 0, y: 0.0101 * w * bob(share), z: 0 }, rotation: TRIAL_ORIGIN.rotation },
    })),
  };
  return {
    ...TRIAL_SETTING, id: "horse-walk", end: atMoment("end"),
    bodies: [
      placeGround(),
      placeBody("horse", createHorseRig(w), {
        place: { position: { x: 0, y: (HEIGHT + (variant === "bare" ? 0 : 0.0101 * bob(0))) * w, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        velocity: { linear: { x: 0, y: 0, z: speed } },
      }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", last * period),
      {
        type: "cycle", id: "walk", from: atMoment("begin"), until: { type: "passes", count: 1 },
        period: { least: period, most: period },
        members: HORSE_WALK.landing.map(({ side, place, share }) => ({
          phase: share,
          statements: [meetAt(
            `${side}${place}Stands`, spanOf(atEdge("walk", "begin"), atEdge("walk", "begin", STANCE[place] * period)),
            onBody("ground", "floor"), onBody("horse", `${side}${place}Hoof`),
          )],
        })),
      },
      askBalance("horse"),
      cut(3, "leftHindBefore", -0.25, spanOf(atMoment("begin"), atMoment("begin", (STANCE.Hind - 0.25) * period))),
      cut(2, "rightForeBefore", -0.5, spanOf(atMoment("begin"), atMoment("begin", (STANCE.Fore - 0.5) * period))),
      cut(0, "leftForeAfter", 1, spanOf(atMoment("begin", period))),
      cut(1, "rightHindAfter", 1.25, spanOf(atMoment("begin", 1.25 * period))),
      {
        type: "path", id: "travels", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "even", ramp: 0 },
        course: {
          type: "points", frame: onBody("horse"), in: TRIAL_WORLD,
          points: [
            { place: { x: 0, y: HEIGHT * w, z: 0 }, velocity: { x: 0, y: 0, z: speed } },
            { place: { x: 0, y: HEIGHT * w, z: last * period * speed }, velocity: { x: 0, y: 0, z: speed } },
          ],
          attitude: { type: "keyed", keys: [{ at: atMoment("begin"), rotation: TRIAL_ORIGIN.rotation }] },
        },
      },
      ...(variant === "bare" ? [] : [baseOf("strides", "horse", spanOf(atMoment("begin")), [...folds, ...nod], { root })]),
    ],
  };
}
