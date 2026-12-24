import {
  AutoMovieArchetypeBag, AutoMovieArchetypeBarHospitality, AutoMovieArchetypeDrinkware, AutoMovieArchetypePaper,
  AutoMovieArchetypePaymentHardware, AutoMovieArchetypePourVessel, AutoMovieArchetypeRetailCheckout, AutoMovieArchetypeServingTray,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanService as Service } from "../../../templates/everyday/tasks/AutoMovieMotionHumanService";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, BENCH, goesTo, gripsOn, owns, region, siteAt, TOP, touches, UP, workCase, X } from "./workCase";

const { at, fixture, inHand, loose, siteOf, world } = socialActCase;

/** Scan and bag, pay with a card and a code, tear a receipt, serve from a tray, shake, tamp and pour. */
export function serviceFeatures(): readonly IMotionFeatureCase[] {
  return [...checkout(), ...payment(), ...table(), ...bar()];
}

/** A plastic bottle of half a litre, held round its body and by its neck. */
function bottle(id: string, frame: IAutoMovieRigidTransform): IAutoMovieMotionPerformance.IProp {
  return loose(id, AutoMovieArchetypeDrinkware.create({ location: LOCATION, id, kind: "waterBottle", wall: 0.001, height: 0.22, diameter: 0.065, neckDiameter: 0.028, neckHeight: 0.03, mass: 0.023 }, 1), frame);
}

function checkout(): readonly IMotionFeatureCase[] {
  const { REFERENCE, create } = AutoMovieArchetypeRetailCheckout;
  // Its glass lies ahead of the cashier, the belt on the right and the packing end on the left.
  const counter = fixture("counter", create({ location: LOCATION, id: "counter", kind: "checkoutCounter", ...REFERENCE.checkoutCounter }), at(-0.3, 0, 0.6));
  const height: number = REFERENCE.checkoutCounter.height;
  const tote = fixture("tote", AutoMovieArchetypeBag.create({
    location: LOCATION, id: "tote", kind: "tote", width: 0.34, height: 0.32, depth: 0.16, handleDrop: 0.18, strapDrop: 0.58, handleDiameter: 0.025, mass: 0.6,
  }), at(0.42, height, 0.45));
  const item = (name: string, slot: number): Service.IScannedItem => ({
    name, prop: name, grip: "body", pass: "neck", code: "body",
    // The side of the bottle toward the glass, turned a little on the way.
    sweep: { from: world(-0.08, height + 0.06, 0.45, 180, AHEAD), to: world(0.12, height + 0.06, 0.45, 165, AHEAD) },
    meet: world(0.1, height + 0.25, 0.35, 90, AHEAD),
    bag: { type: "rest", on: { type: "offset", of: siteOf("tote", "inside"), transform: at(slot, 0, 0) } },
    drop: 0.3, seconds: { reach: 0.7, way: 0.6, sweep: 0.5, pass: 0.4, withdraw: 0.4 },
  });
  const gun = at(-0.25, TOP, 0.5);
  const scanned = (name: string): readonly IMotionFeaturePromise[] => [
    { type: "apart", a: siteAt(name, "body"), b: siteAt("counter", "scannerBed"), during: actingAt(`${name}Scanned`), maximum: 0.2 },
    goesTo(name, "body", `${name}Scanned`, `${name}Swept`, X, 0.18),
    // The barcode looks down into the glass all the way over it.
    { type: "faces", point: siteAt(name, "body"), toward: { x: 0, y: -1, z: 0 }, during: actingDuring(`${name}Scanned`, `${name}Swept`), maximum: 20 },
    touches("right", name, true, actingDuring(`${name}Taken`, `${name}Offered`)), touches("left", name, true, actingAt(`${name}Passed`)),
    { type: "apart", a: siteAt(name, "body"), b: siteAt("tote", "inside"), during: actingAt("end"), maximum: 0.2 },
  ];
  return [
    workCase({
      name: "service-flatbed-scan",
      props: [counter, tote, bottle("water", at(-0.3, height, 0.42)), bottle("juice", at(-0.42, height, 0.42))],
      play: Service.scanAndBagCheckout({ type: "flatbed", hand: "right", items: [item("water", 0.09), item("juice", -0.09)] }),
      promises: [
        actingOrder("waterTaken", "waterScanned", "waterSwept", "waterOffered", "waterPassed", "waterPlaced", "juiceTaken", "juiceSwept", "juicePlaced"),
        ...scanned("water"), ...scanned("juice"),
      ],
    }),
    workCase({
      name: "service-handheld-scan",
      props: [
        BENCH, bottle("water", at(0.1, TOP, 0.6)),
        loose("scanner", create({ location: LOCATION, id: "scanner", kind: "barcodeScanner", ...REFERENCE.barcodeScanner }), gun),
      ],
      play: Service.scanAndBagCheckout({
        type: "handheld", hand: "right", scanner: "scanner", dock: { type: "rest", on: { type: "world", transform: gun } },
        // The window looks at the bottle from its right.
        aims: [{ name: "water", window: world(-0.08, TOP + 0.12, 0.55, -90, AHEAD) }],
        reach: 0.6, way: 0.5, squeeze: 0.1, dwell: 0.2, withdraw: 0.4,
      }),
      promises: [
        actingOrder("scannerTaken", "water", "waterScanned", "waterEased", "scannerPlaced"),
        gripsOn("right", "scanner", "grip", "scannerTaken", "scannerPlaced"),
        { type: "meet", a: region("indexPadRight"), b: siteAt("scanner", "triggerPad"), during: actingAt("waterScanned"), within: 0.015 },
        { type: "apart", a: siteAt("scanner", "scanWindow"), b: siteAt("water", "body"), during: actingAt("waterScanned"), maximum: 0.25 },
        { type: "faces", point: siteAt("scanner", "scanWindow"), toward: X, during: actingDuring("water", "waterEased"), maximum: 5 },
        { type: "travel", point: siteAt("scanner", "grip"), from: actingEvent("start"), to: actingEvent("end"), maximum: 0.01 },
        touches("right", "scanner", false, actingAt("end")),
      ],
    }),
  ];
}

