import { AutoMovieArchetypeExerciseMat, type AutoMovieArchetypeBed } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanSeatedTransitions } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { actPromises as See } from "../internal/actPromises";
import { socialActCase } from "../internal/socialActCase";
import { stageBedside } from "../internal/stageBedside";
import { need } from "./need";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Transfer = AutoMovieMotionHumanFloor.IStandingTransfer & AutoMovieMotionHumanFloor.IHip;
type Rise = Parameters<typeof AutoMovieMotionHumanFloor.getUp>[0];
type Sitting = { transfer: Transfer; rise: Rise };
interface IFloorStage {
  lie?: {
    supine?: Transfer;
    prone?: AutoMovieMotionHumanFloor.IStandingTransfer;
    lateralLeft?: AutoMovieMotionHumanFloor.IStandingTransfer;
  };
  still?: Transfer;
  supine?: Transfer;
  turnSeconds?: number;
  logRollSeconds?: number;
  sitOnFloor?: Sitting;
  sitCrossLegged?: Sitting;
  sitSideways?: Sitting;
  getUp?: Rise;
  forwardRoll?: AutoMovieMotionHumanFloor.IRoll;
  backwardRoll?: AutoMovieMotionHumanFloor.IRoll;
  roll?: AutoMovieMotionHumanFloor.IRoll;
  bed?: {
    model: Omit<AutoMovieArchetypeBed.IFramedBedParams, "kind">;
    seed?: number;
    sit: Pick<Parameters<typeof AutoMovieMotionHumanSeatedTransitions.sit>[0], "descent" | "forward" | "settle">;
    lower: number;
    rise: number;
  };
}

/**
 * The floor actions, judged by what lies on the floor, which way the chest and the
 * body face there, and how far a crawl or a roll carries the hips.
 */
