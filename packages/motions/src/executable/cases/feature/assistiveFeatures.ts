import { AutoMovieArchetypeLongCane, AutoMovieArchetypeSeat, AutoMovieArchetypeWheelchair } from "@automovie/archetypes";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";

import { supportedPlay } from "../../../internal/play/supportedPlay";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanAssistive as Assistive } from "../../../templates/carrier/AutoMovieMotionHumanAssistive";
import { AutoMovieMotionHumanEveryday as Everyday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, goesTo, gripsOn, region, siteAt, still, touches, UP, workCase, X } from "./workCase";

const { at, fixture, siteOf, world } = socialActCase;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/assistiveFeatures.ts", line: 1, column: 1,
};

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** A chair is pushed along, turned, locked, left and gained, and a cane sweeps. None has been played yet. */
export function assistiveFeatures(): readonly IMotionFeatureCase[] {
  return [propel(), turn(), locks(), leave(), gain(), sweep("constantContact"), sweep("twoPointTouch")];
}

const wheelchair = () => AutoMovieArchetypeWheelchair.create({
  location: LOCATION, id: "chair", kind: "selfPropelled", model: "ergo3-410-7",
  wheelLocks: true, swingAwayFootplates: true, removableArmrests: true,
}, 1);

/** Where a person stands in front of that seat, whose front edge is 0.435 metres ahead of the axle. */
const FRONT = { x: 0, y: 0, z: 0.56 } as const;

const sit = (carrier: string): IAutoMovieMotionHumanPlay =>
  Everyday.sit({ descent: 0.4, forward: 0.3, settle: 0.4, hold: 0.3, seat: { carrier, point: "seat" } });

/** The soles go up onto the footplates of the chair one sits on. */
const RESTED: IAutoMovieMotionHumanPlay = supportedPlay({
  name: "footplates", phases: [{ name: "lifting", length: 0.7, event: false }, { name: "rested", length: 0.3 }], decisive: "rested", work: [],
  base: Base.support<string>({
    balance: "static", ends: "seated",
    contacts: [
      { effector: { type: "pelvis" } },
      ...SIDES.map((side) => ({ effector: { type: "foot" as const, side }, target: siteOf("chair", `${side}Footplate`), start: "rested", lift: 0.04 })),
    ],
  }),
});

/** Seconds from the first one of the film until the hands have the rims: stand, sit, feet up and reach. */
const CAUGHT = 3.5;

/** The chair rolls on a path of its own from the first catch on, with its rider in front of it before. */
function rolling(trajectory: IAutoMovieMotionTrajectory.ITrajectory): NonNullable<IMotionFeatureCase["placement"]> {
  const model = wheelchair();
  const reference = { type: "reference", target: "model", id: model.id, location: LOCATION } as const;
  const rig: IAutoMovieMotionPerformance.IPerformer = {
    id: "chair", location: LOCATION,
    source: { type: "spawn", subject: reference, frame: at(0, 0, 0) },
    actions: [{
      id: "rolls", location: LOCATION,
      program: {
        type: "program", id: "roll", location: LOCATION, parameters: [{ type: "movement", name: "path" }],
        commands: [{ type: "solve", id: "pose", location: LOCATION, law: { type: "movement", movement: "path" } }], outputs: ["pose"],
      },
      bindings: [{ type: "movement", name: "path", value: { type: "vehicle", model: reference, guide: { type: "trajectory", trajectory } } }],
    }],
  };
  return { model, site: "seat", rig, place: () => ({ performers: [{ subject: "a", body: "m-average", at: FRONT }] }) };
}

const STROKES = {
  wheelchair: "chair", rimRadius: AutoMovieArchetypeWheelchair.RIM / 2, perTurn: 1, catch: -30, arc: 90,
  recovery: Assistive.RECOVERIES.semicircular, lean: { angle: 8 }, reach: 0.8, withdraw: 0.7,
} as const satisfies Omit<Assistive.IStrokes, "pushes">;

/** The palms are on the chair through every push and off it on the way back, and the soles stay up. */
const strokes = (pushes: number): readonly IMotionFeaturePromise[] => [
  ...Array.from({ length: pushes }, (_, i) => i + 1).flatMap((k): readonly IMotionFeaturePromise[] => [
    ...SIDES.map((side) => touches(side, "chair", true, actingDuring(`catch${k}`, `release${k}`))),
    ...(k < pushes ? SIDES.map((side) => touches(side, "chair", false, actingAt(`return${k}`))) : []),
  ]),
  { type: "contact", part: "leftFoot", with: "chair", open: true, during: actingDuring("start", "end") },
  { type: "contact", part: "rightFoot", with: "chair", open: true, during: actingDuring("start", "end") },
];

