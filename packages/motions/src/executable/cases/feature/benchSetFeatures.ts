import { AutoMovieArchetypeBench } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanPlay, IAutoMovieMotionPerformance } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanBench as Bench } from "../../../templates/activity/exercise/AutoMovieMotionHumanBench";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { exerciseSeen as seen } from "../internal/exerciseSeen";
import { exerciseWeight as weight } from "../internal/exerciseWeight";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { AHEAD, BEHIND, HIPS, SIDES, UP } = seen;

/** Each case judges how the trunk lies, which joints move and where the weight turns. */
export function benchSetFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...([45, 30] as const).map((incline) => pressedBar(`bench-set-incline-press-${incline}`, Bench.inclinePress({ ...SET, incline, load: weight.BAR }), incline, [
      ...SIDES.flatMap((side) => [
        // The bar turns over the upper chest, above the breastbone and close to it.
        seen.past(weight.grip(side), seen.spot("sternum"), UP, BOTTOMS, 0, 0.2),
        seen.past(weight.grip(side), seen.spot("throat"), UP, BOTTOMS, -0.2, 0.12),
      ]),
    ])),
    pressedBar("bench-set-incline-press-half", Bench.inclinePress({ ...SET, range: 0.5, load: weight.BAR }), 45,
      SIDES.map((side) => seen.rises(weight.grip(side), "bottom1", "top1", 0.08, 0.3))),
    ...([0, 30] as const).map((incline) => lain(`bench-set-dumbbell-press-${incline}`, Bench.dumbbellPress({ ...SET, incline, load: weight.PAIR }), incline, [
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        ...stacked(side, TOPS), seen.bent(`${side}LowerArm`, TOPS, -5, 15),
        // The forearm stands under the weight at both ends, and the weight comes down beside the chest.
        plumb(seen.joint(`${side}Hand`), seen.joint(`${side}LowerArm`), [...TOPS, ...BOTTOMS]),
        seen.past(seen.spot(sided("palm", side)), seen.spot("sternum"), seen.outward(side), BOTTOMS, 0.12),
        seen.rises(seen.spot(sided("palm", side)), "bottom1", "top1", 0.3),
      ]),
    ], PAIR)),
    lain("bench-set-chest-fly", Bench.chestFly({ ...SET, load: weight.PAIR }), 0, [
      { type: "apart", a: seen.spot("palmLeft"), b: seen.spot("palmRight"), during: seen.at(...TOPS), maximum: 0.45 },
      { type: "apart", a: seen.spot("palmLeft"), b: seen.spot("palmRight"), during: seen.at(...BOTTOMS), minimum: 1.1 },
      { type: "faces", point: seen.spot("palmLeft"), toward: seen.outward("right"), during: seen.at(...TOPS) },
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        // Nearly the same bend of the elbow through the whole arc.
        seen.bent(`${side}LowerArm`, [...TOPS, seen.between("eccentricStart1", "bottom1"), ...BOTTOMS, seen.between("concentricStart1", "top1")], 3, 35),
        // The weight stops level with the chest.
        seen.past(seen.joint(`${side}Hand`), seen.joint(`${side}UpperArm`), UP, BOTTOMS, -0.15, 0.15),
        { type: "faces", point: seen.spot(sided("palm", side)), toward: UP, during: seen.at(...BOTTOMS) },
      ]),
    ], PAIR),
    lain("bench-set-pullover", Bench.pullover({ ...SET, load: weight.BAR }), 0, [
      ...weight.kept(HELD),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        ...stacked(side, TOPS),
        seen.bent(`${side}LowerArm`, [...TOPS, seen.between("eccentricStart1", "bottom1"), ...BOTTOMS], 3, 35),
        // Back past the top of the head until the arms are in line with the trunk.
        seen.past(weight.grip(side), seen.spot("crown"), BEHIND, BOTTOMS, 0.1),
        seen.past(weight.grip(side), seen.joint(`${side}UpperArm`), UP, BOTTOMS, -0.25, 0.25),
      ]),
    ], BAR),
    lain("bench-set-lying-triceps-extension", Bench.lyingTricepsExtension({ ...SET, load: weight.BAR }), 0, [
      ...weight.kept(HELD),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        // The upper arm stands still and only the forearm goes down.
        plumb(seen.joint(`${side}LowerArm`), seen.joint(`${side}UpperArm`), [...TOPS, seen.between("eccentricStart1", "bottom1"), ...BOTTOMS]),
        seen.bent(`${side}LowerArm`, TOPS, -5, 15), seen.bent(`${side}LowerArm`, BOTTOMS, 95, 135),
        // The bar turns over the forehead and does not touch it.
        seen.past(weight.grip(side), seen.spot("forehead"), UP, BOTTOMS, 0.01, 0.2),
      ]),
    ], BAR),
    ...SIDES.map(supported),
  ];
}