/** A card terminal on a bench, its keys toward the payer, or its printer toward the cashier. */
function payment(): readonly IMotionFeatureCase[] {
  const { REFERENCE, create } = AutoMovieArchetypePaymentHardware;
  const terminal = fixture("terminal", create({ location: LOCATION, id: "terminal", kind: "cardTerminal", ...REFERENCE.cardTerminal }), at(-0.12, TOP, 0.5, 180));
  const card = inHand("card", create({ location: LOCATION, id: "card", kind: "paymentCard", ...REFERENCE.paymentCard }), "right", "grip");
  const shared = { hand: "right", card: "card", terminal: "terminal", extend: 0.7, withdraw: 0.6 } as const;
  const kept: readonly IMotionFeaturePromise[] = [owns("card", actingAt("end")), gripsOn("right", "card", "grip", "start", "end")];
  const chip = { type: "chipInsert", ...shared, ahead: 0.02, depth: 0.012, slide: 0.35, dwell: 0.8 } as const;
  return [
    workCase({
      name: "service-card-tap",
      props: [BENCH, terminal, card],
      play: Service.paymentAndReceiptExchange({ type: "tap", ...shared, gap: 0.015, dwell: 0.6 }),
      promises: [
        actingOrder("tapped"), ...kept,
        { type: "apart", a: siteAt("card", "tapFace"), b: siteAt("terminal", "tapZone"), during: actingDuring("tapped", "tappedLeft"), minimum: 0.01, maximum: 0.02 },
      ],
    }),
    workCase({
      name: "service-card-chip",
      props: [BENCH, terminal, card],
      play: Service.paymentAndReceiptExchange(chip),
      promises: [
        actingOrder("chipAhead", "chipIn", "chipOut"), ...kept,
        { type: "apart", a: siteAt("card", "chipEnd"), b: siteAt("terminal", "chipSlot"), during: actingAt("chipAhead", "chipOut"), minimum: 0.015 },
        // The slot of a terminal that is turned to the payer looks toward the payer.
        goesTo("card", "chipEnd", "chipAhead", "chipIn", AHEAD, 0.025), goesTo("card", "chipEnd", "chipIn", "chipOut", { x: 0, y: 0, z: -1 }, 0.025),
      ],
    }),
    workCase({
      name: "service-card-swipe",
      props: [BENCH, terminal, card],
      play: Service.paymentAndReceiptExchange({ type: "swipe", ...shared, along: { from: -0.08, to: 0.08 }, stroke: 0.4 }),
      promises: [actingOrder("swipeStart", "swiped"), ...kept, goesTo("card", "magstripe", "swipeStart", "swiped", undefined, 0.15)],
    }),
    workCase({
      name: "service-pin-entry",
      props: [BENCH, terminal],
      play: Service.paymentAndReceiptExchange({
        type: "pinEntry", terminal: "terminal", hand: "right", digit: "indexTip", code: "2580", shield: world(-0.08, TOP + 0.16, 0.46, 180, AHEAD),
        travel: 0.001, reach: 0.7, dwell: 0.08, gap: 0.22, withdraw: 0.5,
      }),
      promises: [
        actingOrder("pin1", "pin2", "pin3", "pin4", "pin5"),
        ...["pin2", "pin5", "pin8", "pin0", "pinEnter"].map((key, i): IMotionFeaturePromise => ({
          type: "meet", a: region("indexTipRight"), b: siteAt("terminal", key), during: actingAt(`pin${i + 1}`), within: 0.003,
        })),
        { type: "past", point: region("palmLeft"), of: siteAt("terminal", "pin5"), along: UP, minimum: 0.08, during: actingDuring("pin1", "pin5") },
        { type: "apart", a: region("palmLeft"), b: siteAt("terminal", "pin5"), maximum: 0.25, during: actingDuring("pin1", "pin5") },
      ],
    }),
    workCase({
      name: "service-tear-receipt",
      props: [
        BENCH, terminal,
        {
          // The strip stands in the slot, its grip at the top.
          ...loose("receipt", AutoMovieArchetypePaper.create({
            location: LOCATION, id: "receipt", format: "sheet", width: 0.057, length: 0.12, thickness: 0.0001, mass: 0.0005,
          }), at(0, 0, 0)),
          mounted: { prop: "terminal", point: "receiptSlot", offset: at(0, 0.06, 0, 90, X) },
        },
      ],
      play: Service.paymentAndReceiptExchange({
        type: "tearReceipt", hand: "right", receipt: "receipt",
        torn: world(-0.12, TOP + 0.22, 0.5, 90, X), offer: world(-0.05, 1.15, 0.5, 45, X), reach: 0.7, tear: 0.15, extend: 0.6, hold: 0.6,
      }),
      promises: [
        actingOrder("receiptTaken", "torn", "offered"), gripsOn("right", "receipt", "grip", "receiptTaken", "end"),
        goesTo("receipt", "grip", "receiptTaken", "torn", UP, 0.05), owns("receipt", actingAt("end")),
      ],
    }),
  ];
}