function propel(): IMotionFeatureCase {
  return {
    ...workCase({
      name: "assistive-wheelchair-propel", before: [sit("chair"), RESTED],
      play: Assistive.wheelchairSelfPropel({ mode: "propel", ...STROKES, pushes: 3 }),
      promises: [
        actingOrder("catch1", "release1", "return1", "catch2", "release2", "return2", "catch3", "release3"), ...strokes(3),
        // Two turns of a 0.61 metre wheel lie between the first catch and the third.
        { type: "travel", point: region("sternum"), from: actingEvent("catch1"), to: actingEvent("catch3"), along: AHEAD, minimum: 3.6, maximum: 4 },
      ],
    }),
    placement: rolling({
      start: { x: 0, z: 0, heading: 0 }, legs: [{ kind: "straight", length: 6 }],
      time: CAUGHT, startSpeed: 0, acceleration: 0.6, cruise: 1, endSpeed: 1,
    }),
  };
}

function turn(): IMotionFeatureCase {
  return {
    ...workCase({
      name: "assistive-wheelchair-turn", before: [sit("chair"), RESTED],
      play: Assistive.wheelchairSelfPropel({ mode: "turn", ...STROKES, pushes: 1, toward: "left", inner: "brake", grip: 20 }),
      promises: [
        actingOrder("catch1", "release1"),
        touches("right", "chair", true, actingDuring("catch1", "release1")), touches("left", "chair", true, actingDuring("catch1", "release1")),
        // It goes round the wheel that is held, and the other one swings ahead of it.
        still("chair", "leftRim", "catch1", "release1"), goesTo("chair", "rightRim", "catch1", "release1", AHEAD, 0.3),
      ],
    }),
    placement: rolling({
      // Half the 0.565 metres between the two tyres.
      start: { x: 0, z: 0, heading: 0 }, legs: [{ kind: "turn", radius: 0.2825, angle: 90 }],
      time: CAUGHT, startSpeed: 0, acceleration: 0.4, deceleration: 0.4, cruise: 0.4, endSpeed: 0,
    }),
  };
}

function locks(): IMotionFeatureCase {
  return {
    ...workCase({
      name: "assistive-wheelchair-locks", props: [fixture("chair", wheelchair(), at(0, 0, 0))], before: [sit("chair"), RESTED],
      play: Assistive.wheelchairSelfPropel({
        mode: "engageLocks", wheelchair: "chair", travel: 22, order: "together",
        seconds: { reach: 0.8, throw: 0.3, settle: 0.2, withdraw: 0.7 },
      }),
      promises: [
        actingOrder("leversHeld", "leversLocked", "leversLeft"),
        ...SIDES.flatMap((side): readonly IMotionFeaturePromise[] => [
          gripsOn(side, "chair", `${side}WheelLockGrip`, "leversHeld", "leversLeft"),
          goesTo("chair", `${side}WheelLockGrip`, "leversHeld", "leversLocked", AHEAD, 0.02),
          still("chair", `${side}WheelLockGrip`, "leversLocked", "end"),
        ]),
      ],
    }),
    performers: [{ subject: "a", body: "m-average", at: FRONT }],
  };
}

/** A chair of the same height stands at the left and is turned toward the wheelchair. */
const DINING: IAutoMovieMotionPerformance.IProp = fixture(
  "dining", AutoMovieArchetypeSeat.create({ location: LOCATION, id: "dining", kind: "dining", mass: 5 }, 1), at(0.6, 0, 0.1, -30),
);

/** The wheelchair with its left armrest off the sockets and both plates swung out. */
const OPENED: IAutoMovieMotionPerformance.IProp = {
  ...fixture("chair", wheelchair(), at(0, 0, 0)), travels: { leftArmRelease: 0.1, footplateHingeLeft: 90, footplateHingeRight: 90 },
};

/** A palm behind the front edge of the other seat, on the side of the way. */
const PALM = { type: "proportional", of: siteOf("dining", "seat"), axes: "of", x: { metres: 0.12 }, z: { metres: -0.1 } } as const;

const ACROSS = {
  wheelchair: "chair", destination: { seat: siteOf("dining", "seat"), hand: PALM }, edge: 0.14, lift: 0.04,
  stance: { left: world(0.35, 0, 0.62), right: world(0.12, 0, 0.62) }, ...Assistive.TRANSFER,
} as const satisfies Omit<Assistive.ITransfer, "direction" | "transferSide">;

