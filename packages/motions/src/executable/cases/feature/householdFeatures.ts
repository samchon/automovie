import { AutoMovieGeometryQuaternion } from "@automovie/geometry";

import type {
  IAutoMovieBody,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanHousehold } from "../../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import { socialActCase } from "../internal/socialActCase";
import { toolCaseContact } from "../internal/toolCaseContact";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, facing, goesTo, owns, point, region, siteAt, touches, UP, X } from "./workCase";

interface IHouseholdStage {
  cloth?: { model: IAutoMovieModelDeclaration; lift: number } &
    Pick<AutoMovieMotionHumanHousehold.ILoadLaundry, "setback" | "retreat">;
  sponge?: { model: IAutoMovieModelDeclaration; lift: number };
  cup?: { model: IAutoMovieModelDeclaration; lift: number };
  knife?: { model: IAutoMovieModelDeclaration };
  inhaler?: { body: IAutoMovieBody; lift: number };
}

function item<T>(input: T | undefined, name: string): T {
  if (input === undefined) throw new MissingMotionFeatureInput(`Missing ${name} physical declaration and pickup lift.`);
  return input;
}

const DOWN = { x: 0, y: -1, z: 0 } as const;
const BACK = { x: 0, y: 0, z: -1 } as const;

/** Two millimetres: the things meet a place through a hand. */
const CLOSE = 0.002;

/**
 * A held household object keeps its grip through its work: the laundry leaves
 * the hand where it is set down, straight or through an opening, a sponge scrubs there and
 * back on a dish, the whole edge of a knife comes down onto a board, an inhaler's mouthpiece
 * stays at the mouth through the press and the breath, and a medicine cup tips about its lip
 * at the mouth.
 */
export function householdFeatures(stage: IHouseholdStage = {}): readonly IMotionFeatureCase[] {
  return [laundry(stage.cloth, false), laundry(stage.cloth, true), dish(stage.sponge), chop(stage.knife), inhale(stage.inhaler), medicine(stage.cup)];
}

/** The bundle lies down from above on a place before the performer, or is first held through an opening nearer to them. */
function laundry(cloth: IHouseholdStage["cloth"], opened: boolean): IMotionFeatureCase {
  const seat: IAutoMovieVector3 = { x: -0.15, y: 0.9, z: 0.4 };
  const gate: IAutoMovieVector3 = { x: -0.15, y: 1.1, z: 0.28 };
  /** The face of the bundle looks down. */
  const under = ({ x, y, z }: IAutoMovieVector3): IAutoMovieMotionFrameTarget => facing(x, y, z, DOWN, AHEAD);
  const base = siteAt("item", "face");
  return {
    name: opened ? "household-load-laundry-opening" : "household-load-laundry",
    location: here(),
    performers: [PERFORMER],
    get props() { return [onShelf(item(cloth, "cloth").model)]; },
    get composition() {
      const { lift, setback, retreat } = item(cloth, "cloth");
      return taken(lift, "grip", AutoMovieMotionHumanHousehold.loadLaundry({
        bundle: "item", setback, retreat, side: "right", baseSite: "face", receiving: under(seat),
        // The frame looks down like the face, so that its +Y is the way down.
        approach: UP, ...(opened ? { opening: { at: under(gate), seconds: 0.5 } } : {}),
        approachSeconds: 0.8, dwellSeconds: 0.3, retractSeconds: 0.6,
      }));
    },
    promises: [
      actingOrder(...(opened ? ["entered"] : []), "loaded", "released"),
      ...(opened
        ? [{ type: "apart", a: base, b: point(gate.x, gate.y, gate.z), during: actingAt("entered"), maximum: CLOSE } as const]
        : []),
      // It comes straight down over the last stretch.
      {
        type: "past", point: base, of: point(seat.x, seat.y, seat.z), along: UP, minimum: 0.03,
        during: { type: "at", instants: [{ type: "share", from: actingEvent(opened ? "entered" : "start"), to: actingEvent("loaded"), share: 0.7 }] },
      },
      { type: "apart", a: base, b: point(seat.x, seat.y, seat.z), during: actingDuring("loaded", "end"), maximum: CLOSE },
      touches("right", "item", true, actingAt("loaded")), touches("right", "item", false, actingAt("end")),
      { type: "apart", a: region("palmRight"), b: siteAt("item", "grip"), during: actingAt("end"), minimum: 0.06 },
    ],
  };
}