export function floorFeatures(stage: IFloorStage = {}): readonly IMotionFeatureCase[] {
  const a = (): AutoMovieMotionHumanChainCore =>
    AutoMovieMotionHumanChain.subject("a");
  const rise = (route: Rise | undefined, chain: AutoMovieMotionHumanChainCore): AutoMovieMotionHumanChainCore =>
    chain.play({
      id: "getUp",
      location: here(),
      ...AutoMovieMotionHumanFloor.getUp(need(route, "Rise needs lead and timed posture route.")),
    });
  return [
    ...(["supine", "prone", "lateralLeft"] as const).map(
      (position): IMotionFeatureCase => ({
        name: `floor-lie-${position}`,
        location: here(),
        performers: [PERFORMER],
        get composition() {
          const message: string = "Lying down needs stage and hold seconds.";
          return a().play({
            id: "lieDown",
            location: here(),
            ...AutoMovieMotionHumanFloor.lieStill(position === "supine"
              ? { ...need(stage.lie?.supine, message), kind: position }
              : { ...need(stage.lie?.[position], message), kind: position }),
          });
        },
        promises: [
          trunkOnFloor("lieDown"),
          lengthways("lieDown"),
          position === "lateralLeft" ? leftSideDown("settled")
            : chestFaces(position === "supine" ? "up" : "down", "settled"),
          { type: "end", base: "lying" },
        ],
      }),
    ),
    {
      name: "floor-lie-still",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "lieStill",
          location: here(),
          ...AutoMovieMotionHumanFloor.lieStill({ ...need(stage.still, "Lying still needs stage and hold seconds."), kind: "supine" }),
        });
      },
      promises: [
        trunkOnFloor("lieStill"),
        chestFaces("up", "settled"),
        // The hold is as long as it was stated, and nothing moves in it.
        {
          type: "last", from: "settled", to: ending("lieStill"),
          minimum: (stage.still?.hold ?? 0) - Tolerance.FILM_REFINEMENT,
          maximum: (stage.still?.hold ?? 0) + Tolerance.FILM_REFINEMENT,
        },
        ...(["hips", "head", "leftHand", "rightHand", "leftFoot", "rightFoot"] as const).map((bone): IMotionFeaturePromise => ({
          type: "travel", point: See.joint("a", bone), from: "settled", to: ending("lieStill"), maximum: Tolerance.FILM_REFINEMENT,
        })),
        { type: "end", base: "lying" },
      ],
    },
    {
      name: "floor-crawl",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "crawl",
          location: here(),
          ...AutoMovieMotionHumanFloor.crawl({ ...GAIT, count: 3 }),
        });
      },
      promises: [
        chestFaces("down", "down"),
        ...bearsOn("down", ["leftHand", "rightHand", "leftLowerLeg", "rightLowerLeg"]),
        ...cycles(3, [["leftHand", "rightLowerLeg"], ["rightHand", "leftLowerLeg"]]),
        covers(AHEAD, 3 * GAIT.stride, "down", ending("crawl")),
        { type: "end", base: "kneeling" },
      ],
    },
    {
      name: "floor-crawl-down",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "crawlDown",
          location: here(),
          ...AutoMovieMotionHumanFloor.crawlDown({ toPalms: 0.6, settle: 0.8, hold: 0.6 }),
        });
      },
      promises: [
        { type: "order", instants: ["palms", "down"] },
        // The palms take the floor while the shins are still over it.
        ...bearsOn("palms", ["leftHand", "rightHand"]),
        ...(["leftLowerLeg", "rightLowerLeg"] as const).map((bone) => clears(bone, See.at("palms"), 0)),
        ...bearsOn("down", ["leftHand", "rightHand", "leftLowerLeg", "rightLowerLeg"]),
        chestFaces("down", "down"),
      ],
    },
    {
      name: "floor-bear-crawl",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "bearCrawl",
          location: here(),
          ...AutoMovieMotionHumanFloor.bearCrawl({ ...GAIT, count: 2 }),
        });
      },
      promises: [
        chestFaces("down", "down"),
        ...bearsOn("down", ["leftHand", "rightHand", "leftFoot", "rightFoot"]),
        ...cycles(2, [["leftHand", "rightFoot"], ["rightHand", "leftFoot"]]),
        ...kneesClear("bearCrawl"),
        covers(AHEAD, 2 * GAIT.stride, "down", ending("bearCrawl")),
        { type: "end", base: "crouched" },
      ],
    },
    {
      name: "floor-inchworm",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "inchworm",
          location: here(),
          ...AutoMovieMotionHumanFloor.inchworm({ ...GAIT, count: 2, rise: 1 }),
        });
      },
      promises: [
        chestFaces("down", "down"),
        ...bearsOn("down", ["leftHand", "rightHand", "leftFoot", "rightFoot"]),
        // The hands go out while both feet stand, then the feet come in to them.
        ...cycles(2, [["leftHand", "rightHand"], ["leftFoot", "rightFoot"]]),
        ...kneesClear("inchworm"),
        covers(AHEAD, 2 * GAIT.stride, "down", "rising"),
        upright(ending("inchworm")),
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "floor-sit-on-floor",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return rise(stage.sitOnFloor?.rise,
          a().play({
            id: "sitOnFloor",
            location: here(),
            ...AutoMovieMotionHumanFloor.sitOnFloor(need(stage.sitOnFloor, "Sitting needs transfer and rise timing.").transfer),
          }),
        );
      },
      promises: [
        ...sitsOnFloor("sitOnFloor"),
        // Both legs lie stretched out ahead.
        ...bearsOn(settledBy("sitOnFloor"), ["leftLowerLeg", "rightLowerLeg"]),
        ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
          points(See.joint("a", `${side}LowerLeg`), See.joint("a", `${side}UpperLeg`), AHEAD, 30, settledBy("sitOnFloor")),
          points(See.joint("a", `${side}Foot`), See.joint("a", `${side}LowerLeg`), AHEAD, 30, settledBy("sitOnFloor")),
        ]),
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "floor-sit-cross-legged",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return rise(stage.sitCrossLegged?.rise,
          a().play({
            id: "sitCrossLegged",
            location: here(),
            ...AutoMovieMotionHumanFloor.sitCrossLegged(need(stage.sitCrossLegged, "Sitting needs transfer and rise timing.").transfer),
          }),
        );
      },
      promises: [
        ...sitsOnFloor("sitCrossLegged"),
        // The knees stay on their own sides while each foot lies past the other one.
        See.past(See.joint("a", "leftLowerLeg"), See.joint("a", "rightLowerLeg"), LEFT, atSettled("sitCrossLegged")),
        See.past(See.joint("a", "rightFoot"), See.joint("a", "leftFoot"), LEFT, atSettled("sitCrossLegged")),
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "floor-sit-sideways",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return rise(stage.sitSideways?.rise,
          a().play({
            id: "sitSideways",
            location: here(),
            ...AutoMovieMotionHumanFloor.sitSideways(need(stage.sitSideways, "Sitting needs transfer and rise timing.").transfer),
          }),
        );
      },
      promises: [
        ...sitsOnFloor("sitSideways"),
        // Both feet lie beside the hips, on the side away from the hip it sat down over.
        ...SIDES.map((side) => See.past(
          See.joint("a", `${side}Foot`), See.joint("a", "hips"),
          stage.sitSideways?.transfer.side === "left" ? RIGHT : LEFT, atSettled("sitSideways"),
        )),
        ...See.crouches("a", 60, atSettled("sitSideways")),
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "floor-get-up",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return rise(stage.getUp,
          a().play({
            id: "lieDown",
            location: here(),
            ...AutoMovieMotionHumanFloor.lieDown({ ...need(stage.supine, "Lie-down needs stage and kneel seconds."), kind: "supine", from: "standing" }),
          }),
        );
      },
      promises: [
        { type: "order", instants: ["settled", "standing"] },
        trunkOnFloor("lieDown"),
        // The hips come up by more than the length of a thigh, onto both feet.
        {
          type: "travel", point: See.joint("a", "hips"), measure: "height", from: "settled", to: "standing",
          per: { measures: ["thigh"] }, minimum: 1,
        },
        See.lands("a", See.at("standing")),
        upright("standing"),
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "floor-forward-roll",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "forwardRoll",
          location: here(),
          ...AutoMovieMotionHumanFloor.forwardRoll(need(stage.forwardRoll, "Roll needs tuck posture and phase timing.")),
        });
      },
      promises: rolls("forwardRoll", "forward"),
    },
    {
      name: "floor-backward-roll",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "backwardRoll",
          location: here(),
          ...AutoMovieMotionHumanFloor.backwardRoll(need(stage.backwardRoll, "Roll needs tuck posture and phase timing.")),
        });
      },
      promises: rolls("backwardRoll", "backward"),
    },
    {
      name: "floor-roll",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "roll",
          location: here(),
          ...AutoMovieMotionHumanFloor.roll({ ...need(stage.roll, "Roll needs tuck posture and phase timing."), direction: "forward" }),
        });
      },
      promises: rolls("roll", "forward"),
    },
    {
      name: "floor-crab-walk",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "crabWalk",
          location: here(),
          ...AutoMovieMotionHumanFloor.crabWalk({ count: 1, lift: GAIT.lift, lower: GAIT.lower, cycle: GAIT.cycle, to: CRAB }),
        });
      },
      promises: [
        { type: "order", instants: ["settled", "arrived"] },
        chestFaces("up", "settled"),
        chestFaces("up", "arrived"),
        ...bearsOn("settled", ["leftHand", "rightHand", "leftFoot", "rightFoot"]),
        ...cycles(1, [["leftHand", "rightFoot"], ["rightHand", "leftFoot"]]),
        clears("hips", { type: "between", from: "settled", to: "arrived" }, 0),
        covers(BEHIND, -CRAB.z, "settled", "arrived"),
      ],
    },
    ...(
      [
        ["one-half-turn", 1],
        ["two-half-turns", 2],
      ] as const
    ).map(
      ([label, halfTurns]): IMotionFeatureCase => ({
        name: `floor-log-roll-${label}`,
        location: here(),
        performers: [PERFORMER],
        get composition() {
          return lying(a(), stage.supine).play({
            id: "logRoll",
            location: here(),
            ...AutoMovieMotionHumanFloor.logRoll({ type: "halfTurns", toward: "left", halfTurns,
              seconds: need(stage.logRollSeconds, "A log roll needs its duration.") }),
          });
        },
        promises: [
          { type: "order", instants: ["rolling", "rolled", settledBy("logRoll")] },
          trunkOnFloor("logRoll"),
          // An odd count of half turns leaves the chest toward the floor, an
          // even one toward the ceiling, as it lay before the roll.
          chestFaces(halfTurns % 2 === 1 ? "down" : "up", "rolled"),
          { type: "end", base: "lying" },
        ],
      }),
    ),
    {
      name: "floor-log-roll-to-place",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return lying(a(), stage.supine).play({
          id: "logRoll",
          location: here(),
          ...AutoMovieMotionHumanFloor.logRoll({ type: "to", toward: "left", to: ROLL_TO,
            seconds: need(stage.logRollSeconds, "A log roll needs its duration.") }),
        });
      },
      promises: [
        { type: "order", instants: ["rolling", "rolled", settledBy("logRoll")] },
        {
          type: "meet",
          a: { type: "joint", bone: "hips" },
          b: { type: "world", point: ROLL_TO },
          during: { type: "at", instants: ["rolled"] },
          on: "floor",
        },
        { type: "end", base: "lying" },
      ],
    },
    ...(
      [
        ["supine-to-prone", "prone", "left"],
        ["supine-to-prone-right", "prone", "right"],
        ["supine-to-lateral", "lateralLeft", undefined],
      ] as const
    ).map(
      ([label, to, via]): IMotionFeatureCase => ({
        name: `floor-turn-over-${label}`,
        location: here(),
        performers: [PERFORMER],
        get composition() {
          return lying(a(), stage.supine).play({
            id: "turnOver",
            location: here(),
            ...AutoMovieMotionHumanFloor.turnOver({ ...(via === undefined ? { to } : { to, via }), stage: need(stage.turnSeconds, "Turn needs stage seconds."), hold: 0.5 }),
          });
        },
        promises: [
          // It goes over the side it names, and lies there on that shoulder.
          {
            type: "order",
            instants: [{ type: "event", subject: "a", event: "start", action: "turnOver" }, via === "right" ? "lateralRight" : "lateralLeft",
              settledBy("turnOver")],
          },
          via === "right" ? rightSideDown("lateralRight") : leftSideDown("lateralLeft"),
          trunkOnFloor("turnOver"),
          to === "prone" ? chestFaces("down", settledBy("turnOver")) : leftSideDown(settledBy("turnOver")),
          { type: "end", base: "lying" },
        ],
      }),
    ),
    {
      // A way down that no named posture has: over all fours and the left hip onto the back.
      name: "floor-go-down",
      location: here(),
      performers: [PERFORMER],
      composition: a().play({
        id: "goDown",
        location: here(),
        ...AutoMovieMotionHumanFloor.goDown({
          route: [
            { posture: "kneel", name: "knee", seconds: 1, lead: "left" },
            { posture: "quadruped", name: "hands", seconds: 0.8 },
            AutoMovieMotionHumanFloor.overHip("left", "hip", 0.9),
            { posture: "supine", name: "back", seconds: 1.2 },
          ],
          hold: 1,
        }),
      }),
      promises: [
        { type: "order", instants: ["knee", "hands", "hip", settledBy("goDown")] },
        ...bearsOn("hands", ["leftHand", "rightHand", "leftLowerLeg", "rightLowerLeg"]),
        See.past(See.joint("a", "rightUpperLeg"), See.joint("a", "leftUpperLeg"), See.UP, { type: "at", instants: ["hip"] }),
        trunkOnFloor("goDown"),
        lengthways("goDown"),
        chestFaces("up", settledBy("goDown")),
        { type: "end", base: "lying" },
      ],
    },
    {
      // The knees and the hands take a mat ahead of the feet, and the trunk lies on its top.
      name: "floor-lie-down-on-mat",
      location: here(),
      performers: [PERFORMER],
      props: [socialActCase.fixture("mat", AutoMovieArchetypeExerciseMat.create({
        location: here(), kind: "gym", length: 2.4, width: 1.2, thickness: MAT, mass: 6,
      }), socialActCase.at(0, 0, 1.3))],
      composition: a().play({
        id: "lieDown",
        location: here(),
        ...AutoMovieMotionHumanFloor.lieDown({
          from: "standing", kind: "prone", lead: "right", kneel: 1.2, stage: 1, hold: 0.6,
          on: socialActCase.siteOf("mat", "surface"),
        }),
      }),
      promises: [
        { type: "order", instants: ["kneeContact", "handsDown", settledBy("lieDown")] },
        { type: "height", bones: TRUNK, during: atSettled("lieDown"), minimum: MAT - Tolerance.FILM_SITE, maximum: MAT + Tolerance.FILM_SITE },
        lengthways("lieDown"),
        chestFaces("down", settledBy("lieDown")),
        { type: "end", base: "lying" },
      ],
    },
    {
      name: "floor-lie-down-from-all-fours",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        const { stage: seconds, hold } = need(stage.lie?.lateralLeft, "Lying down needs stage and hold seconds.");
        return a()
          .play({ id: "crawlDown", location: here(), ...AutoMovieMotionHumanFloor.crawlDown({ toPalms: 0.6, settle: 0.8 }) })
          .play({
            id: "lieDown",
            location: here(),
            ...AutoMovieMotionHumanFloor.lieDown({ from: "low", kind: "lateralLeft", stage: seconds, hold }),
          });
      },
      promises: [
        { type: "order", instants: ["down", "seatContact", settledBy("lieDown")] },
        // The body goes down without standing up first.
        {
          type: "travel", point: See.joint("a", "hips"), measure: "height", from: "down", to: "seatContact", maximum: 0,
        },
        trunkOnFloor("lieDown"),
        lengthways("lieDown"),
        leftSideDown(settledBy("lieDown")),
        { type: "end", base: "lying" },
      ],
    },
    ...(["supine", "lateral", "turned"] as const).map((rest) => lieOnSurface(stage.bed, rest)),
  ];
}

