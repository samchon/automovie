import type {
  IAutoMovieFrameOffset,
  IAutoMovieInstantReference,
  IAutoMovieStaging,
  IAutoMovieStagingGoal,
  IAutoMovieStagingRelation,
  IAutoMovieStagingValue,
  IAutoMovieVector3,
} from "@automovie/interface";

import { askBalance } from "./askBalance";
import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { bendSeatedLeg } from "./bendSeatedLeg";
import { createBlockRig } from "./createBlockRig";
import { createPersonRig } from "./createPersonRig";
import { goalOnLevel } from "./goalOnLevel";
import { goalOnPlace } from "./goalOnPlace";
import { goalOnTilt } from "./goalOnTilt";
import { goalOnValue } from "./goalOnValue";
import { meetAt } from "./meetAt";
import { momentAt } from "./momentAt";
import { offsetFrom } from "./offsetFrom";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { placeStand } from "./placeStand";
import { spanOf } from "./spanOf";
import { standFeet } from "./standFeet";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { TRIAL_SIDES } from "./TRIAL_SIDES";
import type { TrialSide } from "./TrialSide";
import type { TrialVariant } from "./TrialVariant";
import { turnBy } from "./turnBy";

/** Metres: the seat, the table, and half the depth of the table. */
const SEAT: number = 0.43;
const TABLE: number = 0.72;
const DEPTH: number = 0.4;

/** Metres: radius and height of the glass. */
const RADIUS: number = 0.035;
const TALL: number = 0.095;

/**
 * Seconds of the act.
 *
 * @reference Murphy, Sunnerhagen, Johnels and Willén 2006, J NeuroEng Rehabil 3:18,
 *   table 2 (CC BY 2.0): reach 1.21, the way to the mouth 1.15, the way back 1.77
 *   and the return of the hand 1.00. The time between `meet` and `give` is test data.
 */
const SECONDS = { begin: 0, grasp: 1.21, meet: 2.36, give: 2.66, down: 4.43, home: 5.43 } as const;

/**
 * Degrees of the arm that holds or rests, by the side of the body.
 *
 * @reference The same study, table 2: 5.5 and 105.0 at the begin, 48.9 with a
 *   deviation of 5.1 and 42.5 with one of 7.3 at the grasp. Its outward angle lies
 *   between marks on the skin, so that of the joint is test data here.
 */
const ARM = {
  rest: { forward: 5.5, outward: 5, elbow: 105 },
  hold: { forward: 48.9, outward: 1, elbow: 42.5 },
} as const;

/**
 * A seated person takes a glass from a table with the right hand, hands it to the
 * left one and sets it down.
 *
 * The study measured the reach, the time of the ways and the shoulder, which moves
 * by 76 mm in the whole task. The places of the glass are test data.
 */