/** Two strokes there and back on a dish, then off it. */
function dish(sponge: IHouseholdStage["sponge"]): IMotionFeatureCase {
  const [height, near, far, clear] = [0.87, 0.31, 0.39, 0.05] as const;
  const on = (z: number): IAutoMovieMotionFrameTarget => facing(-0.15, height, z, UP, AHEAD);
  const face = siteAt("item", "face");
  return {
    name: "household-wash-dish",
    location: here(),
    performers: [PERFORMER],
    get props() { return [onShelf(item(sponge, "sponge").model)]; },
    get composition() {
      return taken(item(sponge, "sponge").lift, "grip", AutoMovieMotionHumanHousehold.washDish({
        sponge: "item", side: "right", from: on(near), to: on(far), count: 2, clear, pace: { approach: 0.7, scrub: 1.6, lift: 0.5 },
      }));
    },
    promises: [
      actingOrder("scrubbing", "scrubTurn1", "scrubTurn2", "scrubbingLeft"),
      {
        type: "past", point: face, of: point(0, height, 0), along: UP, during: actingDuring("scrubbing", "scrubbingLeft"), minimum: -CLOSE, maximum: CLOSE,
      },
      { type: "faces", point: face, toward: DOWN, during: actingDuring("scrubbing", "scrubbingLeft"), maximum: 2 },
      goesTo("item", "face", "scrubbing", "scrubTurn1", AHEAD, far - near - CLOSE),
      { type: "travel", point: face, from: actingEvent("scrubTurn1"), to: actingEvent("scrubTurn2"), maximum: CLOSE },
      goesTo("item", "face", "scrubTurn2", "scrubbingLeft", BACK, far - near - CLOSE),
      goesTo("item", "face", "scrubbingLeft", "end", UP, clear - CLOSE), owns("item", actingDuring("start", "end")),
    ],
  };
}

/** Three cuts from above with a way to the left between them. */
function chop(knife: IHouseholdStage["knife"]): IMotionFeatureCase {
  const [top, height, slice] = [0.92, 0.06, 0.01] as const;
  const edge = siteAt("item", "face");
  const over = (events: readonly string[], minimum: number, maximum: number): IMotionFeaturePromise => ({
    type: "past", point: edge, of: point(0, top, 0), along: UP, during: actingAt(...events), minimum, maximum,
  });
  return {
    name: "household-chop-on-board",
    location: here(),
    performers: [PERFORMER],
    get props() { return [socialActCase.inHand("item", item(knife, "knife").model, "right", "grip")]; },
    composition: standing().play({
      id: "act", location: here(),
      ...AutoMovieMotionHumanHousehold.chopOnBoard({
        knife: "item", side: "right", board: facing(-0.12, top, 0.5, UP, AHEAD), height, count: 3, slice, pace: { raise: 0.6, cut: 0.2, lift: 0.3 },
      }),
    }),
    promises: [
      actingOrder("raised", "cut1", "lifted1", "cut2", "lifted2", "cut3"),
      over(["raised", "lifted1", "lifted2", "end"], height - CLOSE, height + CLOSE), over(["cut1", "cut2", "cut3"], -CLOSE, CLOSE),
      // The edge looks down at the board, so that the whole blade meets it.
      { type: "faces", point: edge, toward: DOWN, during: actingDuring("raised", "end"), maximum: 2 },
      { type: "travel", point: edge, from: actingEvent("cut1"), to: actingEvent("cut3"), along: X, minimum: 2 * slice - CLOSE, maximum: 2 * slice + CLOSE },
      owns("item", actingDuring("start", "end")),
    ],
  };
}

/** The mouthpiece is at the mouth through the press and the breath, the canister up. */
function inhale(inhaler: IHouseholdStage["inhaler"]): IMotionFeatureCase {
  const piece = siteAt("item", "mouthpiece");
  return {
    name: "household-use-inhaler",
    location: here(),
    performers: [PERFORMER],
    get props() { return [canister(item(inhaler, "inhaler").body)]; },
    get composition() {
      return taken(item(inhaler, "inhaler").lift, "grip", AutoMovieMotionHumanHousehold.useInhaler({
        inhaler: "item", side: "right", gap: 0, press: { type: "pose", digit: "index", flexion: [20, 15, 5] },
        pace: { raise: 0.8, press: 0.25, release: 0.3, breathe: 1, lower: 0.7 },
      }));
    },
    promises: [
      actingOrder("sealed", "actuated", "breathing", "sealedLeft"),
      { type: "apart", a: piece, b: region("mouth"), during: actingDuring("sealed", "sealedLeft"), maximum: CLOSE },
      { type: "faces", point: piece, toward: BACK, during: actingDuring("sealed", "sealedLeft"), maximum: 20 },
      { type: "past", point: siteAt("item", "grip"), of: piece, along: UP, during: actingDuring("sealed", "sealedLeft"), minimum: 0.02 },
      { type: "bend", bone: "rightIndexProximal", axis: "flexion", since: actingEvent("sealed"), during: actingAt("breathing"), minimum: -3, maximum: 3 },
      { type: "apart", a: piece, b: region("mouth"), during: actingAt("end"), minimum: 0.15 }, owns("item", actingDuring("start", "end")),
    ],
  };
}

