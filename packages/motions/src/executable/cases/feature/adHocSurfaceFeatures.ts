import { AutoMovieArchetypePlyoBox, AutoMovieArchetypeWall } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanAdHocSurface as AdHoc } from "../../../templates/locomotion/terrain/AutoMovieMotionHumanAdHocSurface";
import { actPromises as See } from "../internal/actPromises";
import { socialActCase } from "../internal/socialActCase";
import { HANDS } from "../internal/bodyLengths";
import { actingAt, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, facing, point, region, workCase, X } from "./workCase";

const { ONE, at, fixture, siteOf, world } = socialActCase;

const LOCATION = here();

/** Metres of the low wall's top above the floor. */
const LEDGE: number = 0.8;

/** Metres of the box's top above the floor. */
const STEP: number = 0.3;

/** Metres from the middle of the ledge to each braced palm, and of that palm along the depth of its top. */
const BRACED: number = 0.3;
const BRACED_DEPTH: number = -0.2;

/** While the performer sits. */
const SEATED: IMotionFeatureCase.IBetween = See.during("seated", "rise");

/** Each way of resting the hands, with what lies on what. */
const HAND_RESTS: readonly (readonly [AdHoc.PerchHands, readonly (readonly [See.Place, See.Place])[]])[] = [
  [
    {
      handPose: "braceEdge",
      edges: { left: world(BRACED, LEDGE, BRACED_DEPTH), right: world(-BRACED, LEDGE, BRACED_DEPTH) },
    },
    [
      [["a", "palmLeft"], point(BRACED, LEDGE, BRACED_DEPTH)],
      [["a", "palmRight"], point(-BRACED, LEDGE, BRACED_DEPTH)],
    ],
  ],
  [{ handPose: "elbowsOnKnees" }, [
    [["a", "elbowLeft"], ["a", "kneeLeft"]], [["a", "elbowRight"], ["a", "kneeRight"]],
  ]],
  [{ handPose: "armsCrossed" }, [
    [["a", "palmLeft"], ["a", "upperArmRight"]], [["a", "palmRight"], ["a", "upperArmLeft"]],
  ]],
  [{ handPose: "pockets" }, [
    [["a", "palmLeft"], ["a", "pocketFrontLeft"]], [["a", "palmRight"], ["a", "pocketFrontRight"]],
  ]],
  // One hand on the ledge and the other on the knee.
  [{
    handPose: "placed",
    hands: {
      left: { surface: "palm", on: world(BRACED, LEDGE, BRACED_DEPTH) },
      right: { surface: "palm", on: { type: "site", site: "kneeRight" } },
    },
  }, [
    [["a", "palmLeft"], point(BRACED, LEDGE, BRACED_DEPTH)], [["a", "palmRight"], ["a", "kneeRight"]],
  ]],
];

/** Somebody who sits on the ledge from `seated` until `rise`, or to the end where nothing gets them up. */
function perched(
  name: string,
  act: Partial<Parameters<typeof AdHoc.perchAndPropOnSurface>[0]>,
  seen: readonly IMotionFeaturePromise[],
  stays: boolean = false,
): IMotionFeatureCase {
  return socialActCase({
    name: `surface-perch-${name}`, performers: ONE, order: ["contact", "seated", stays ? "end" : "rise"],
    props: [fixture("ledge", AutoMovieArchetypeWall.create({
      location: LOCATION, kind: "low", height: LEDGE, length: 2, thickness: 0.3, mass: 600,
    }), at(0, 0, -0.3))],
    tracks: [["a", "act", () => AdHoc.perchAndPropOnSurface({
      handPose: "pockets", style: "edgePerch", seat: siteOf("ledge", "seat"),
      lowerSeconds: 0.5, settleSeconds: 0.3, holdSeconds: 2, ...(stays ? {} : { dismountSeconds: 1 }),
      ...act,
    } as Parameters<typeof AdHoc.perchAndPropOnSurface>[0])]],
    seen: [
      See.meets(["a", "seat"], See.siteOf("ledge", "seat"), stays ? See.during("seated", "end") : SEATED),
      { type: "end", base: stays ? "seated" : "standing" },
      ...seen,
    ],
  });
}

/**
 * The line from the hips to the neck stands this many degrees out of the upright along a
 * direction halfway through the seat.
 */
function leaning(along: IAutoMovieVector3, degrees: number): IMotionFeaturePromise {
  const sine = (value: number): number => Math.sin(value * Math.PI / 180);
  return {
    type: "past", point: See.joint("a", "neck"), of: See.joint("a", "hips"), along, as: "share",
    during: See.at(See.between("seated", "rise", 0.5)),
    minimum: sine(degrees - Tolerance.FILM_SITE_ATTITUDE), maximum: sine(degrees + Tolerance.FILM_SITE_ATTITUDE),
  };
}

/** The ankles crossed, one foot set down on the far side of the other one. */
function crossing(over: AutoMovieHumanSide): IMotionFeatureCase {
  const far: 1 | -1 = over === "right" ? 1 : -1;
  const [upper, lower] = over === "right" ? ["heelRight", "heelLeft"] as const : ["heelLeft", "heelRight"] as const;
  return perched(`ankles-crossed-${over}`, { crossedAnkles: { over, at: world(far * 0.22, 0, 0.12) } }, [
    See.meets(["a", over === "right" ? "soleRight" : "soleLeft"], point(far * 0.22, 0, 0.12), SEATED),
    See.past(["a", upper], ["a", lower], { x: far, y: 0, z: 0 }, SEATED),
  ]);
}