const TEMPO = { eccentricDuration: 1.4, bottomPauseDuration: 0.3, concentricDuration: 1.1 } as const;
const SET = {
  count: 2, pause: 0.4, enter: 1.6, release: 1.6, tempo: TEMPO, on: socialActCase.siteOf("bench", "surface"),
} as const;
const TOPS = ["eccentricStart1", "top1", "top2"] as const;
const BOTTOMS = ["bottom1", "concentricStart1", "bottom2"] as const;
const HELD = seen.through("enter", "release");

/** What each kind of set starts with. */
interface IStart {
  readonly props: readonly IAutoMovieMotionPerformance.IProp[];
  readonly before: readonly IAutoMovieMotionHumanPlay[];
}

const SEATED: IAutoMovieMotionHumanPlay = AutoMovieMotionHumanEveryday.sit({
  descent: 0.8, forward: 0.4, settle: 0.4, hold: 0.3, seat: { carrier: "bench", point: "seat" },
});
const PAIR: IStart = { props: SIDES.map((side) => weight.dumbbell(side)), before: [SEATED] };
const BAR: IStart = { props: [weight.barbell()], before: [...weight.TAKEN, SEATED] };

/** A set on the back, whose parts take their own seconds and whose trunk and feet stay. */
function lain(
  name: string, action: IAutoMovieMotionHumanPlay, incline: number, promises: readonly IMotionFeaturePromise[], start: IStart,
): IMotionFeatureCase {
  const lean = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
  return seen.play(name, action, [
    seen.order("eccentricStart1", "bottom1", "concentricStart1", "top1", "eccentricStart2", "bottom2", "concentricStart2", "top2", "release"),
    seen.lasts("eccentricStart1", "bottom1", TEMPO.eccentricDuration), seen.lasts("bottom1", "concentricStart1", TEMPO.bottomPauseDuration),
    seen.lasts("concentricStart1", "top1", TEMPO.concentricDuration), seen.lasts("top1", "eccentricStart2", SET.pause),
    // The line from the hips to the head lies at the slope of the pad.
    {
      type: "past", point: seen.joint("head"), of: HIPS, along: UP, as: "share", during: seen.at(...TOPS, ...BOTTOMS),
      minimum: lean(incline - 15), maximum: lean(incline + 15),
    },
    { type: "contact", part: "back", with: "bench", open: true, during: seen.through("eccentricStart1", "release") },
    ...SIDES.map((side) => seen.foot(side, true, seen.through("eccentricStart1", "release"))),
    ...promises,
    { type: "end", base: "seated" },
  ], { props: [bench(incline), ...start.props], before: start.before });
}

/** A barbell pressed from the chest until it stands over the shoulders on straight arms. */
function pressedBar(
  name: string, action: IAutoMovieMotionHumanPlay, incline: number, promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return lain(name, action, incline, [
    ...weight.kept(HELD), ...promises,
    ...SIDES.flatMap((side) => [
      seen.bent(`${side}LowerArm`, TOPS, -5, 15),
      seen.past(weight.grip(side), seen.joint(`${side}UpperArm`), UP, TOPS, 0.4),
      seen.past(weight.grip(side), seen.joint(`${side}UpperArm`), AHEAD, TOPS, -0.12, 0.12),
    ]),
  ], BAR);
}

/** The hand stands over its shoulder. */
function stacked(side: AutoMovieHumanSide, instants: readonly string[]): readonly IMotionFeaturePromise[] {
  return [plumb(seen.joint(`${side}Hand`), seen.joint(`${side}UpperArm`), instants)];
}