/** The cup is taken by its handle, which is opposite the lip, so that the lip comes to the mouth. */
function medicine(cup: IHouseholdStage["cup"]): IMotionFeatureCase {
  const lip = siteAt("item", "lip");
  const tip = 30;
  /** Degrees between the rim's own up and the world's. */
  const leans = (during: IMotionFeatureCase.Span, minimum: number, maximum: number): IMotionFeaturePromise =>
    ({ type: "faces", point: lip, toward: UP, during, minimum, maximum });
  return {
    name: "household-take-medicine",
    location: here(),
    performers: [PERFORMER],
    get props() { return [onShelf(item(cup, "cup").model)]; },
    get composition() {
      return taken(item(cup, "cup").lift, "handle", AutoMovieMotionHumanHousehold.takeMedicine({
        cup: "item", side: "right", gap: 0.004, tipDegrees: tip, swallow: { share: 0.8, seconds: 0.8 },
        pace: { raise: 0.8, tip: 0.4, drink: 0.5, lower: 0.7 },
      }));
    },
    promises: [
      actingOrder("atLips", "tipped", "gulp1", "gulp2", "gulp3", "gulp4", "tippedLeft"),
      { type: "apart", a: lip, b: region("mouth"), during: actingDuring("atLips", "tippedLeft"), maximum: 0.015 },
      leans(actingAt("atLips"), 0, 12), leans(actingDuring("tipped", "tippedLeft"), tip - 12, tip + 12),
      // The far side rises about the lip as the top comes to the face. It would sink if the cup poured the other way.
      goesTo("item", "handle", "atLips", "tipped", UP, 0.02),
      { type: "apart", a: lip, b: region("mouth"), during: actingAt("end"), minimum: 0.15 }, owns("item", actingDuring("start", "end")),
    ],
  };
}

/** The performer before anything happens. */
function standing(): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a").play({ id: "stand", location: here(), ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }) });
}

/** Stand, take the object from the bench beside the right hand and do the act with it. */
function taken(lift: number, handle: string, play: IAutoMovieMotionHumanPlay): AutoMovieMotionHumanChainCore {
  return standing()
    .play({
      id: "pickUp",
      location: here(),
      ...AutoMovieMotionHumanHandling.pickUp({ prop: "item", handle, hand: "right", lift, gripClosed: 0.15 }),
    })
    .play({ id: "act", location: here(), ...play });
}

function onShelf(subject: IAutoMovieModelDeclaration): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "item",
    location: here(),
    subject,
    frame: { position: SHELF, rotation: AutoMovieGeometryQuaternion.identity() },
  });
}

/**
 * An inhaler: a capsule along its +Y, its `grip` on its right side and its `mouthpiece` 30 mm
 * past its near side, out of it and with the canister up. The sizes are authored.
 */
function canister(body: IAutoMovieBody): IAutoMovieMotionPerformance.IProp {
  const [length, radius] = [0.09, 0.015] as const;
  return rigidCaptureProp(
    {
      id: "item",
      location: here(),
      frame: { position: SHELF, rotation: AutoMovieGeometryQuaternion.identity() }, points: {},
    },
    "household-item", body,
    [
      {
        id: "body",
        material: "wood",
        transform: {
          position: { x: 0, y: length / 2, z: 0 },
          rotation: AutoMovieGeometryQuaternion.identity(),
        },
        kind: "capsule",
        radius,
        halfLength: length / 2 - radius,
      },
    ],
    [
      toolCaseContact("mouthpiece", "surface", { x: 0, y: radius, z: -radius - 0.03 }, BACK, X),
      toolCaseContact(
        "grip",
        "handle",
        { x: -radius, y: length / 2, z: 0 },
        { x: -1, y: 0, z: 0 },
        UP,
        { grip: "power", aperture: 2 * radius, length },
      ),
    ],
  );
}

/** The one person. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};

/** The bench beside the right hand. */
const SHELF: IAutoMovieVector3 = { x: -0.25, y: 0.95, z: 0.3 };