/**
 * The front of the chest faces the floor or the ceiling at an instant: within a
 * quarter turn of straight down or up, which tells a back from a front.
 */
function chestFaces(
  side: "down" | "up",
  instant: IMotionFeatureCase.Instant,
): IMotionFeaturePromise {
  return {
    type: "aim",
    bone: "chest",
    at: {
      type: "world",
      point: { x: 0, y: side === "down" ? -100 : 100, z: 0 },
    },
    during: { type: "at", instants: [instant] },
    maximum: 90,
  };
}

/** The line from one place to another points along a direction within these degrees. */
function points(
  place: See.Place, of: See.Place, along: IAutoMovieVector3, degrees: number, instant: IMotionFeatureCase.Instant,
): IMotionFeaturePromise {
  return {
    type: "past", point: See.point(place), of: See.point(of), along, as: "share",
    during: { type: "at", instants: [instant] }, minimum: Math.cos(degrees * Math.PI / 180),
  };
}

/** The trunk stands over the hips, which a lying or a leaning body fails. */
function upright(instant: IMotionFeatureCase.Instant): IMotionFeaturePromise {
  return points(See.joint("a", "neck"), See.joint("a", "hips"), See.UP, 30, instant);
}

/** The left shoulder lies under the right one, so the body lies on its left side. */
function leftSideDown(instant: IMotionFeatureCase.Instant): IMotionFeaturePromise {
  return points(See.joint("a", "rightUpperArm"), See.joint("a", "leftUpperArm"), See.UP, 30, instant);
}

