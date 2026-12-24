import {
  AutoMovieArchetypeBag, AutoMovieArchetypeBarHospitality, AutoMovieArchetypeDrinkware, AutoMovieArchetypePaper,
  AutoMovieArchetypePaymentHardware, AutoMovieArchetypePourVessel, AutoMovieArchetypeRetailCheckout, AutoMovieArchetypeServingTray,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { AutoMovieMotionHumanService as Service } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { AHEAD, TOP, X, at, bench, fixture, inHand, loose, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/serviceFixtures.ts", line: 1, column: 1,
};

/** Scan and bag, pay with a card and a code, tear a receipt, serve from a tray, shake, tamp and pour. */
export function serviceFixtures(): readonly MotionFixture[] {
  return [...checkout(), ...payment(), ...table(), ...bar()];
}

/** A plastic bottle of half a litre, held round its body and by its neck. */
function bottle(id: string, frame: IAutoMovieRigidTransform): IAutoMovieMotionPerformance.IProp {
  return loose(id, AutoMovieArchetypeDrinkware.create({ location: LOCATION, id, kind: "waterBottle", wall: 0.001, height: 0.22, diameter: 0.065, neckDiameter: 0.028, neckHeight: 0.03, mass: 0.023 }, 1), frame);
}

function checkout(): readonly MotionFixture[] {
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
  return [
    work({
      props: [counter, tote, bottle("water", at(-0.3, height, 0.42)), bottle("juice", at(-0.42, height, 0.42))],
      play: act("scanAndBagCheckout", { type: "flatbed", hand: "right", items: [item("water", 0.09), item("juice", -0.09)] }),
    }),
    work({
      props: [
        bench(), bottle("water", at(0.1, TOP, 0.6)),
        loose("scanner", create({ location: LOCATION, id: "scanner", kind: "barcodeScanner", ...REFERENCE.barcodeScanner }), gun),
      ],
      play: act("scanAndBagCheckout", {
        type: "handheld", hand: "right", scanner: "scanner", dock: { type: "rest", on: { type: "world", transform: gun } },
        // The window looks at the bottle from its right.
        aims: [{ name: "water", window: world(-0.08, TOP + 0.12, 0.55, -90, AHEAD) }],
        reach: 0.6, way: 0.5, squeeze: 0.1, dwell: 0.2, withdraw: 0.4,
      }),
    }),
  ];
}

/** A card terminal on a bench, its keys toward the payer, or its printer toward the cashier. */
function payment(): readonly MotionFixture[] {
  const { REFERENCE, create } = AutoMovieArchetypePaymentHardware;
  const terminal = fixture("terminal", create({ location: LOCATION, id: "terminal", kind: "cardTerminal", ...REFERENCE.cardTerminal }), at(-0.12, TOP, 0.5, 180));
  const card = inHand("card", create({ location: LOCATION, id: "card", kind: "paymentCard", ...REFERENCE.paymentCard }), "right", "grip");
  const shared = { hand: "right", card: "card", terminal: "terminal", extend: 0.7, withdraw: 0.6 } as const;
  const chip = { type: "chipInsert", ...shared, ahead: 0.02, depth: 0.012, slide: 0.35, dwell: 0.8 } as const;
  return [
    work({
      props: [bench(), terminal, card],
      play: act("paymentAndReceiptExchange", { type: "tap", ...shared, gap: 0.015, dwell: 0.6 }),
    }),
    work({
      props: [bench(), terminal, card],
      play: act("paymentAndReceiptExchange", chip),
    }),
    work({
      props: [bench(), terminal, card],
      play: act("paymentAndReceiptExchange", { type: "swipe", ...shared, along: { from: -0.08, to: 0.08 }, stroke: 0.4 }),
    }),
    work({
      props: [bench(), terminal],
      play: act("paymentAndReceiptExchange", {
        type: "pinEntry", terminal: "terminal", hand: "right", digit: "indexTip", code: "2580", shield: world(-0.08, TOP + 0.16, 0.46, 180, AHEAD),
        travel: 0.001, reach: 0.7, dwell: 0.08, gap: 0.22, withdraw: 0.5,
      }),
    }),
    work({
      props: [
        bench(), terminal,
        {
          // The strip stands in the slot, its grip at the top.
          ...loose("receipt", AutoMovieArchetypePaper.create({
            location: LOCATION, id: "receipt", format: "sheet", width: 0.057, length: 0.12, thickness: 0.0001, mass: 0.0005,
          }), at(0, 0, 0)),
          mounted: { prop: "terminal", point: "receiptSlot", offset: at(0, 0.06, 0, 90, X) },
        },
      ],
      play: act("paymentAndReceiptExchange", {
        type: "tearReceipt", hand: "right", receipt: "receipt",
        torn: world(-0.12, TOP + 0.22, 0.5, 90, X), offer: world(-0.05, 1.15, 0.5, 45, X), reach: 0.7, tear: 0.15, extend: 0.6, hold: 0.6,
      }),
    }),
  ];
}

/** A tray on the palm, brought to a table where a glass is served or cleared. */
function table(): readonly MotionFixture[] {
  const height: number = 0.74;
  const board = fixture("table", AutoMovieArchetypeTable.create({ kind: "desk", id: "table", location: LOCATION, height, length: 1.2, depth: 0.635, mass: 40 }, 1), at(0, 0, 2.75));
  const tray = inHand("tray", AutoMovieArchetypeServingTray.create({ location: LOCATION, id: "tray", model: "grilltider", mass: 0.6, wall: 0.004 }), "left", "palm");
  const glass = AutoMovieArchetypeDrinkware.create({ location: LOCATION, id: "glass", kind: "glass", wall: 0.003, height: 0.12, diameter: 0.075, mass: 0.23 }, 1);
  const spot = at(-0.2, height, 2.55);
  const shared = { tray: "tray", hand: "left", raise: 0.8, route: { target: world(0, 0, 2) } } as const;
  const paces = { reach: 0.7, carry: 0.8, withdraw: 0.5 } as const;
  return [
    work({
      props: [board, tray, { ...loose("glass", glass, at(0, 0, 0)), mounted: { prop: "tray", point: "rest", offset: at(0, 0, 0) } }],
      play: act("trayHigh", {
        ...shared,
        moves: [{ name: "glass", prop: "glass", grip: "body", to: { type: "rest", on: { type: "world", transform: spot } }, ...paces }],
      }),
    }),
    work({
      props: [board, tray, loose("glass", glass, spot)],
      play: act("trayLow", {
        ...shared,
        moves: [{ name: "glass", prop: "glass", grip: "body", to: { type: "mount", entity: "tray", site: "rest" }, ...paces }],
      }),
    }),
  ];
}

/** A shaken drink, a tamped and locked filter holder and steamed milk poured into a cup. */
function bar(): readonly MotionFixture[] {
  const { REFERENCE, create } = AutoMovieArchetypeBarHospitality;
  const stand = at(-0.15, TOP, 0.5);
  const cup = fixture("cup", AutoMovieArchetypePourVessel.create({ location: LOCATION, id: "cup", kind: "cup" }, 1), at(0.12, TOP, 0.52));
  const pour = { mouth: siteOf("cup", "mouth"), gap: 0.05, tilt: 100, way: 0.6, tip: 0.6, flow: 1 } as const;
  // Only the group and the tamper are worked, so the machine stands low enough for both.
  // @todo Waits for a reach of the engine that steps closer or leans when the arm is too
  //   short. Then the machine stands on a counter of its usual height.
  const machine = fixture("machine", create({ location: LOCATION, id: "machine", kind: "espressoMachine", ...REFERENCE.espressoMachine }), at(0, TOP, 0.62, 180));
  return [
    work({
      props: [
        bench(), cup, loose("shaker", create({ location: LOCATION, id: "shaker", kind: "cocktailShaker", ...REFERENCE.cocktailShaker }), stand),
        {
          ...loose("cap", create({ location: LOCATION, id: "cap", kind: "shakerCap", ...REFERENCE.shakerCap }), at(0, 0, 0)),
          mounted: { prop: "shaker", point: "capSeat", offset: at(0, 0, 0) },
        },
      ],
      play: act("baristaAndBartend", {
        type: "cocktailShake", hand: "right", shaker: "shaker", cap: "cap",
        shake: {
          of: world(-0.12, 1.4, 0.3), forward: { x: 0, y: 0, z: 1 }, up: { x: 0.6, y: 0.8, z: 0 },
          stroke: { x: 0, y: 0.03, z: 0.09 }, cycles: 7, seconds: 2,
        },
        capRest: { type: "rest", on: world(0.3, TOP, 0.45) }, uncap: 0.3, pour, rest: { type: "rest", on: { type: "world", transform: stand } },
        reach: 0.7, way: 0.6, withdraw: 0.5,
      }),
    }),
    work({
      props: [bench(), { ...machine, travels: { portafilter: 45 } }],
      play: act("baristaAndBartend", {
        type: "baristaTampLock", machine: "machine", tampHand: "right", lockHand: "right", lift: 0.05, stroke: 0.4, press: 0.6, turn: 0.5,
        reach: 0.7, withdraw: 0.4,
      }),
    }),
    work({
      props: [
        bench(), cup, loose("pitcher", AutoMovieArchetypePourVessel.create({ location: LOCATION, id: "pitcher", kind: "pitcher", height: 0.17, diameter: 0.11, mass: 0.68 }, 1), stand),
      ],
      play: act("baristaAndBartend", {
        type: "baristaSteamPour", hand: "right", pitcher: "pitcher", wand: world(-0.15, TOP + 0.3, 0.45), steam: 1.2,
        swirl: { about: world(-0.12, TOP + 0.25, 0.4), radius: 0.025, turns: 4, seconds: 1.2 }, pour,
        rest: { type: "rest", on: { type: "world", transform: stand } }, reach: 0.7, way: 0.5, withdraw: 0.5,
      }),
    }),
  ];
}
