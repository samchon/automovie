import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeRetailCheckout } from "../../models/furniture/AutoMovieArchetypeRetailCheckout";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { RETAIL_CHECKOUT_UNITS } from "./RETAIL_CHECKOUT_UNITS";

type Dimension = AutoMovieArchetypeRetailCheckout.Dimension;

const SCANNER_LIMITS = authoredLimits<Dimension>(RETAIL_CHECKOUT_UNITS, {
  headWidth: "The width of the head across X at the window.",
  headBackWidth: "The width of the head across X at the back.",
  headHeight: "The height of the head.",
  headDepth: "The depth of the head along Z.",
  headChamfer: "The chamfer of the head's housing.",
  handleLength: "The rise of the pistol grip from its foot to the head.",
  handleWidth: "The width of the grip across X.",
  handleDepth: "The depth of the grip from front to back.",
  handleLean: "How far the grip's foot lies behind its top along Z.",
  footHeight: "The height of the grip's flat foot.",
  footDiameter: "The diameter of the grip's flat foot.",
  triggerWidth: "The width of the trigger across X.",
  triggerHeight: "The drop of the trigger below the head.",
  triggerDepth: "How far the trigger stands before the grip.",
  triggerTravel: "The way the trigger is pressed toward the grip.",
  windowWidth: "The width of the scan window across X.",
  windowHeight: "The height of the scan window.",
  windowThickness: "The thickness of the scan window along Z.",
  mass: "The mass of the scanner.",
});

const COUNTER_LIMITS = authoredLimits<Dimension>(RETAIL_CHECKOUT_UNITS, {
  length: "The length of the counter along X without its hook.",
  depth: "The depth of the counter's body along Z.",
  height: "The height of the belt's top above the floor.",
  topThickness: "The thickness of the top plate.",
  inlayProud: "How far the belt and the scanner glass stand above the top.",
  toeKick: "The height of the recessed toe kick.",
  toeRecess: "The inset of the recessed toe kick.",
  beltLength: "The length of the belt along X.",
  beltWidth: "The width of the belt along Z.",
  beltThickness: "The thickness of the belt round its rollers.",
  scannerLength: "The length of the scanner glass along X.",
  scannerWidth: "The width of the scanner glass along Z.",
  packingLength: "The length of the packing area at the bagging end.",
  ledgeDepth: "How far the customer ledge stands out along Z.",
  ledgeThickness: "The thickness of the customer ledge.",
  baggingReach: "How far the bagging hook reaches beyond the end at +X.",
  baggingRadius: "The radius of the bagging hook's curl.",
  wireDiameter: "The diameter of the bagging hook's wire.",
  mass: "The mass of the empty counter.",
});

const SCANNER_CONSTRAINTS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { headWidth: 1, headBackWidth: -1 },
    minimum: 0,
    reason: "The head tapers from its window to its back.",
  },
  {
    terms: { headBackWidth: 1, headChamfer: -2 },
    minimum: 0,
    reason: "Both chamfers fit across the back of the head.",
  },
  {
    terms: { headHeight: 1, headChamfer: -2 },
    minimum: 0,
    reason: "Both chamfers fit in the head's height.",
  },
  {
    terms: { headBackWidth: 1, handleWidth: -1 },
    minimum: 0,
    reason: "The grip's top lies under the head.",
  },
  {
    terms: { headDepth: 1, handleDepth: -1, triggerDepth: -2 },
    minimum: 0,
    reason: "The grip and the trigger lie under the head.",
  },
  {
    terms: { handleLength: 1, handleLean: -1 },
    minimum: 0,
    reason: "The grip rises more steeply than it leans.",
  },
  {
    terms: { handleLength: 1, triggerHeight: -1 },
    minimum: 0,
    reason: "The trigger ends above the foot.",
  },
  {
    terms: { handleWidth: 1, triggerWidth: -1 },
    minimum: 0,
    reason: "The trigger is no wider than the grip.",
  },
  {
    terms: { triggerDepth: 1, triggerTravel: -1 },
    minimum: 0,
    reason: "A full press ends at the grip.",
  },
  {
    terms: { headWidth: 1, headChamfer: -2, windowWidth: -1 },
    minimum: 0,
    reason: "The scan window lies on the flat of the head's front.",
  },
  {
    terms: { headHeight: 1, headChamfer: -2, windowHeight: -1 },
    minimum: 0,
    reason: "The scan window lies between the head's chamfers.",
  },
];

const COUNTER_CONSTRAINTS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { length: 1, beltLength: -1, scannerLength: -1, packingLength: -1 },
    minimum: 0,
    reason: "The belt, scanner glass and packing area fit along the counter.",
  },
  {
    terms: { depth: 1, beltWidth: -1 },
    minimum: 0,
    reason: "The belt fits in the counter's depth.",
  },
  {
    terms: { depth: 1, scannerWidth: -1 },
    minimum: 0,
    reason: "The scanner glass fits in the counter's depth.",
  },
  {
    terms: { beltLength: 1, beltThickness: -1 },
    minimum: 0,
    reason: "The belt runs between two rollers of its thickness.",
  },
  {
    terms: { inlayProud: 1, topThickness: 1, beltThickness: -1 },
    minimum: 0,
    reason: "The belt is let into the top plate.",
  },
  {
    terms: { height: 1, topThickness: -1, inlayProud: -1, toeKick: -1 },
    minimum: 0,
    reason: "The body stands between the toe kick and the top plate.",
  },
  {
    terms: {
      height: 1,
      topThickness: -1,
      inlayProud: -1,
      toeKick: -1,
      ledgeThickness: -1,
    },
    minimum: 0,
    reason: "The customer ledge is fixed to the body.",
  },
  {
    terms: { length: 1, toeRecess: -2 },
    minimum: 0,
    reason: "The toe kick keeps a length between its recesses.",
  },
  {
    terms: { depth: 1, toeRecess: -2 },
    minimum: 0,
    reason: "The toe kick keeps a depth between its recesses.",
  },
  {
    terms: { baggingReach: 1, baggingRadius: -1 },
    minimum: 0,
    reason: "The bagging hook runs straight before its curl.",
  },
  {
    terms: { baggingRadius: 1, wireDiameter: -1 },
    minimum: 0,
    reason: "The bagging hook's curl leaves room for the bag's handles.",
  },
];

/** What ties the sizes of each kind. */
const CONSTRAINTS: Readonly<
  Record<
    AutoMovieArchetypeRetailCheckout.IParams["kind"],
    readonly IAutoMovieModelConstraint<Dimension>[]
  >
> = {
  barcodeScanner: SCANNER_CONSTRAINTS,
  checkoutCounter: COUNTER_CONSTRAINTS,
};

/** The dimensions of the retail checkout family. */
export function drawRetailCheckout(
  params: AutoMovieArchetypeRetailCheckout.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  // Every dimension the author states is fixed, so a dimension of the other
  // kind reaches the chosen kind's limits and is reported.
  const { location: _location, id: _id, kind, ...fixed } = params;
  return {
    family: "retailCheckout",
    units: RETAIL_CHECKOUT_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed,
    constraints: CONSTRAINTS[kind],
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