function rightSideDown(instant: IMotionFeatureCase.Instant): IMotionFeaturePromise {
  return points(See.joint("a", "leftUpperArm"), See.joint("a", "rightUpperArm"), See.UP, 30, instant);
}

/** The trunk lies level, so the body does not sit. */
function lengthways(action: string): IMotionFeaturePromise {
  return {
    type: "past", point: See.joint("a", "neck"), of: See.joint("a", "hips"), along: See.UP, as: "share",
    during: atSettled(action), minimum: -Math.sin(Math.PI / 6), maximum: Math.sin(Math.PI / 6),
  };
}

/** Each of these bones reaches down to the floor. */
function bearsOn(
  instant: IMotionFeatureCase.Instant, bones: readonly AutoMovieHumanoidBone[],
): readonly IMotionFeaturePromise[] {
  return bones.map((bone) => ({
    type: "height", bones: [bone], during: { type: "at", instants: [instant] }, maximum: Tolerance.FILM_SITE,
  }));
}

/** The lowest point of a bone's body stays over the floor by more than these metres. */
function clears(bone: AutoMovieHumanoidBone, during: IMotionFeatureCase.Span, metres: number): IMotionFeaturePromise {
  return { type: "height", bones: [bone], during, minimum: metres };
}

/** Both knees stay off the floor from the first support on the hands to the end. */
function kneesClear(action: string): readonly IMotionFeaturePromise[] {
  return SIDES.map((side) => clears(`${side}LowerLeg`, { type: "between", from: "down", to: ending(action) }, 0));
}

