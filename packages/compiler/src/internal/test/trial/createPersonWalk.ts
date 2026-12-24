import type {
  IAutoMovieInstantReference,
  IAutoMovieStaging,
  IAutoMovieStagingGoal,
  IAutoMovieStagingInterval,
  IAutoMovieStagingRelation,
  IAutoMovieStagingStatement,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import { askBalance } from "./askBalance";
import { atEdge } from "./atEdge";
import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { createPersonRig } from "./createPersonRig";
import { goalOnValue } from "./goalOnValue";
import { meetAt } from "./meetAt";
import { momentAt } from "./momentAt";
import { offsetFrom } from "./offsetFrom";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { readWalkFigures } from "./readWalkFigures";
import { spanOf } from "./spanOf";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { TRIAL_SIDES } from "./TRIAL_SIDES";
import type { TrialSide } from "./TrialSide";
import type { TrialVariant } from "./TrialVariant";
import { TRIAL_WORLD } from "./TRIAL_WORLD";

/** Shares of a pass at which the heel leaves, the toes come down and the toes leave. */
const HEEL_OFF: number = 0.31;
const FLAT: number = 0.12;
const TOE_OFF: number = 0.62;

/**
 * Height of the hips at the begin, share of the stature. Test data.
 *
 * With one foot landed and the other one about to leave, no pose of the plain person
 * keeps both contacts from 0.49 on.
 */
const LOW: number = 0.48;

/**
 * One leg and the arm of the other side over a pass, by the share of the pass since
 * the heel landed, degrees.
 *
 * @reference Perry and Burnfield 2010, "Gait Analysis", 2nd ed., as
 *   `prepareTravelClock` in the kinematics package cites it: the hip at both ends
 *   of the stance. The knee and the arm are quoted from a second source.
 */
const SWING: readonly { readonly share: number; readonly hip?: number; readonly knee?: number; readonly arm?: number }[] = [
  { share: 0, hip: 20, knee: 5, arm: -24 },
  { share: 0.5, hip: -20, arm: 8 },
  { share: 0.73, knee: 60 },
  { share: 0.97, knee: 5 },
  { share: 1, hip: 20, knee: 5, arm: -24 },
];

/**
 * Five steps out of a steady walk, so that nobody starts or stops. It ends where the
 * right foot lands once more.
 *
 * The heels stand at stated places, and the mass is carried by its contacts alone.
 */
export function createPersonWalk(stature: number, mass: number, variant: TrialVariant): IAutoMovieStaging {
  const h: number = stature;
  const { speed, period } = readWalkFigures(h);
  const stride: number = speed * period;
  const foot: number = 0.152 * h;
  // The ankle passes under the hip when the heel leaves.
  const heelAt: number = HEEL_OFF * stride - 0.25 * foot;
  const close: number = 2.5 * period;
  const phase: Readonly<Record<TrialSide, number>> = { left: 0, right: 0.5 };
  const side = (name: TrialSide): number => (name === "left" ? 1 : -1);
  const contact = (id: string, name: TrialSide, part: "Heel" | "Toes", during: IAutoMovieStagingInterval, z: number): IAutoMovieStagingRelation => meetAt(
    id, during,
    offsetFrom(onBody("ground", "floor"), { x: side(name) * 0.0955 * h, y: 0, z: part === "Heel" ? z : z + 0.73 * foot }),
    onBody("person", `${name}${part}`),
    { hold: part === "Heel" ? { turnX: { type: "open" }, turnY: { type: "bounded", least: -15, most: 15 } } : {} },
  );
  const swing = (name: TrialSide, row: (typeof SWING)[number]): readonly IAutoMovieStagingValue[] => [
    ...(row.hip === undefined ? [] : [{ of: `${name}Hip`, axis: "x", value: row.hip }]),
    ...(row.knee === undefined ? [] : [{ of: `${name}Knee`, axis: "bend", value: row.knee }]),
    ...(row.arm === undefined ? [] : [{ of: `${name}Shoulder`, axis: "x", value: row.arm }]),
  ];
  const legs = (id: string, name: TrialSide, from: number, to: number, at: (share: number) => IAutoMovieInstantReference): IAutoMovieStagingStatement =>
    baseOf(id, "person", spanOf(at(from), at(to)), SWING.filter(({ share }) => share >= from && share <= to).map((row) => ({ at: at(row.share), values: swing(name, row) })));
  const massAt = (id: string, at: IAutoMovieInstantReference, second: number): IAutoMovieStagingGoal => ({
    type: "goal", id, location: TRIAL_LOCATION, when: { type: "moment", at },
    aim: {
      type: "frame", in: TRIAL_WORLD, frame: { type: "mass", bodies: ["person"] },
      hold: {
        x: { type: "open" }, y: { type: "open" }, z: { type: "held", value: second * speed },
        turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" },
      },
      velocity: { linear: { x: 0, y: 0, z: speed } }, speedTolerance: 0.05,
    },
  });
  const upright = (id: string, at: IAutoMovieInstantReference): readonly IAutoMovieStagingGoal[] => [
    goalOnValue({ id: `${id}Waist`, at, body: "person", of: "waist", axis: "bend", value: 0, spread: 5 }),
    goalOnValue({ id: `${id}Chest`, at, body: "person", of: "chestJoint", axis: "bend", value: 0, spread: 5 }),
  ];
  const landing = (share: number): IAutoMovieInstantReference => atEdge("walk", "begin", share * period);
  // From outside a cycle its own edge names the whole cycle, and the first pass begins with it.
  const inFirst = (share: number): IAutoMovieInstantReference => atMoment("begin", share * period);
  return {
    ...TRIAL_SETTING, id: "person-walk", end: atMoment("close"),
    bodies: [
      placeGround(),
      placeBody("person", createPersonRig(h, mass), {
        place: { position: { x: 0, y: LOW * h, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        velocity: { linear: { x: 0, y: 0, z: speed } },
      }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("last", 2 * period), momentAt("close", close),
      {
        type: "cycle", id: "walk", location: TRIAL_LOCATION, from: atMoment("begin"), until: { type: "passes", count: 2 },
        period: { least: period, most: period },
        shift: { in: onBody("ground", "floor"), by: { position: { x: 0, y: 0, z: stride }, rotation: TRIAL_ORIGIN.rotation } },
        members: TRIAL_SIDES.map(({ side: name }) => ({
          phase: phase[name],
          statements: [
            contact(`${name}Heel`, name, "Heel", spanOf(landing(0), landing(HEEL_OFF)), heelAt + phase[name] * stride),
            contact(`${name}Toes`, name, "Toes", spanOf(landing(FLAT), landing(TOE_OFF)), heelAt + phase[name] * stride),
            ...upright(name, landing(0)),
            ...(variant === "bare" ? [] : [legs(`${name}Swing`, name, 0, 1, landing)]),
          ],
        })),
      },
      // The right foot of the step before stands at the begin, and the left one lands once more behind the cycle.
      contact("rightToesBefore", "right", "Toes", spanOf(atMoment("begin"), inFirst(TOE_OFF - 0.5)), heelAt - 0.5 * stride),
      contact("leftHeelAfter", "left", "Heel", spanOf(atMoment("last"), atMoment("last", HEEL_OFF * period)), heelAt + 2 * stride),
      contact("leftToesAfter", "left", "Toes", spanOf(atMoment("last", FLAT * period)), heelAt + 2 * stride),
      askBalance("person"),
      ...(variant === "bare" ? [] : [
        legs("rightSwingBefore", "right", 0.5, 1, (share) => inFirst(share - 0.5)),
        legs("leftSwingAfter", "left", 0, 0.5, (share) => atMoment("last", share * period)),
      ]),
      massAt("massBegin", atMoment("begin"), 0), massAt("massEnd", atMoment("close"), close),
    ],
  };
}