/** The weight is on palms and soles alone in the middle, and the hips are on the other seat after it. */
const crossing = (over: string): readonly IMotionFeaturePromise[] => [
  actingOrder("planted", "forward", "braced", "lifted", "across", "landed", "settled"),
  ...(["leftHand", "rightHand", "leftFoot", "rightFoot"] as const).map((part): IMotionFeaturePromise => ({
    type: "contact", part, open: true, during: actingDuring("braced", "settled"),
  })),
  { type: "contact", part: "seat", open: false, during: actingAt("across") },
  { type: "contact", part: "seat", with: over, open: true, during: actingDuring("landed", "end") },
  { type: "end", base: "seated" },
];

function leave(): IMotionFeatureCase {
  return {
    ...workCase({
      name: "assistive-transfer-out", props: [OPENED, DINING], before: [sit("chair")],
      play: Assistive.wheelchairIndependentTransfer({ direction: "outOfChair", transferSide: "left", ...ACROSS }),
      promises: [
        ...crossing("dining"),
        { type: "travel", point: { type: "joint", bone: "hips" }, from: actingEvent("lifted"), to: actingEvent("landed"), along: X, minimum: 0.35 },
      ],
    }),
    performers: [{ subject: "a", body: "m-average", at: FRONT }],
  };
}

/** Back again: the first move brings the performer onto the other seat. */
function gain(): IMotionFeatureCase {
  return {
    ...workCase({
      name: "assistive-transfer-in", props: [OPENED, DINING],
      before: [sit("chair"), Assistive.wheelchairIndependentTransfer({ direction: "outOfChair", transferSide: "left", ...ACROSS })],
      play: Assistive.wheelchairIndependentTransfer({
        direction: "intoChair", transferSide: "right", ...ACROSS,
      }),
      promises: [
        ...crossing("chair"), actingOrder("settled", "rightRested", "leftRested"),
        { type: "travel", point: { type: "joint", bone: "hips" }, from: actingEvent("lifted"), to: actingEvent("landed"), along: { x: -1, y: 0, z: 0 }, minimum: 0.35 },
        { type: "contact", part: "leftFoot", with: "chair", open: true, during: actingAt("end") },
        { type: "contact", part: "rightFoot", with: "chair", open: true, during: actingAt("end") },
      ],
    }),
    performers: [{ subject: "a", body: "m-average", at: FRONT }],
  };
}

/** Four steps ahead with a cane in the right hand, and two taps on the riser of a kerb after an arc walk. */
function sweep(technique: Assistive.ISweepWalk["technique"]): IMotionFeatureCase {
  const taps: boolean = technique === "twoPointTouch";
  return workCase({
    name: `assistive-cane-${technique}`,
    props: [socialActCase.inHand("cane", AutoMovieArchetypeLongCane.create({
      location: LOCATION, id: "cane", length: 1.32, diameter: 0.012, mass: 0.25, gripLength: 0.2, gripDiameter: 0.026,
    }, 1), "right", "grip")],
    play: Assistive.whiteCaneSweepWalk({
      cane: "cane", hand: "right", technique, lead: "left", aheadMetres: 0.9,
      steps: [0.45, 1, 1.55, 1.55].map((z) => world(0, 0, z)), seconds: { ready: 0.8, step: 0.6, settle: 0.4 },
      ...(taps ? { probe: { target: world(0, 0.08, 2.5, -90, X), liftMetres: 0.04, seconds: 0.5 } } : {}),
    }),
    promises: [
      actingOrder("leave1", "cross1", "strike1", "leave2", "strike2", "strike3", "strike4", ...(taps ? ["tap1", "lift", "tap2"] : [])),
      { type: "custody", subject: "a", prop: "cane", during: actingDuring("start", "end") },
      // The tip is out to the right as the left foot lands and to the left as the right one does.
      { type: "past", point: siteAt("cane", "tip"), of: region("sternum"), along: { x: -1, y: 0, z: 0 }, during: actingAt("strike1", "strike3"), minimum: 0.15 },
      { type: "past", point: siteAt("cane", "tip"), of: region("sternum"), along: X, during: actingAt("strike2", "strike4"), minimum: 0.15 },
      {
        type: "past", point: siteAt("cane", "tip"), of: { type: "world", point: { x: 0, y: 0, z: 0 } }, along: UP,
        during: actingAt("cross2", "cross3"), ...(taps ? { minimum: 0.02 } : { minimum: -0.005, maximum: 0.005 }),
      },
      ...(taps ? [{ type: "meet" as const, a: siteAt("cane", "tip"), b: { type: "world" as const, point: { x: 0, y: 0.08, z: 2.5 } }, during: actingAt("tap1", "tap2") }] : []),
      { type: "end", base: "standing" },
    ],
  });
}
