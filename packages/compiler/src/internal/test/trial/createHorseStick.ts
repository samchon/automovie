import type { IAutoMovieStaging, IAutoMovieStagingGoal, IAutoMovieStagingValue } from "@automovie/interface";

import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { createHorseRig } from "./createHorseRig";
import { createStickRig } from "./createStickRig";
import { goalOnPlace } from "./goalOnPlace";
import { goalOnTilt } from "./goalOnTilt";
import { goalOnValue } from "./goalOnValue";
import { keepRoot } from "./keepRoot";
import { meetAt } from "./meetAt";
import { momentAt } from "./momentAt";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { placeStand } from "./placeStand";
import { spanOf } from "./spanOf";
import { standHooves } from "./standHooves";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import type { TrialSide } from "./TrialSide";
import type { TrialVariant } from "./TrialVariant";

/**
 * A horse takes a stick from one stand and lays it on another one 0.6 m beside it.
 *
 * Its seconds, the places of the stands and the bend of the neck are test data. The
 * turn of the neck is the direction of each stand from the root of the neck.
 *
 * @param from The side on which the stick lies first.
 */
export function createHorseStick(withers: number, variant: TrialVariant, from: TrialSide): IAutoMovieStaging {
  const w: number = withers;
  const first: number = from === "left" ? 1 : -1;
  const [aside, ahead, high]: readonly [number, number, number] = [0.3, 0.75 * w, 0.6 * w];
  const turn: number = (Math.atan2(aside, ahead - 0.4065 * w) * 180) / Math.PI;
  const neck = (sign: number, bend: number): readonly IAutoMovieStagingValue[] => [
    { of: "neckRoot", axis: "turn", value: sign * turn }, { of: "neckRoot", axis: "bend", value: bend },
  ];
  const above = (id: string, sign: number): IAutoMovieStagingGoal =>
    goalOnPlace(`${id}Place`, atMoment(id), onBody("stick"), { x: sign * aside, y: high + 0.21, z: ahead });
  const stated = (at: "bite" | "lay", sign: number): readonly IAutoMovieStagingGoal[] => [
    goalOnValue({ id: `${at}Turn`, at: atMoment(at), body: "horse", of: "neckRoot", axis: "turn", value: sign * turn, spread: 10 }),
    goalOnValue({ id: `${at}Bend`, at: atMoment(at), body: "horse", of: "neckRoot", axis: "bend", value: 45, spread: 10 }),
  ];
  return {
    ...TRIAL_SETTING, id: "horse-stick", end: atMoment("home"),
    bodies: [
      placeGround(),
      placeStand("standA", { x: first * aside, y: high, z: ahead }, { x: 0.1, z: 0.1 }),
      placeStand("standB", { x: -first * aside, y: high, z: ahead }, { x: 0.1, z: 0.1 }),
      placeBody("horse", createHorseRig(w), { place: { position: { x: 0, y: 0.7 * w, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      placeBody("stick", createStickRig(), {
        in: onBody("standA", "top"), place: { position: { x: 0, y: 0.01, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
      }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("bite", 1.5), momentAt("lift", 2.2), momentAt("over", 3.7), momentAt("lay", 4.4), momentAt("home", 5.9),
      ...standHooves(), keepRoot("horse"),
      meetAt("onA", spanOf(atMoment("begin"), atMoment("bite", 0.05)), onBody("standA", "top"), onBody("stick", "under")),
      meetAt("bites", spanOf(atMoment("bite"), atMoment("lay")), onBody("horse", "mouth"), onBody("stick", "grip"), {
        hold: { turnX: { type: "kept", at: atMoment("bite") }, turnY: { type: "kept", at: atMoment("bite") }, turnZ: { type: "kept", at: atMoment("bite") } },
        begin: { over: 0, clear: 0.05 }, end: { over: 0, clear: 0.05 },
      }),
      meetAt("onB", spanOf(atMoment("lay", -0.05)), onBody("standB", "top"), onBody("stick", "under"), {
        hold: { turnX: { type: "open" }, turnY: { type: "open" } },
      }),
      above("lift", first), above("over", -first),
      goalOnTilt("level", spanOf(atMoment("bite"), atMoment("lay")), onBody("stick"), { x: 1, y: 0, z: 0 }, { least: 89, most: 91 }),
      ...stated("bite", first), ...stated("lay", -first),
      ...(variant === "bare" ? [] : [baseOf("neck", "horse", spanOf(atMoment("begin")), [
        { at: atMoment("begin"), values: neck(0, 0) }, { at: atMoment("bite"), values: neck(first, 45) },
        { at: atMoment("lay"), values: neck(-first, 45) }, { at: atMoment("home"), values: neck(0, 0) },
      ])]),
    ],
  };
}