/** The hips go these metres along a direction of the floor. */
function covers(
  along: IAutoMovieVector3, metres: number, from: IMotionFeatureCase.Instant, to: IMotionFeatureCase.Instant,
): IMotionFeaturePromise {
  return {
    type: "travel", point: See.joint("a", "hips"), along, from, to,
    minimum: metres - Tolerance.FILM_SITE, maximum: metres + Tolerance.FILM_SITE,
  };
}

type Limb = "leftHand" | "rightHand" | "leftLowerLeg" | "rightLowerLeg" | "leftFoot" | "rightFoot";

/**
 * In every cycle the first limbs swing at the stated height while the second ones bear,
 * then the second ones while the first bear.
 */
function cycles(
  count: number, [first, second]: readonly [first: readonly Limb[], second: readonly Limb[]],
): readonly IMotionFeaturePromise[] {
  return Array.from({ length: count }, (_, i) => i + 1).flatMap((n) => ([[first, second], [second, first]] as const).flatMap(
    ([swinging, bearing]): IMotionFeaturePromise[] => {
      const apex: IMotionFeatureCase.IShare = {
        type: "share", from: `${EVENT_LIMBS[swinging[0]!]}Liftoff${n}`, to: `${EVENT_LIMBS[swinging[0]!]}Touchdown${n}`, share: 0.5,
      };
      return [
        ...swinging.map((bone) => clears(bone, { type: "at", instants: [apex] }, GAIT.lift - Tolerance.FILM_SITE)),
        ...bearsOn(apex, bearing),
      ];
    }));
}

