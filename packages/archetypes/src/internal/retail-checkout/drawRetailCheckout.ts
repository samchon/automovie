import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeRetailCheckout } from "../../models/furniture/AutoMovieArchetypeRetailCheckout";
import { RETAIL_CHECKOUT_UNITS } from "./RETAIL_CHECKOUT_UNITS";

type Dimension = AutoMovieArchetypeRetailCheckout.Dimension;

function authored(
  unit: "m" | "kg",
  source: string,
  maximum: Dimension | null = null,
): {
  required: true;
  unit: "m" | "kg";
  minimum: number;
  maximum: Dimension | null;
  open: "minimum" | "both";
  source: string;
} {
  return {
    required: true,
    unit,
    minimum: 0,
    maximum,
    open: maximum === null ? "minimum" : "both",
    source,
  };
}

const SCANNER_LIMITS: IAutoMovieModelOption<Dimension>["limits"] = {
  headWidth: authored("m", "Authored: the scanner head width across X at the window."),
  headBackWidth: authored("m", "Authored: the scanner head width across X at the back.", "headWidth"),
  headHeight: authored("m", "Authored: the scanner head height along Y."),
  headDepth: authored("m", "Authored: the scanner head depth along Z."),
  headChamfer: authored("m", "Authored: the chamfer of the head's housing sections."),
  handleLength: authored("m", "Authored: the pistol grip length along its axis."),
  handleWidth: authored("m", "Authored: the grip width across X.", "headWidth"),
  handleDepth: authored("m", "Authored: the grip depth across Z.", "headDepth"),
  handleLean: authored("m", "Authored: the backward lean of the grip foot along Z.", "handleLength"),
  footHeight: authored("m", "Authored: the height of the handle's flat foot."),
  footDiameter: authored("m", "Authored: the diameter of the handle's flat foot.", "headWidth"),
  triggerWidth: authored("m", "Authored: the trigger lever width across X.", "handleWidth"),
  triggerHeight: authored("m", "Authored: the trigger lever drop below the head.", "handleLength"),
  triggerDepth: authored("m", "Authored: the trigger lever bulge in front of the grip."),
  triggerTravel: authored("m", "Authored: the trigger press travel into the handle.", "triggerDepth"),
  windowWidth: authored("m", "Authored: the scan window width across X.", "headWidth"),
  windowHeight: authored("m", "Authored: the scan window height along Y.", "headHeight"),
  windowThickness: authored("m", "Authored: the scan window plate thickness along Z."),
  mass: authored("kg", "Authored: the empty mass of the handheld scanner."),
};

const COUNTER_LIMITS: IAutoMovieModelOption<Dimension>["limits"] = {
  length: authored("m", "Authored: the overall checkout counter length along X."),
  depth: authored("m", "Authored: the checkout counter body depth along Z."),
  height: authored("m", "Authored: the checkout counter overall height to the belt top."),
  topThickness: authored("m", "Authored: the thickness of the counter top plate.", "height"),
  inlayProud: authored("m", "Authored: how far the belt and scanner glass stand proud of the top."),
  toeKick: authored("m", "Authored: the height of the recessed toe kick."),
  toeRecess: authored("m", "Authored: the inset of the recessed toe kick."),
  beltLength: authored("m", "Authored: the conveyor belt run along X.", "length"),
  beltWidth: authored("m", "Authored: the conveyor belt width along Z.", "depth"),
  beltThickness: authored("m", "Authored: the conveyor belt band thickness."),
  scannerLength: authored("m", "Authored: the scanner glass length along X.", "length"),
  scannerWidth: authored("m", "Authored: the scanner glass width along Z.", "depth"),
  packingLength: authored("m", "Authored: the packing area length along X at the bagging end.", "length"),
  ledgeDepth: authored("m", "Authored: the customer ledge projection along +Z."),
  ledgeThickness: authored("m", "Authored: the customer ledge plate thickness.", "height"),
  baggingReach: authored("m", "Authored: how far the bagging wire hook stands beyond the +X end."),
  baggingRadius: authored("m", "Authored: the curl radius of the bagging wire hook.", "baggingReach"),
  wireDiameter: authored("m", "Authored: the diameter of the bagging hook wire.", "baggingRadius"),
  mass: authored("kg", "Authored: the empty mass of the checkout counter."),
};

/** The dimensions of the retail checkout family. */
export function drawRetailCheckout(
  params: AutoMovieArchetypeRetailCheckout.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  // Every dimension the author states is fixed, so a dimension of the other
  // kind reaches the chosen kind's limits and is refused.
  const { location: _location, id: _id, kind, ...fixed } = params;
  return {
    family: "retailCheckout",
    units: RETAIL_CHECKOUT_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed,
    constraints: kind === "barcodeScanner"
      ? [
          {
            terms: { headWidth: 1, headChamfer: -2 },
            minimum: 0,
            reason: "Both chamfers fit across the head width.",
          },
          {
            terms: { headHeight: 1, headChamfer: -2 },
            minimum: 0,
            reason: "Both chamfers fit across the head height.",
          },
          {
            terms: { headBackWidth: 1, headChamfer: -2 },
            minimum: 0,
            reason: "Both chamfers fit across the back of the head.",
          },
          {
            terms: { handleLength: 1, handleLean: -1 },
            minimum: 0,
            reason: "The grip keeps its length over its lean.",
          },
          {
            terms: { headWidth: 1, windowWidth: -1 },
            minimum: 0,
            reason: "The scan window fits inside the head width.",
          },
          {
            terms: { headHeight: 1, windowHeight: -1 },
            minimum: 0,
            reason: "The scan window fits inside the head height.",
          },
          {
            terms: { handleWidth: 1, triggerWidth: -1 },
            minimum: 0,
            reason: "The trigger lever fits across the grip width.",
          },
          {
            terms: { triggerDepth: 1, triggerTravel: -1 },
            minimum: 0,
            reason: "A full trigger press stays inside the lever bulge.",
          },
        ]
      : [
          {
            terms: {
              length: 1,
              beltLength: -1,
              scannerLength: -1,
              packingLength: -1,
            },
            minimum: 0,
            reason: "The belt, scanner glass and packing area fit along the counter.",
          },
          {
            terms: { depth: 1, beltWidth: -1 },
            minimum: 0,
            reason: "The belt fits inside the counter depth.",
          },
          {
            terms: { depth: 1, scannerWidth: -1 },
            minimum: 0,
            reason: "The scanner glass fits inside the counter depth.",
          },
          {
            terms: { height: 1, topThickness: -1, inlayProud: -1, toeKick: -1 },
            minimum: 0,
            reason: "The body stands between the toe kick and the top plate.",
          },
          {
            terms: { length: 1, toeRecess: -2 },
            minimum: 0,
            reason: "The toe kick leaves a recess on both sides of the length.",
          },
          {
            terms: { depth: 1, toeRecess: -2 },
            minimum: 0,
            reason: "The toe kick leaves a recess on both sides of the depth.",
          },
          {
            terms: { baggingReach: 1, baggingRadius: -1 },
            minimum: 0,
            reason: "The bagging hook reaches beyond its curl radius.",
          },
        ],
    choices: {
      kind: {
        value: kind,
        options: {
          barcodeScanner: { limits: SCANNER_LIMITS },
          checkoutCounter: { limits: COUNTER_LIMITS },
        },
      },
    },
  };
}