/** One foot up on a box ahead of its own hip, bent over a forearm on the thigh or upright. */
function propped(foot: AutoMovieHumanSide, forearmOnThigh: boolean): IMotionFeatureCase {
  const x: number = foot === "left" ? 0.1 : -0.1;
  const [sole, forearm, thigh] = foot === "left" ? ["soleLeft", "forearmLeft", "thighFrontLeft"] as const
    : ["soleRight", "forearmRight", "thighFrontRight"] as const;
  const rested = See.during("rest", "relax");
  return socialActCase({
    name: `surface-foot-prop-${foot}${forearmOnThigh ? "" : "-upright"}`, performers: ONE, order: ["rest", "relax"],
    props: [fixture("step", AutoMovieArchetypePlyoBox.create({
      location: LOCATION, kind: "wood", height: STEP, width: 0.7, depth: 0.55, mass: 19,
    }), at(0, 0, 0.5))],
    tracks: [["a", "act", () => AdHoc.footPropAndStepRest({
      approach: 0.7, hold: 2, withdraw: 0.6, foot, support: world(x, STEP, 0.35), forearmOnThigh,
    })]],
    seen: [
      { type: "meet", a: See.point(["a", sole]), b: point(x, STEP, 0.35), during: rested, flat: true },
      forearmOnThigh ? See.meets(["a", forearm], ["a", thigh], rested) : {
        type: "past", point: See.joint("a", "neck"), of: See.joint("a", "hips"), along: AHEAD, as: "share",
        during: rested, maximum: Math.sin(2 * Tolerance.FILM_SITE_ATTITUDE * Math.PI / 180),
      },
      See.lands("a", See.at("start", "end")),
      { type: "end", base: "standing" },
    ],
  });
}

/** Two walls 36 cm apart, narrower than the shoulders, halfway along a walk of 1.6 m. */
function squeezed(armTuck: "atSides" | "handsAtChest"): IMotionFeatureCase {
  const half: number = 0.18;
  const wall = (id: string, x: number) => fixture(id, AutoMovieArchetypeWall.create({
    location: LOCATION, kind: "low", height: 1.6, length: 0.5, thickness: 0.3, mass: 600,
  }), at(x, 0, 0.8, 90));
  const between: IMotionFeatureCase.IAt = {
    type: "at", instants: [{ type: "share", from: actingEvent("walk"), to: actingEvent("release"), share: 0.5 }],
  };
  return workCase({
    name: armTuck === "atSides" ? "surface-pass-tight-space-arms-down" : "surface-pass-tight-space",
    props: [wall("leftWall", half + 0.15), wall("rightWall", -half - 0.15)],
    play: AdHoc.braceAndPassTightSpace({
      approach: 0.6, hold: 3, withdraw: 0.6, armTuck,
      route: {
        target: world(0, 0, 1.6),
        between: {
          first: facing(half, 1.2, 0.8, { x: -1, y: 0, z: 0 }, AHEAD), second: facing(-half, 1.2, 0.8, X, AHEAD), lead: "right",
        },
      },
    }),
    promises: [
      actingOrder("walk", "release"),
      { type: "past", point: region("sternum"), of: point(0, 0, 0.8), along: AHEAD, minimum: 0.4, during: actingAt("release") },
      // Between the walls the right shoulder goes ahead of the left one.
      {
        type: "past", point: region("shoulderRight"), of: region("shoulderLeft"), along: AHEAD, minimum: 0.8, per: HANDS,
        during: between,
      },
      ...(armTuck === "handsAtChest" ? [
        See.meets(["a", "palmLeft"], ["a", "chestLeft"], See.during("walk", "release")),
        See.meets(["a", "palmRight"], ["a", "chestRight"], See.during("walk", "release")),
      ] : [
        // The hands hang below the hips and do not swing past them.
        See.past(See.joint("a", "hips"), ["a", "palmLeft"], See.UP, See.during("walk", "release")),
        See.past(See.joint("a", "hips"), ["a", "palmRight"], See.UP, See.during("walk", "release")),
      ]),
    ],
  });
}

/** Squeezing past, perching and resting a foot on what the scene offers. */
export function adHocSurfaceFeatures(): readonly IMotionFeatureCase[] {
  return [
    squeezed("handsAtChest"),
    squeezed("atSides"),
    ...HAND_RESTS.map(([hands, rests]) => perched(
      hands.handPose.toLowerCase(), hands, rests.map(([a, b]) => See.meets(a, b, SEATED)),
    )),
    perched("edge", { style: "edgePerch" }, [leaning(AHEAD, 4)]),
    perched("casual", { style: "casualStepSit" }, [leaning(AHEAD, 15)]),
    perched("side-left", { style: "sideLean" }, [leaning(X, 10)]),
    perched("side-right", { style: "sideLean", lean: { azimuth: -90, degrees: 15 } }, [
      leaning({ x: -1, y: 0, z: 0 }, 15),
    ]),
    crossing("right"),
    crossing("left"),
    perched("stays", {}, [], true),
    propped("right", true),
    propped("left", false),
  ];
}
