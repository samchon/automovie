import type { IAutoMovieStaging } from "@automovie/interface";

import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { createHorseRig } from "./createHorseRig";
import { createStickRig } from "./createStickRig";
import { facingInto } from "./facingInto";
import { goalOnHeight } from "./goalOnHeight";
import { goalOnValue } from "./goalOnValue";
import { keepRoot } from "./keepRoot";
import { meetAt } from "./meetAt";
import { momentAt } from "./momentAt";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { spanOf } from "./spanOf";
import { standHooves } from "./standHooves";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import type { TrialVariant } from "./TrialVariant";

/**
 * A horse that stands lifts a stick by 0.4 m in its mouth.
 *
 * Both angles of the neck are test data. They stand for an author who knows only
 * that it is low and then high.
 */
export function createHorseHold(withers: number, variant: TrialVariant): IAutoMovieStaging {
  const w: number = withers;
  const neck = [{ at: "rise", value: 45 }, { at: "top", value: 15 }] as const;
  return {
    ...TRIAL_SETTING, id: "horse-hold", end: atMoment("end"),
    bodies: [
      placeGround(),
      placeBody("horse", createHorseRig(w), {
        place: { position: { x: 0, y: 0.7 * w, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        values: [{ of: "neckRoot", axis: "bend", value: neck[0].value }],
      }),
      placeBody("stick", createStickRig(), {
        in: facingInto(onBody("horse", "mouth")), place: { position: { x: 0, y: -0.01, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
      }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("rise", 0.5), momentAt("top", 2.5), momentAt("end", 3),
      ...standHooves(), keepRoot("horse"),
      meetAt("bites", spanOf(atMoment("begin")), onBody("horse", "mouth"), onBody("stick", "grip")),
      goalOnHeight("low", atMoment("rise"), onBody("stick"), 0.55 * w),
      goalOnHeight("high", atMoment("top"), onBody("stick"), 0.55 * w + 0.4),
      ...neck.map(({ at, value }) => goalOnValue({ id: `${at}Neck`, at: atMoment(at), body: "horse", of: "neckRoot", axis: "bend", value, spread: 10 })),
      ...(variant === "bare" ? [] : [baseOf("neck", "horse", spanOf(atMoment("begin")), neck.map(({ at, value }) => ({
        at: atMoment(at), values: [{ of: "neckRoot", axis: "bend", value }],
      })))]),
    ],
  };
}
