import { AutoMovieArchetypeRetailCheckout } from "../../models/furniture/AutoMovieArchetypeRetailCheckout";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const SCANNER = AutoMovieArchetypeRetailCheckout.REFERENCE.barcodeScanner;
const COUNTER = AutoMovieArchetypeRetailCheckout.REFERENCE.checkoutCounter;
const FILE = "src/executable/cases/retailCheckoutCases.ts";

const scanner = (
  changes: Partial<Record<AutoMovieArchetypeRetailCheckout.Dimension, number>> = {},
) =>
  AutoMovieArchetypeRetailCheckout.create({ location: { file: FILE, line: 13, column: 3 }, kind: "barcodeScanner", ...SCANNER, ...changes }, 1);

const counter = (
  changes: Partial<Record<AutoMovieArchetypeRetailCheckout.Dimension, number>> = {},
) =>
  AutoMovieArchetypeRetailCheckout.create({ location: { file: FILE, line: 18, column: 3 }, kind: "checkoutCounter", ...COUNTER, ...changes }, 1);

const refused = (create: IArchetypeCase["create"]): IArchetypeCase => ({
  create,
  refused: true,
});

/** What a cashier and a customer need of checkout equipment. */
export const retailCheckoutCases: Readonly<Record<string, IArchetypeCase>> = {
  "retail-checkout-barcode-scanner-rest": {
    create: () => scanner(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "headWidth"),
      {
        name: "the scanner weighs its declared mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      {
        name: "the scan window lies on the head's front face",
        read: { type: "distance", from: { at: {} }, to: { site: "scanWindow" }, along: "z" },
        equals: {
          read: { type: "dimension", id: "headDepth" },
          times: 0.5,
          plus: { read: { type: "dimension", id: "windowThickness" } },
        },
        within: 1e-9,
      },
      {
        name: "the grip's back faces where the palm lies",
        read: { type: "angle", from: { site: "grip", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the head is level and the scan window faces forward",
        read: { type: "angle", from: { site: "scanWindow", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the dock face looks down",
        read: { type: "angle", from: { site: "dock", axis: "y" }, to: "y" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the scan window sits above the grip",
        read: { type: "distance", from: { site: "grip" }, to: { site: "scanWindow" }, along: "y" },
        least: 0,
      },
    ],
  },
  "retail-checkout-barcode-scanner-trigger-pulled": {
    create: () => scanner(),
    state: { trigger: SCANNER.triggerTravel },
    promises: [
      {
        name: "the trigger reaches its full authored travel",
        read: { type: "travel", joint: "trigger" },
        equals: { read: { type: "dimension", id: "triggerTravel" } },
        within: 1e-9,
      },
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
  "retail-checkout-barcode-scanner-chamfers-across-width": refused(() =>
    scanner({ headWidth: 0.015, headBackWidth: 0.015, windowWidth: 0.01, handleWidth: 0.012, triggerWidth: 0.01, footDiameter: 0.012 }),
  ),
  "retail-checkout-barcode-scanner-chamfers-across-height": refused(() =>
    scanner({ headHeight: 0.015, windowHeight: 0.01 }),
  ),
  "retail-checkout-barcode-scanner-chamfers-across-back": refused(() =>
    scanner({ headBackWidth: 0.015 }),
  ),
  "retail-checkout-barcode-scanner-lean-past-length": refused(() =>
    scanner({ handleLean: 0.12 }),
  ),
  "retail-checkout-barcode-scanner-wide-window": refused(() =>
    scanner({ windowWidth: 0.08 }),
  ),
  "retail-checkout-barcode-scanner-tall-window": refused(() =>
    scanner({ windowHeight: 0.06 }),
  ),
  "retail-checkout-barcode-scanner-wide-trigger": refused(() =>
    scanner({ triggerWidth: 0.04 }),
  ),
  "retail-checkout-barcode-scanner-long-travel": refused(() =>
    scanner({ triggerTravel: 0.02 }),
  ),
  "retail-checkout-barcode-scanner-counter-dimension": refused(() =>
    scanner({ beltLength: 1 }),
  ),
  "retail-checkout-checkout-counter-rest": {
    create: () => counter(),
    promises: [
      RESTING_PROMISE,
      spanPromise("y", "height"),
      {
        name: "the counter weighs its declared mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      {
        name: "the belt top stands at the counter height",
        read: { type: "distance", from: { at: {} }, to: { site: "belt" }, along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the scanner glass stands at the counter height",
        read: { type: "distance", from: { at: {} }, to: { site: "scannerBed" }, along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the customer ledge lies just below the top plate",
        read: { type: "distance", from: { at: {} }, to: { site: "customerLedge" }, along: "y" },
        equals: COUNTER.height - COUNTER.inlayProud - COUNTER.topThickness,
        within: 1e-9,
      },
      {
        name: "the hook's tip reaches the underside of the top plate",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["bagging-hook"], align: { y: "max" } },
          along: "y",
        },
        equals: COUNTER.height - COUNTER.inlayProud - COUNTER.topThickness,
        within: 1e-9,
      },
      {
        name: "the customer ledge projects its depth beyond the counter top",
        read: {
          type: "distance",
          from: { parts: ["top"], align: { z: "max" } },
          to: { parts: ["ledge"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "ledgeDepth" } },
        within: 1e-9,
      },
      {
        name: "the belt faces up",
        read: { type: "angle", from: { site: "belt", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the scanner bed faces up",
        read: { type: "angle", from: { site: "scannerBed", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the customer ledge faces up",
        read: { type: "angle", from: { site: "customerLedge", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the bagging hook faces up where the handles hang",
        read: { type: "angle", from: { site: "baggingHook", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the bagging hook has free room below",
        read: { type: "distance", from: { at: {} }, to: { site: "baggingHook" }, along: "y" },
        least: 0.1,
      },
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
  "retail-checkout-checkout-counter-tall-toe-kick": refused(() =>
    counter({ toeKick: 0.95 }),
  ),
  "retail-checkout-checkout-counter-recess-past-length": refused(() =>
    counter({ toeRecess: 1.3 }),
  ),
  "retail-checkout-checkout-counter-recess-past-depth": refused(() =>
    counter({ toeRecess: 0.5 }),
  ),
  "retail-checkout-checkout-counter-curl-past-reach": refused(() =>
    counter({ baggingRadius: 0.3 }),
  ),
  "retail-checkout-checkout-counter-scanner-dimension": refused(() =>
    counter({ triggerTravel: 0.004 }),
  ),
};
