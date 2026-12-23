import { AutoMovieArchetypePlyoBox } from "@automovie/archetypes";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanPlyometric as Plyometric } from "../../../templates/activity/exercise/AutoMovieMotionHumanPlyometric";
import { exerciseSeen as seen } from "../internal/exerciseSeen";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { AHEAD, HIPS, SIDES, UP } = seen;

/** Each case judges the dip, the flight of both feet at once and where and how they land. */
export function plyometricFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...SIDES.map((side) => {
      const last = AutoMovieMotionHumanSide.other(side);
      return seen.play(`plyometric-box-jump-${side}`, Plyometric.boxJump({
        ...SET, side, step: 0.7, lift: 0.06, box: socialActCase.siteOf("box", "surface"),
      }), [
        seen.order("eccentricStart1", "bottom1", "takeoff1", "landed1", "absorbed1", "stepDown1", "stepIn1", "top1", "takeoff2", "landed2", "top2"),
        ...jumped("1"), ...jumped("2"),
        ...SIDES.map((foot) => on(foot, seen.through("landed1", "stepDown1"))),
        // The body stands up on the box before either foot leaves it.
        ...SIDES.map((leg) => seen.bent(`${leg}LowerLeg`, ["stepDown1"], 0, 15)),
        seen.rises(HIPS, "eccentricStart1", "stepDown1", BOX - 0.05, BOX + 0.05),
        // One foot goes down while the other still carries the body.
        on(last, seen.at(seen.between("stepDown1", "stepIn1"))),
        seen.foot(side, false, seen.at(seen.between("stepDown1", "stepIn1"))),
        ...SIDES.map((foot) => seen.still(seen.sole(foot), "eccentricStart1", "top1")),
        { type: "end", base: "standing" },
      ], {
        props: [socialActCase.fixture("box", AutoMovieArchetypePlyoBox.create({
          location: here(), kind: "wood", height: BOX, width: 0.7, depth: 0.5, mass: 19,
        }), socialActCase.at(0, 0, 0.65))],
      });
    }),
    seen.play("plyometric-broad-jump", Plyometric.broadJump({ ...SET, distance: DISTANCE }), [
      ORDER, ...jumped("1"), ...jumped("2"),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => (["1", "2"] as const).map((n) => ({
        type: "travel", point: seen.sole(side), from: `eccentricStart${n}`, to: `landed${n}`, along: AHEAD,
        minimum: DISTANCE - 0.03, maximum: DISTANCE + 0.03,
      }))),
      // The feet land ahead of the hips, side by side.
      ...SIDES.map((side) => seen.past(seen.sole(side), HIPS, AHEAD, ["landed1", "landed2"], 0)),
      seen.past(seen.sole("left"), seen.sole("right"), AHEAD, ["landed1", "landed2"], -0.03, 0.03),
      { type: "end", base: "standing" },
    ]),
    seen.play("plyometric-tuck-jump", Plyometric.tuckJump({ ...SET, flight: 0.55 }), [
      seen.order("bottom1", "takeoff1", "tucked1", "landed1", "absorbed1", "top1", "takeoff2", "tucked2", "top2"),
      ...jumped("1", 0.55), ...jumped("2", 0.55),
      ...SIDES.flatMap((side) => [seen.levelThigh(side, ["tucked1", "tucked2"]), seen.still(seen.sole(side), "eccentricStart1", "top2")]),
      seen.clear(["leftFoot", "rightFoot"], ["tucked1", "tucked2"], 0.3),
      { type: "end", base: "standing" },
    ]),
    // A dip as deep as the author asks.
    seen.play("plyometric-tuck-jump-deep-dip", Plyometric.tuckJump({ ...SET, depth: 95 }), [
      ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, ["bottom1", "bottom2"], 85, 105)),
    ]),
  ];
}

const SET = {
  count: 2, pause: 0.6, flight: 0.45, absorb: 0.3, recover: 0.6,
  tempo: { eccentricDuration: 0.5, bottomPauseDuration: 0, concentricDuration: 0.3 },
} as const;

/** Metres of one broad jump of somebody who does not train for it. */
const DISTANCE: number = 1.3;

/** Metres from the floor to the top of the box. */
const BOX: number = 0.4;

const ORDER: IMotionFeaturePromise =
  seen.order("eccentricStart1", "bottom1", "takeoff1", "landed1", "absorbed1", "top1", "eccentricStart2", "takeoff2", "landed2", "top2");

/** The body dips, leaves the floor stretched with the arms up, and gives as it lands. */
function jumped(n: "1" | "2", flight: number = SET.flight): readonly IMotionFeaturePromise[] {
  const air = seen.between(`takeoff${n}`, `landed${n}`);
  return [
    seen.lasts(`takeoff${n}`, `landed${n}`, flight),
    seen.lasts(`eccentricStart${n}`, `bottom${n}`, SET.tempo.eccentricDuration),
    seen.rises(HIPS, `eccentricStart${n}`, `bottom${n}`, -0.5, -0.1),
    seen.clear(["leftFoot", "rightFoot"], [air], 0.05),
    ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
      seen.foot(side, false, seen.at(air)), seen.foot(side, true, seen.at(`bottom${n}`, `absorbed${n}`)),
      seen.bent(`${side}LowerLeg`, [`bottom${n}`], 55, 85), seen.bent(`${side}LowerLeg`, [`takeoff${n}`], 0, 20),
      seen.bent(`${side}LowerLeg`, [`absorbed${n}`], 60, 90),
      // Behind the hips in the dip, above the shoulders at the take-off.
      seen.past(HIPS, seen.joint(`${side}Hand`), AHEAD, [`bottom${n}`], 0),
      seen.past(seen.joint(`${side}Hand`), seen.spot(sided("shoulder", side)), UP, [`takeoff${n}`], 0.2),
    ]),
  ];
}

function on(side: AutoMovieHumanSide, during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  return { type: "contact", part: side === "left" ? "leftFoot" : "rightFoot", with: "box", open: true, during };
}