/** The seat bears on the floor under an upright trunk. */
function sitsOnFloor(action: string): readonly IMotionFeaturePromise[] {
  return [
    { type: "order", instants: ["kneeContact", settledBy(action), { type: "event", subject: "a", event: "standing", action: "getUp" }] },
    { type: "height", bones: ["hips"], during: atSettled(action), minimum: -Tolerance.FILM_SITE, maximum: Tolerance.FILM_SITE },
    upright(settledBy(action)),
  ];
}

/**
 * A roll carries the hips over the head, with the back on the floor on the way from the
 * head to the feet, or from the feet to the head backward, and stands up farther on.
 */
function rolls(action: string, direction: "forward" | "backward"): readonly IMotionFeaturePromise[] {
  const forward: boolean = direction === "forward";
  const onBack: IMotionFeatureCase.IShare = {
    type: "share", from: forward ? "over" : "tucked", to: forward ? "rolled" : "over", share: 0.5,
  };
  const onFeet: IMotionFeatureCase.IShare = {
    type: "share", from: forward ? "tucked" : "over", to: forward ? "over" : "rolled", share: 0.5,
  };
  return [
    { type: "order", instants: ["tucked", "over", "rolled", "risen"] },
    See.past(See.joint("a", "hips"), See.joint("a", "head"), See.UP, See.at({ type: "event", subject: "a", action, event: "over" })),
    chestFaces("down", onFeet),
    chestFaces("up", onBack),
    { type: "height", bones: TRUNK, during: { type: "at", instants: [onBack] }, minimum: -Tolerance.FILM_SITE, maximum: Tolerance.FILM_SITE },
    {
      type: "travel", point: See.joint("a", "hips"), along: forward ? AHEAD : BEHIND,
      from: { type: "event", subject: "a", action, event: "start" }, to: "risen", per: { measures: ["thigh"] }, minimum: 1,
    },
    See.lands("a", { type: "at", instants: ["risen"] }),
    upright("risen"),
    { type: "end", base: "standing" },
  ];
}