/** A tray on the palm, brought to a table where a glass is served or cleared. */
function table(): readonly IMotionFeatureCase[] {
  const height: number = 0.74;
  const board = fixture("table", AutoMovieArchetypeTable.create({ kind: "desk", id: "table", location: LOCATION, height, length: 1.2, depth: 0.635, mass: 40 }, 1), at(0, 0, 2.75));
  const onPalm = (side: AutoMovieHumanSide) =>
    inHand("tray", AutoMovieArchetypeServingTray.create({ location: LOCATION, id: "tray", model: "grilltider", mass: 0.6, wall: 0.004 }), side, "palm");
  const tray = onPalm("left");
  const glass = AutoMovieArchetypeDrinkware.create({ location: LOCATION, id: "glass", kind: "glass", wall: 0.003, height: 0.12, diameter: 0.075, mass: 0.23 }, 1);
  const spot = at(-0.2, height, 2.55);
  const shared = { tray: "tray", hand: "left", raise: 0.8, route: { target: world(0, 0, 2) } } as const;
  const paces = { reach: 0.7, carry: 0.8, withdraw: 0.5 } as const;
  const level = (during: IMotionFeatureCase.Span): readonly IMotionFeaturePromise[] => (["leftHandle", "rightHandle"] as const).map((site) => ({
    // Two degrees over the 20 cm from the middle to a handle.
    type: "past", point: siteAt("tray", site), of: siteAt("tray", "inside"), along: UP, during, minimum: -0.03, maximum: 0.03,
  }));
  const walked: IMotionFeaturePromise = {
    type: "travel", point: { type: "root" }, from: actingEvent("start"), to: actingEvent("arrived"), along: AHEAD, minimum: 1.9,
  };
  return [
    // The same place on the other palm lies outside the right shoulder.
    workCase({
      name: "service-tray-high-right",
      props: [board, onPalm("right"), { ...loose("glass", glass, at(0, 0, 0)), mounted: { prop: "tray", point: "rest", offset: at(0, 0, 0) } }],
      play: Service.serveTrayAndTable({
        ...shared, hand: "right", carry: Service.CARRY.high,
        moves: [{ name: "glass", prop: "glass", grip: "body", to: { type: "rest", on: { type: "world", transform: at(0.2, height, 2.55) } }, ...paces }],
      }),
      promises: [
        actingOrder("raised", "arrived", "glassTaken", "glassPlaced"), walked, ...level(actingDuring("raised", "end")),
        { type: "past", point: siteAt("tray", "palm"), of: region("shoulderRight"), along: { x: -1, y: 0, z: 0 }, during: actingDuring("raised", "end"), minimum: 0.03 },
        touches("left", "glass", false, actingAt("end")), touches("right", "tray", true, actingDuring("start", "end")),
      ],
    }),
    workCase({
      name: "service-tray-high",
      props: [board, tray, { ...loose("glass", glass, at(0, 0, 0)), mounted: { prop: "tray", point: "rest", offset: at(0, 0, 0) } }],
      play: Service.serveTrayAndTable({
        ...shared, carry: Service.CARRY.high,
        moves: [{ name: "glass", prop: "glass", grip: "body", to: { type: "rest", on: { type: "world", transform: spot } }, ...paces }],
      }),
      promises: [
        actingOrder("raised", "arrived", "glassTaken", "glassPlaced"), walked, ...level(actingDuring("raised", "end")),
        { type: "past", point: siteAt("tray", "palm"), of: region("shoulderLeft"), along: UP, during: actingDuring("raised", "end"), minimum: 0 },
        { type: "past", point: siteAt("tray", "palm"), of: region("shoulderLeft"), along: X, during: actingDuring("raised", "end"), minimum: 0.03 },
        { type: "apart", a: siteAt("glass", "body"), b: { type: "world", point: spot.position }, during: actingAt("end"), maximum: 0.12 },
        touches("right", "glass", false, actingAt("end")), touches("left", "tray", true, actingDuring("start", "end")),
      ],
    }),
    workCase({
      name: "service-tray-low-clear",
      props: [board, tray, loose("glass", glass, spot)],
      play: Service.serveTrayAndTable({
        ...shared, carry: Service.CARRY.low,
        moves: [{ name: "glass", prop: "glass", grip: "body", to: { type: "mount", entity: "tray", site: "rest" }, ...paces }],
      }),
      promises: [
        actingOrder("raised", "arrived", "glassTaken", "glassPlaced"), walked, ...level(actingDuring("raised", "end")),
        { type: "past", point: region("shoulderLeft"), of: siteAt("tray", "palm"), along: UP, during: actingDuring("raised", "end"), minimum: 0.15 },
        { type: "apart", a: siteAt("glass", "body"), b: siteAt("tray", "rest"), during: actingDuring("glassPlaced", "end"), maximum: 0.12 },
      ],
    }),
  ];
}

