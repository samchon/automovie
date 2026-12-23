import { AutoMovieArchetypeRetailCheckout } from "../../models/furniture/AutoMovieArchetypeRetailCheckout";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { padPromises } from "./internal/padPromises";
import { spanPromise } from "./internal/spanPromise";

type Changes = Partial<
  Record<AutoMovieArchetypeRetailCheckout.Dimension, number>
>;

const FILE = "src/executable/cases/retailCheckoutCases.ts";
const SCANNER = AutoMovieArchetypeRetailCheckout.REFERENCE.barcodeScanner;
const COUNTER = AutoMovieArchetypeRetailCheckout.REFERENCE.checkoutCounter;

const scanner = (changes: Changes = {}) =>
  AutoMovieArchetypeRetailCheckout.create({
    location: { file: FILE, line: 19, column: 3 },
    kind: "barcodeScanner",
    ...SCANNER,
    ...changes,
  });

const counter = (changes: Changes = {}) =>
  AutoMovieArchetypeRetailCheckout.create({
    location: { file: FILE, line: 27, column: 3 },
    kind: "checkoutCounter",
    ...COUNTER,
    ...changes,
  });

const refused = (create: IArchetypeCase["create"]): IArchetypeCase => ({
  create,
  refused: true,
});

/** Turn of the leaning grip from upright, degrees. */
const LEAN =
  (Math.atan2(SCANNER.handleLean, SCANNER.handleLength) * 180) / Math.PI;

/** The front of the trigger before the middle of the grip's top. */
const TRIGGER_FRONT =
  (SCANNER.handleDepth / 2) * Math.cos((LEAN * Math.PI) / 180) +
  SCANNER.triggerDepth;

/** Where the front of the trigger stands. */
const triggerFront = (name: string, front: number): IArchetypePromise => ({
  name,
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: ["trigger"], align: { z: "max" } },
    along: "z",
  },
  equals: front,
  within: 1e-9,
});

/** A contact place stands at a stated height. */
const heightOf = (site: string, height: number): IArchetypePromise => ({
  name: `${site} stands at its height`,
  read: { type: "distance", from: { at: {} }, to: { site }, along: "y" },
  equals: height,
  within: 1e-9,
});

/** Height of the top plate's underside. */
const UNDER_TOP = COUNTER.height - COUNTER.inlayProud - COUNTER.topThickness;