export function createPersonGlass(stature: number, mass: number, variant: TrialVariant): IAutoMovieStaging {
  const h: number = stature;
  const edge: number = 0.146 * h;
  const hips: number = SEAT + 0.05 * h;
  const ahead: number = 0.2 * h;
  const leg: ReturnType<typeof bendSeatedLeg> = bendSeatedLeg(h, hips - 0.039 * h, ahead);
  const signs: Readonly<Record<TrialSide, number>> = { left: 1, right: -1 };
  const onTable = (x: number, z: number, turn: number = 0): IAutoMovieFrameOffset =>
    offsetFrom(onBody("table", "top"), { x, y: 0, z: z - DEPTH }, turnBy("y", turn));
  const grip = (side: TrialSide, height: number): IAutoMovieFrameOffset =>
    offsetFrom(onBody("person", `${side}Palm`), { x: 0, y: RADIUS, z: -height }, turnBy("x", 90));
  const holds = (side: TrialSide, height: number, from: "grasp" | "meet", to: "give" | "down", rest: IAutoMovieStagingRelation["begin"]): IAutoMovieStagingRelation => ({
    type: "relation", id: `${side}Holds`, location: TRIAL_LOCATION, during: spanOf(atMoment(from), atMoment(to)), meet: "frames",
    a: onBody("glass"), b: grip(side, height),
    hold: { turnX: { type: "kept", at: atMoment(from) }, turnY: { type: "kept", at: atMoment(from) }, turnZ: { type: "kept", at: atMoment(from) } },
    begin: { over: 0, clear: 0.05, ...rest }, end: { over: 0, clear: 0.05 },
  });
  const lies = (side: TrialSide, id: string, from: IAutoMovieInstantReference, to: IAutoMovieInstantReference): IAutoMovieStagingRelation => meetAt(
    id, spanOf(from, to), onTable(0.15 * signs[side], 0.05, -90 * signs[side]), onBody("person", `${side}Palm`),
    { hold: { turnY: { type: "bounded", least: -45, most: 45 } } },
  );
  const arm = (side: TrialSide, pose: (typeof ARM)["rest" | "hold"]): readonly IAutoMovieStagingValue[] => [
    { of: `${side}Shoulder`, axis: "x", value: pose.forward },
    { of: `${side}Shoulder`, axis: "y", value: -pose.outward * signs[side] },
    { of: `${side}Elbow`, axis: "bend", value: pose.elbow },
  ];
  const outward = (side: TrialSide, at: "grasp" | "meet" | "down"): IAutoMovieStagingGoal =>
    goalOnValue({ id: `${at}Outward`, at: atMoment(at), body: "person", of: `${side}Shoulder`, axis: "y", value: -ARM.hold.outward * signs[side], spread: 7 });
  const measured = (side: TrialSide, at: "grasp" | "down"): readonly IAutoMovieStagingGoal[] => [
    goalOnValue({ id: `${at}Forward`, at: atMoment(at), body: "person", of: `${side}Shoulder`, axis: "x", value: ARM.hold.forward, spread: 5.1 }),
    goalOnValue({ id: `${at}Elbow`, at: atMoment(at), body: "person", of: `${side}Elbow`, axis: "bend", value: ARM.hold.elbow, spread: 7.3 }),
    outward(side, at),
  ];
  const upperArm = onBody("person", "rightUpperArm");
  const between: IAutoMovieVector3 = { x: 0, y: TABLE + 0.2, z: edge + 0.25 };
  return {
    ...TRIAL_SETTING, id: "person-glass", end: atMoment("home", 0.1),
    bodies: [
      placeGround(),
      placeStand("chair", { x: 0, y: SEAT, z: 0 }, { x: 0.2, z: 0.2 }),
      placeStand("table", { x: 0, y: TABLE, z: edge + DEPTH }, { x: 0.6, z: DEPTH }),
      placeBody("person", createPersonRig(h, mass), {
        place: { position: { x: 0, y: hips, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        values: TRIAL_SIDES.flatMap(({ side }) => [
          { of: `${side}Hip`, axis: "x", value: leg.hip }, { of: `${side}Knee`, axis: "bend", value: leg.knee },
          { of: `${side}Ankle`, axis: "lift", value: leg.ankle }, ...arm(side, ARM.rest),
        ]),
      }),
      placeBody("glass", createBlockRig({
        id: "glass", half: { x: RADIUS, y: TALL / 2, z: RADIUS }, mass: 0.35,
        sites: [{ id: "base", frame: { position: { x: 0, y: -TALL / 2, z: 0 }, rotation: turnBy("z", 180) }, patch: { x: RADIUS / 2, z: RADIUS / 2 } }],
      }), { in: onTable(0, 0.3), place: { position: { x: 0, y: TALL / 2, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
    ],
    statements: [
      ...Object.entries(SECONDS).map(([id, second]) => momentAt(id, second)),
      meetAt("sits", spanOf(atMoment("begin")), onBody("chair", "top"), onBody("person", "seat")),
      ...standFeet(h, ahead),
      ...TRIAL_SIDES.map(({ side }) => lies(side, `${side}Rests`, atMoment("begin"), atMoment("begin", 0.02))),
      lies("right", "rightReturns", atMoment("home"), atMoment("home", 0.1)),
      meetAt("tableA", spanOf(atMoment("begin"), atMoment("grasp", 0.05)), onTable(0, 0.3), onBody("glass", "base")),
      holds("right", 0.02, "grasp", "give", {
        over: 0,
        approach: {
          from: atMoment("begin", 0.02), pace: { type: "eased", peak: 0.343 },
          own: [{ coordinate: { body: "person", of: "rightElbow", axis: "bend" }, later: 0.24 }],
        },
      }),
      holds("left", -0.02, "meet", "down", { over: 0 }),
      meetAt("tableB", spanOf(atMoment("down", -0.05)), onTable(0.15, 0.3), onBody("glass", "base"), { hold: { turnY: { type: "open" } } }),
      goalOnTilt("rightSquare", { type: "moment", at: atMoment("grasp") }, onBody("person", "rightPalm"), { x: 0, y: 0, z: 1 }, { least: 0, most: 30 }, 100),
      goalOnTilt("leftSquare", { type: "moment", at: atMoment("meet") }, onBody("person", "leftPalm"), { x: 0, y: 0, z: 1 }, { least: 0, most: 30 }, 100),
      goalOnPlace("between", atMoment("meet"), onBody("glass"), between, 100),
      goalOnLevel("upright", spanOf(atMoment("grasp"), atMoment("down")), onBody("glass")),
      {
        type: "goal", id: "shoulder", location: TRIAL_LOCATION, when: spanOf(atMoment("begin")),
        aim: {
          type: "measure", within: { least: 0, most: 0.076 },
          measure: { type: "distance", from: { type: "held", frame: upperArm, at: atMoment("begin") }, to: upperArm },
        },
      },
      askBalance("person"),
      ...measured("right", "grasp"), outward("left", "meet"), ...measured("left", "down"),
      ...(variant === "bare" ? [] : [baseOf("arms", "person", spanOf(atMoment("begin")), [
        { at: atMoment("begin"), values: TRIAL_SIDES.flatMap(({ side }) => arm(side, ARM.rest)) },
        { at: atMoment("grasp"), values: arm("right", ARM.hold) },
        { at: atMoment("meet"), values: arm("left", ARM.hold) },
        { at: atMoment("down"), values: arm("left", ARM.hold) },
        { at: atMoment("home"), values: TRIAL_SIDES.flatMap(({ side }) => arm(side, ARM.rest)) },
      ])]),
    ],
  };
}