/** A shaken drink, a tamped and locked filter holder and steamed milk poured into a cup. */
function bar(): readonly IMotionFeatureCase[] {
  const { REFERENCE, create } = AutoMovieArchetypeBarHospitality;
  const stand = at(-0.15, TOP, 0.5);
  const cup = fixture("cup", AutoMovieArchetypePourVessel.create({ location: LOCATION, id: "cup", kind: "cup" }, 1), at(0.12, TOP, 0.52));
  const pour = { mouth: siteOf("cup", "mouth"), gap: 0.05, tilt: 100, way: 0.6, tip: 0.6, flow: 1 } as const;
  const poured = (prop: string, site: string, name: string): readonly IMotionFeaturePromise[] => [
    { type: "past", point: siteAt(prop, site), of: siteAt("cup", "mouth"), along: UP, during: actingDuring(`${name}Over`, `${name}Righted`), minimum: 0.03, maximum: 0.08 },
    { type: "meet", on: "floor", a: siteAt(prop, site), b: siteAt("cup", "mouth"), during: actingAt(`${name}Poured`), within: 0.02 },
  ];
  /** The share of a shake at which its sine is at a crest. */
  const crest = (share: number): IMotionFeatureCase.IShare => ({ type: "share", from: actingEvent("shaking"), to: actingEvent("shakingLeft"), share });
  // Only the group and the tamper are worked, so the machine stands low enough for both.
  const machine = fixture("machine", create({ location: LOCATION, id: "machine", kind: "espressoMachine", ...REFERENCE.espressoMachine }), at(0, TOP, 0.62, 180));
  const grips = (side: AutoMovieHumanSide, prop: string, site: string, from: string, to: string): IMotionFeaturePromise => gripsOn(side, prop, site, from, to);
  return [
    workCase({
      name: "service-cocktail-shake",
      props: [
        BENCH, cup, loose("shaker", create({ location: LOCATION, id: "shaker", kind: "cocktailShaker", ...REFERENCE.cocktailShaker }), stand),
        {
          ...loose("cap", create({ location: LOCATION, id: "cap", kind: "shakerCap", ...REFERENCE.shakerCap }), at(0, 0, 0)),
          mounted: { prop: "shaker", point: "capSeat", offset: at(0, 0, 0) },
        },
      ],
      play: Service.baristaAndBartend({
        type: "cocktailShake", hand: "right", shaker: "shaker", cap: "cap",
        shake: {
          of: world(-0.12, 1.4, 0.3), forward: { x: 0, y: 0, z: 1 }, up: { x: 0.6, y: 0.8, z: 0 },
          stroke: { x: 0, y: 0.03, z: 0.09 }, cycles: 7, seconds: 2,
        },
        capRest: { type: "rest", on: world(0.3, TOP, 0.45) }, uncap: 0.3, pour, rest: { type: "rest", on: { type: "world", transform: stand } },
        reach: 0.7, way: 0.6, withdraw: 0.5,
      }),
      promises: [
        actingOrder("shakerTaken", "shaking", "steadied", "capOff", "capLaid", "drinkOver", "drinkPoured", "drinkRighted", "shakerPlaced"),
        grips("right", "shaker", "tinGrip", "shakerTaken", "shakerPlaced"),
        { type: "last", from: actingEvent("shaking"), to: actingEvent("shakingLeft"), minimum: 1.75, maximum: 2.34 },
        // Half a cycle apart, at the first two crests of the seven.
        { type: "travel", point: siteAt("shaker", "tinGrip"), from: crest(1 / 28), to: crest(3 / 28), along: { x: 0, y: 0, z: -1 }, minimum: 0.14 },
        touches("left", "cap", true, actingDuring("shakerTaken", "shakingLeft")), touches("left", "cap", false, actingAt("drinkPoured")),
        { type: "apart", a: siteAt("cap", "grip"), b: siteAt("shaker", "capSeat"), during: actingAt("drinkPoured"), minimum: 0.1 },
        ...poured("shaker", "pourMouth", "drink"),
      ],
    }),
    workCase({
      name: "service-tamp-and-lock",
      props: [BENCH, { ...machine, travels: { portafilter: 45 } }],
      play: Service.baristaAndBartend({
        type: "baristaTampLock", machine: "machine", tampHand: "right", lockHand: "right", lift: 0.05, stroke: 0.4, press: 0.6, turn: 0.5,
        // Stated as the parts of a machine with other names are.
        holder: { articulation: "portafilter", handle: "portafilterGrip" },
        reach: 0.7, withdraw: 0.4,
      }),
      promises: [
        actingOrder("tamperHeld", "tamperUp", "tamped", "tamperLeft", "lockHeld", "locked"),
        grips("right", "machine", "tamper", "tamperHeld", "tamperLeft"), grips("right", "machine", "portafilterGrip", "lockHeld", "lockLeft"),
        goesTo("machine", "tamper", "tamperHeld", "tamperUp", UP, 0.045), goesTo("machine", "tamper", "tamperUp", "tamped", { x: 0, y: -1, z: 0 }, 0.045),
        goesTo("machine", "portafilterGrip", "lockHeld", "locked", undefined, 0.05),
      ],
    }),
    workCase({
      name: "service-steam-and-pour",
      props: [
        BENCH, cup, loose("pitcher", AutoMovieArchetypePourVessel.create({ location: LOCATION, id: "pitcher", kind: "pitcher", height: 0.17, diameter: 0.11, mass: 0.68 }, 1), stand),
      ],
      play: Service.baristaAndBartend({
        type: "baristaSteamPour", hand: "right", pitcher: "pitcher", wand: world(-0.15, TOP + 0.3, 0.45), steam: 1.2,
        swirl: { about: world(-0.12, TOP + 0.25, 0.4), radius: 0.025, turns: 4, seconds: 1.2 }, pour,
        rest: { type: "rest", on: { type: "world", transform: stand } }, reach: 0.7, way: 0.5, withdraw: 0.5,
      }),
      promises: [
        actingOrder("pitcherTaken", "steaming", "swirling", "milkOver", "milkPoured", "milkRighted", "pitcherPlaced"),
        grips("right", "pitcher", "handle", "pitcherTaken", "pitcherPlaced"),
        // Half a turn is an eighth of the four.
        {
          type: "travel", point: siteAt("pitcher", "mouth"), minimum: 0.045, from: actingEvent("swirling"),
          to: { type: "share", from: actingEvent("swirling"), to: actingEvent("swirlingLeft"), share: 1 / 8 },
        },
        ...poured("pitcher", "lip", "milk"),
      ],
    }),
  ];
}

const LOCATION = here();