/** What a cashier and a customer need of checkout equipment. */
export const retailCheckoutCases: Readonly<Record<string, IArchetypeCase>> = {
  "retail-checkout-barcode-scanner-rest": {
    create: () => scanner(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "headWidth"),
      {
        name: "the head stands on the grip and its foot",
        read: { type: "extent", along: "y" },
        equals: SCANNER.footHeight + SCANNER.handleLength + SCANNER.headHeight,
        within: 1e-9,
      },
      {
        name: "the scan window lies on the head's front",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "scanWindow" },
          along: "z",
        },
        equals: SCANNER.headDepth / 2 + SCANNER.windowThickness,
        within: 1e-9,
      },
      {
        name: "the palm lies square on the back of the leaning grip",
        read: { type: "angle", from: { site: "grip", axis: "y" }, to: "z" },
        equals: 180 - LEAN,
        within: 1e-6,
      },
      facingPromise("scanWindow", "z", 0),
      facingPromise("dock", "y", 180),
      {
        name: "the scan window sits above the grip",
        read: {
          type: "distance",
          from: { site: "grip" },
          to: { site: "scanWindow" },
          along: "y",
        },
        least: SCANNER.handleLength / 2,
      },
      triggerFront("the trigger stands before the grip", TRIGGER_FRONT),
    ],
  },
  "retail-checkout-barcode-scanner-trigger-pulled": {
    create: () => scanner(),
    state: { trigger: SCANNER.triggerTravel },
    promises: [
      triggerFront(
        "the pulled trigger moves its travel toward the grip",
        TRIGGER_FRONT - SCANNER.triggerTravel,
      ),
      ...padPromises("triggerPad", "trigger", "z", "max", SCANNER.triggerDepth / 2),
    ],
  },
  "retail-checkout-barcode-scanner-trigger-past-stop": {
    create: () => scanner(),
    state: { trigger: SCANNER.triggerTravel * 2 },
    refused: true,
  },
  "retail-checkout-barcode-scanner-negative-head-width": refused(() =>
    scanner({ headWidth: -0.1 }),
  ),
  "retail-checkout-barcode-scanner-wide-back": refused(() =>
    scanner({ headBackWidth: 0.07 }),
  ),
  "retail-checkout-barcode-scanner-chamfers-across-height": refused(() =>
    scanner({ headHeight: 0.015, windowHeight: 0.005 }),
  ),
  "retail-checkout-barcode-scanner-chamfers-across-back": refused(() =>
    scanner({ headBackWidth: 0.015, handleWidth: 0.014, triggerWidth: 0.01 }),
  ),
  "retail-checkout-barcode-scanner-wide-grip": refused(() =>
    scanner({ handleWidth: 0.055 }),
  ),
  "retail-checkout-barcode-scanner-deep-grip": refused(() =>
    scanner({ handleDepth: 0.08 }),
  ),
  "retail-checkout-barcode-scanner-lean-past-length": refused(() =>
    scanner({ handleLean: 0.12 }),
  ),
  "retail-checkout-barcode-scanner-long-trigger": refused(() =>
    scanner({ triggerHeight: 0.12 }),
  ),
  "retail-checkout-barcode-scanner-wide-trigger": refused(() =>
    scanner({ triggerWidth: 0.04 }),
  ),
  "retail-checkout-barcode-scanner-long-travel": refused(() =>
    scanner({ triggerTravel: 0.02 }),
  ),
  "retail-checkout-barcode-scanner-wide-window": refused(() =>
    scanner({ windowWidth: 0.06 }),
  ),
  "retail-checkout-barcode-scanner-tall-window": refused(() =>
    scanner({
      windowHeight: SCANNER.headHeight - 2 * SCANNER.headChamfer + 0.001,
    }),
  ),
  "retail-checkout-barcode-scanner-counter-dimension": refused(() =>
    scanner({ beltLength: 1 }),
  ),
  "retail-checkout-checkout-counter-rest": {
    create: () => counter(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "height"),
      heightOf("belt", COUNTER.height),
      heightOf("scannerBed", COUNTER.height),
      heightOf("customerLedge", UNDER_TOP),
      {
        name: "the hook's tip rises to the underside of the top plate",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["bagging-hook"], align: { y: "max" } },
          along: "y",
        },
        equals: UNDER_TOP,
        within: 1e-9,
      },
      {
        name: "a bag's handles lie below the hook's tip",
        read: {
          type: "distance",
          from: { site: "baggingHook" },
          to: { parts: ["bagging-hook"], align: { y: "max" } },
          along: "y",
        },
        least: 0.03,
      },
      {
        name: "the bag hangs beyond the end of the counter",
        read: {
          type: "distance",
          from: { parts: ["top"], align: { x: "max" } },
          to: { site: "baggingHook" },
          along: "x",
        },
        least: 0.05,
      },
      {
        name: "a full bag hangs clear of the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "baggingHook" },
          along: "y",
        },
        least: 0.6,
      },
      {
        name: "the customer ledge stands out by its depth",
        read: {
          type: "distance",
          from: { parts: ["top"], align: { z: "max" } },
          to: { parts: ["ledge"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "ledgeDepth" } },
      },
      {
        name: "goods pass from the belt straight onto the scanner glass",
        read: {
          type: "distance",
          from: { parts: ["belt"], align: { x: "max" } },
          to: { parts: ["scanner-bed"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
      },
      facingPromise("belt", "y", 0),
      facingPromise("scannerBed", "y", 0),
      facingPromise("customerLedge", "y", 0),
      facingPromise("baggingHook", "y", 0),
    ],
  },
  "retail-checkout-checkout-counter-short-length": refused(() =>
    counter({ packingLength: 1.2 }),
  ),
  "retail-checkout-checkout-counter-deep-belt": refused(() =>
    counter({ beltWidth: 1 }),
  ),
  "retail-checkout-checkout-counter-deep-scanner-glass": refused(() =>
    counter({ scannerWidth: 1 }),
  ),
  "retail-checkout-checkout-counter-short-belt": refused(() =>
    counter({ beltLength: 0.005 }),
  ),
  "retail-checkout-checkout-counter-thick-belt": refused(() =>
    counter({ beltThickness: 0.05 }),
  ),
  "retail-checkout-checkout-counter-tall-toe-kick": refused(() =>
    counter({ toeKick: 0.95 }),
  ),
  "retail-checkout-checkout-counter-thick-ledge": refused(() =>
    counter({ ledgeThickness: 0.9 }),
  ),
  "retail-checkout-checkout-counter-recess-past-length": refused(() =>
    counter({ length: 2.2, toeRecess: 1.11 }),
  ),
  "retail-checkout-checkout-counter-recess-past-depth": refused(() =>
    counter({ toeRecess: 0.5 }),
  ),
  "retail-checkout-checkout-counter-curl-past-reach": refused(() =>
    counter({ baggingRadius: 0.3 }),
  ),
  "retail-checkout-checkout-counter-tight-curl": refused(() =>
    counter({ wireDiameter: 0.07 }),
  ),
  "retail-checkout-checkout-counter-scanner-dimension": refused(() =>
    counter({ triggerTravel: 0.004 }),
  ),
};