/** The performer lying on the back at the origin, ready to roll or turn. */
function lying(chain: AutoMovieMotionHumanChainCore, transfer: Transfer | undefined): AutoMovieMotionHumanChainCore {
  return chain.play({
    id: "lieDown",
    location: here(),
    ...AutoMovieMotionHumanFloor.lieDown({ ...need(transfer, "Lie-down needs stage and kneel seconds."), kind: "supine", from: "standing" }),
  });
}

/**
 * The lie on a surface: from its near edge onto the back or the side and up again, or onto
 * the back and over to the front on the same surface.
 */
function lieOnSurface(input: IFloorStage["bed"], rest: "supine" | "lateral" | "turned"): IMotionFeatureCase {
  const position = rest === "lateral" ? "lateral" : "supine";
  const lain = settledBy(rest === "turned" ? "turnOver" : "lieOnSurface");
  function prepare() {
    const { model, seed, sit, lower, rise } = need(input, "Bed transfer needs measured bed, seat timing and both transfer times.");
    const staged = stageBedside({ model, performer: PERFORMER, ...(seed === undefined ? {} : { seed }) });
    return { ...staged, sit, lower, rise };
  }
  /** The top of the mattress. A stage without a bed is refused before it is read. */
  const top: number = input?.model.height ?? 0;
  let prepared: ReturnType<typeof prepare> | undefined;
  function resolve() {
    if (prepared === undefined) prepared = prepare();
    return prepared;
  }
  return {
    name: rest === "supine" ? "floor-lie-on-surface" : rest === "lateral" ? "floor-lie-on-surface-side" : "floor-turn-over-on-surface",
    location: here(),
    get performers() { return [resolve().performer]; },
    get props() { return [resolve().bed]; },
    get composition() {
      const lying = AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "sit",
          location: here(),
          ...AutoMovieMotionHumanSeatedTransitions.sit({ ...resolve().sit, seat: { type: "site", entity: "bed", site: "rightSide" }, hold: 0 }),
        })
        .play({
          id: "lieOnSurface",
          location: here(),
          ...AutoMovieMotionHumanFloor.lieOnSurface({ prop: "bed", edge: "rightSide", rise: false, stage: resolve().lower, position, hold: 1 }),
        });
      return rest === "turned"
        ? lying.play({
            id: "turnOver",
            location: here(),
            ...AutoMovieMotionHumanFloor.turnOver({
              to: "prone", via: "left", on: { type: "site", entity: "bed", site: "surface" }, stage: resolve().lower, hold: 1,
            }),
          })
        : lying.play({
            id: "riseFromSurface",
            location: here(),
            ...AutoMovieMotionHumanFloor.lieOnSurface({
              prop: "bed", edge: "rightSide", stage: resolve().rise, position, rise: true, hold: 1,
            }),
          });
    },
    promises: [
      {
        type: "order",
        instants: [
          ending("sit"),
          { type: "event", subject: "a", event: "lateral", action: "lieOnSurface" },
          ...(rest === "lateral" ? [] : [{ type: "event" as const, subject: "a", event: "supine", action: "lieOnSurface" }]),
          lain,
        ],
      },
      // The body lies along the mattress, between the two edges and with its head at the head end.
      { type: "height", bones: TRUNK, during: { type: "at", instants: [lain] }, minimum: top - Tolerance.FILM_SITE, maximum: top + Tolerance.FILM_SITE },
      points(See.joint("a", "neck"), See.joint("a", "hips"), BEHIND, 30, lain),
      See.past(See.joint("a", "hips"), See.siteOf("bed", "rightSide"), LEFT, { type: "at", instants: [lain] }),
      See.past(See.siteOf("bed", "leftSide"), See.joint("a", "hips"), LEFT, { type: "at", instants: [lain] }),
      // Who sat on the right edge with the head end to the right lies down on the right side.
      rightSideDown({ type: "event", subject: "a", event: "lateral", action: "lieOnSurface" }),
      ...(rest === "lateral" ? [] : [chestFaces(rest === "supine" ? "up" : "down", lain)]),
      ...(rest === "turned" ? [
        leftSideDown({ type: "event", subject: "a", event: "lateralLeft", action: "turnOver" }),
        { type: "end" as const, base: "lying" as const },
      ] : [
        // It rises to the seat it left.
        {
          type: "travel" as const, point: See.joint("a", "hips"), from: ending("sit"), to: settledBy("riseFromSurface"),
          maximum: Tolerance.FILM_SITE,
        },
        upright(settledBy("riseFromSurface")),
        { type: "end" as const, base: "seated" as const },
      ]),
    ],
  };
}