/** One point stands over another within 20 degrees. */
function plumb(
  point: IMotionFeaturePoint, of: IMotionFeaturePoint, instants: readonly IMotionFeatureCase.Instant[],
): IMotionFeaturePromise {
  return { type: "past", point, of, along: UP, as: "share", during: seen.at(...instants), minimum: Math.cos(Math.PI / 9) };
}

/** A row over a hand and a knee on the pad. */
function supported(side: AutoMovieHumanSide): IMotionFeatureCase {
  const other = AutoMovieMotionHumanSide.other(side);
  const palm = seen.spot(sided("palm", side));
  const lifts = ["top1", "top2"] as const;
  const hangs = ["concentricStart1", "bottom1", "bottom2"] as const;
  const through = seen.through("concentricStart1", "release");
  return seen.play(`bench-set-supported-row-${side}`, Bench.supportedRow({
    ...SET, side, lift: 0.05, load: { prop: weight.PAIR.props[side], hand: side },
  }), [
    seen.order("concentricStart1", "top1", "eccentricStart1", "bottom1", "concentricStart2", "top2", "eccentricStart2", "bottom2", "release"),
    seen.lasts("concentricStart1", "top1", TEMPO.concentricDuration), seen.lasts("eccentricStart1", "bottom1", TEMPO.eccentricDuration),
    { type: "custody", subject: "a", prop: weight.PAIR.props[side], during: through },
    { type: "contact", part: other === "left" ? "leftHand" : "rightHand", with: "bench", open: true, during: through },
    { type: "contact", part: other === "left" ? "leftLowerLeg" : "rightLowerLeg", with: "bench", open: true, during: through },
    seen.foot(side, true, through), seen.foot(other, false, through), seen.still(seen.sole(side), "concentricStart1", "release"),
    seen.level(HIPS, seen.joint("head"), [...lifts, ...hangs]),
    // The arm hangs plumb and pulls the elbow up to the trunk or past it, close to the side.
    plumb(seen.joint(`${side}UpperArm`), seen.joint(`${side}Hand`), hangs), seen.bent(`${side}LowerArm`, hangs, -5, 15),
    seen.past(seen.joint(`${side}LowerArm`), seen.joint(`${side}UpperArm`), UP, lifts, -0.05, 0.25),
    seen.past(seen.joint(`${side}LowerArm`), seen.joint(`${side}UpperArm`), seen.outward(side), lifts, -0.1, 0.15),
    seen.rises(palm, "concentricStart1", "top1", 0.25), seen.rises(palm, "eccentricStart1", "bottom1", -1, -0.25),
    // The trunk does not turn with the weight.
    seen.still(seen.joint(`${side}UpperArm`), "concentricStart1", "top1", 0.08),
    { type: "end", base: "standing" },
  ], { props: [ahead(side), weight.dumbbell(side)] });
}

/** A bench behind the performer with its seat toward the back of the knees and its back at a slope. */
function bench(incline: number): IAutoMovieMotionPerformance.IProp {
  return {
    ...socialActCase.fixture("bench", AutoMovieArchetypeBench.create({
      location: here(), kind: "adjustable", back: 0.9, seat: 0.3, gap: 0.03, width: 0.3, height: 0.44,
      incline: 85, decline: 0, tilt: 30, pad: 0.05, axle: 0.02, tube: 0.07, backInset: 0.08, seatInset: 0.15,
      front: 0.33, rear: 0.9, frontFoot: 0.19, rearFoot: 0.6, prop: 0.42, propFoot: 0.5, mass: 45, padMass: 9,
    }), socialActCase.at(0, 0, -0.4)),
    travels: { backAngle: incline },
  };
}

/** A flat bench ahead of the performer, on the side of the hand and the knee that go on it. */
function ahead(side: AutoMovieHumanSide): IAutoMovieMotionPerformance.IProp {
  return socialActCase.fixture("bench", AutoMovieArchetypeBench.create({
    location: here(), kind: "flat", length: 1.25, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3,
  }, 1), socialActCase.at(-0.28 * seen.outward(side).x, 0, 0.45));
}
