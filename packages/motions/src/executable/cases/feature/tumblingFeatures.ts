import { AutoMovieArchetypeExerciseMat, AutoMovieArchetypePlyoBox } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieBodyMeasure, IAutoMovieMotionHumanGymnastics } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanGymnastics } from "../../../templates/activity/sport/AutoMovieMotionHumanGymnastics";
import { AutoMovieMotionHumanTumblingCourse as Course } from "../../../templates/activity/sport/AutoMovieMotionHumanTumblingCourse";
import { exerciseSeen as seen } from "../internal/exerciseSeen";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { AHEAD, HIPS, SIDES, UP } = seen;

/**
 * A tumbler bears on the hands and the feet in the order of the skill, goes over head
 * first, flies where the skill does, and comes down as far away as the own body asks,
 * so a small and a tall person do the same course.
 */
export function tumblingFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...SIDES.flatMap((lead) => (["f-small", "m-tall"] as const).map((body) => played(
      `tumbling-cartwheel-${lead}-${body}`, Course.cartwheel({ lead }), body, [
        seen.order("kick", "handsDown", "inverted", "firstHandUp", "firstFootDown", "feetDown"),
        // One hand after the other, and one foot after the other.
        bears(lead, "handsDown", "firstHandUp"),
        bears(AutoMovieMotionHumanSide.other(lead), "inverted", "firstFootDown"),
        seen.foot(AutoMovieMotionHumanSide.other(lead), true, seen.at("firstFootDown")),
        seen.foot(lead, false, seen.at(seen.between("firstFootDown", "feetDown"))),
        ...over(),
        goes({ stature: lead === "left" ? 0.95 : -0.95 }, {}),
        facing(1),
      ],
    ))),
    ...SIDES.map((lead) => played(`tumbling-round-off-${lead}`, Course.roundOff({ lead }), "m-average", [
      seen.order("kick", "handsDown", "inverted", "release", "feetDown"),
      ...over(), ...flies("release", "feetDown"), goes({}, { stature: 1.3 }),
      // It lands with the back to the way it came by.
      facing(-1),
    ])),
    ...SIDES.map((lead) => played(`tumbling-front-handspring-${lead}`, Course.frontHandspring({ lead }), "m-average", [
      seen.order("kick", "handsDown", "inverted", "release", "feetDown"),
      ...SIDES.map((side) => bears(side, "handsDown", "release")),
      ...over(), ...flies("release", "feetDown"), goes({}, { stature: 1.3 }), facing(1),
    ])),
    {
      ...played("tumbling-handspring-vault", Course.handspringVault({
        box: socialActCase.siteOf("box", "surface"), mat: socialActCase.siteOf("mat", "surface"),
      }), "m-average", [
        seen.order("kick", "handsDown", "inverted", "release", "feetDown"),
        ...SIDES.map((side): IMotionFeaturePromise => ({
          type: "contact", part: side === "left" ? "leftHand" : "rightHand", with: "box", open: true,
          during: seen.through("handsDown", "release"),
        })),
        ...flies("kick", "handsDown"), ...flies("release", "feetDown"), ...over(), facing(1),
        // Both feet stand on the mat behind the box.
        ...SIDES.map((side): IMotionFeaturePromise => ({
          type: "contact", part: side === "left" ? "leftFoot" : "rightFoot", with: "mat", open: true,
          during: seen.at("feetDown", { type: "film", bound: "end" }),
        })),
      ]),
      props: [
        socialActCase.fixture("box", AutoMovieArchetypePlyoBox.create({
          location: here(), kind: "wood", height: BOX, width: 0.7, depth: 0.5, mass: 19,
        }), socialActCase.at(0, 0, 1.5)),
        socialActCase.fixture("mat", AutoMovieArchetypeExerciseMat.create({
          location: here(), kind: "gym", length: 1.8, width: 1.2, thickness: 0.03, mass: 6,
        }), socialActCase.at(0, 0, 2.9)),
      ],
    },
    // The second skill begins where the first one ended, and nobody states the place.
    {
      ...seen.play("tumbling-one-after-another", tumbled(Course.roundOff({ lead: "left" })), [
        goes({ stature: 0.95 }, { stature: 1.3 }), facing(-1), { type: "end", base: "standing" },
      ], { before: [tumbled(Course.cartwheel({ lead: "left" }))] }),
    },
  ];
}

function tumbled(course: IAutoMovieMotionHumanGymnastics.Tumble) {
  return AutoMovieMotionHumanGymnastics.tumble({ ...course, blend: 0.15 });
}

function played(
  name: string, course: IAutoMovieMotionHumanGymnastics.Tumble, body: string, promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    ...seen.play(name, tumbled(course), [...promises, { type: "end", base: "standing" }]),
    performers: [{ subject: "a", body }],
  };
}

function bears(side: AutoMovieHumanSide, from: string, to: string): IMotionFeaturePromise {
  return { type: "contact", part: `${side}Hand`, kind: "bear", open: true, during: seen.through(from, to) };
}

/** Both feet stand over the hips on the hands. */
function over(): readonly IMotionFeaturePromise[] {
  return SIDES.map((side) => seen.past(seen.joint(`${side}Foot`), HIPS, UP, ["inverted"], 0.3));
}

/** Nothing bears halfway between two instants. */
function flies(from: string, to: string): readonly IMotionFeaturePromise[] {
  const during = seen.at(seen.between(from, to));
  return (["leftHand", "rightHand", "leftFoot", "rightFoot"] as const).map((part) => ({
    type: "contact", part, open: false, during,
  }));
}

/** The hips end this many of the person's own lengths to the left and ahead of where they began. */
function goes(
  x: Partial<Record<keyof IAutoMovieBodyMeasure, number>>, z: Partial<Record<keyof IAutoMovieBodyMeasure, number>>,
): IMotionFeaturePromise {
  const start = { type: "film", bound: "start" } as const;
  return {
    type: "turned", point: HIPS, to: { type: "film", bound: "end" }, of: HIPS, from: start,
    about: { point: HIPS, at: start }, degrees: 0, offset: { x, z },
  };
}

/** The toes point ahead of the heels at the end, or back where `way` is -1. */
function facing(way: 1 | -1): IMotionFeaturePromise {
  return {
    type: "past", point: seen.joint("leftToes"), of: seen.joint("leftFoot"), as: "share",
    along: { ...AHEAD, z: way }, minimum: 0.5, during: seen.at({ type: "film", bound: "end" }),
  };
}

/** Metres from the floor to the top of the box. */
const BOX = 0.6;