/** The body every floor case plays. */
const BODY: string = "m-average";

/** The one person, standing at the origin. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: BODY,
};

/**
 * The arrival of one action. Lying down publishes its own `settled` first, so
 * a bare name would read the lie instead of the action under test.
 */
function settledBy(action: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event: "settled", action };
}

function atSettled(action: string): IMotionFeatureCase.IAt {
  return { type: "at", instants: [settledBy(action)] };
}

/** The last second of an action. */
function ending(action: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event: "end", action };
}

/**
 * The trunk segments with colliders. The chest segment covers the whole rib
 * cage, so the upper chest has none of its own to observe.
 */
const TRUNK: ["hips", "spine", "chest"] = ["hips", "spine", "chest"];

/** The trunk lies on the floor once the body settles, as `lieDown` promises. */
function trunkOnFloor(action: string): IMotionFeaturePromise {
  return { type: "height", bones: TRUNK, during: atSettled(action), minimum: -Tolerance.FILM_SITE, maximum: Tolerance.FILM_SITE };
}

/** Metres of a mat's top above the floor. */
const MAT: number = 0.05;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Directions of a performer who faces +Z. */
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const BEHIND: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const RIGHT: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };

/** One cycle of every crawl: metres ahead and up, seconds down and round. */
const GAIT = { stride: 0.35, lift: 0.04, lower: 1, cycle: 1.2 } as const;

/** The names that the events of a crawl give its limbs. */
const EVENT_LIMBS = {
  leftHand: "leftHand", rightHand: "rightHand", leftFoot: "leftFoot", rightFoot: "rightFoot",
  leftLowerLeg: "leftKnee", rightLowerLeg: "rightKnee",
} as const satisfies Record<Limb, string>;

/** A floor point a metre to the performer's left, where a log roll ends. */
const ROLL_TO: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/** A floor point behind the performer, for the crab walk. */
const CRAB: IAutoMovieVector3 = { x: 0, y: 0, z: -0.35 };
