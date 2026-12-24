import { AutoMovieArchetypeTissueBox } from "../../models/props/household/AutoMovieArchetypeTissueBox";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const R = AutoMovieArchetypeTissueBox.REFERENCE;

/** The tissue keeps clear of the slot's edges. */
const CLEAR: IArchetypePromise = {
  name: "the tissue does not touch the slot's edges",
  read: { type: "gap", from: ["tissueTip"], to: ["top"] },
  least: 0.001,
};

/** What a hand finds on either carton at rest. */
const RESTING: readonly IArchetypePromise[] = [
  RESTING_PROMISE, MASS_PROMISE, CLEAR,
  facingPromise("base", "y", 180), facingPromise("gripLeft", "x", 0), facingPromise("gripRight", "x", 180), facingPromise("pullTip", "y", 0),
  { name: "the slot leads down", read: { type: "angle", from: { site: "slot", axis: "z" }, to: "y" }, equals: 180, within: 1e-6 },
  { name: "the tissue stands out of the slot", read: { type: "distance", from: { site: "slot" }, to: { site: "pullTip" }, along: "y" }, equals: { read: { type: "dimension", id: "tipHeight" } } },
  { name: "the slot opens onto the stack", read: { type: "crossings", from: { at: { y: 0.2 } }, to: { at: { y: 0.01 } }, parts: ["top"] }, equals: 0 },
];

/** What the drawn tissue keeps on its whole way out of either carton. */
const DRAWN: readonly IArchetypePromise[] = [
  travelPromise("tissuePull"), CLEAR,
  { name: "the tissue has left the box", read: { type: "extent", parts: ["tissueTip"], along: "y", end: "min" }, equals: { read: { type: "dimension", id: "height" } } },
];

/** An author's tall, thick box with few tissues left: authored sizes. */
const ownBox = (change: Partial<Record<AutoMovieArchetypeTissueBox.Lesser, number>>) =>
  AutoMovieArchetypeTissueBox.create({
    location: { file: "src/executable/cases/tissueBoxCases.ts", line: 37, column: 3 },
    kind: "rectangular", length: 0.26, width: 0.14, height: 0.1, wallThickness: 0.003, slotLength: 0.12, slotWidth: 0.04,
    tipHeight: 0.06, tipThickness: 0.002, mass: 0.12,
    stackHeight: 0.012, stackGap: 0.004, gatherWidth: 0.05, fanWidth: 0.08, tipWidth: 0.02, fanSway: 0.015, tipSway: 0.006,
    ...change,
  }, 1);

/** What a crying or sneezing person needs of the two tissue cartons. */
export const tissueBoxCases: Readonly<Record<string, IArchetypeCase>> = {
  "tissue-box-rectangular": {
    create: () => AutoMovieArchetypeTissueBox.create({ location: { file: "src/executable/cases/tissueBoxCases.ts", line: 38, column: 19 }, kind: "rectangular", ...R.rectangular }, 1),
    promises: RESTING,
  },
  "tissue-box-rectangular-half-drawn": {
    create: () => AutoMovieArchetypeTissueBox.create({ location: { file: "src/executable/cases/tissueBoxCases.ts", line: 42, column: 19 }, kind: "rectangular", ...R.rectangular }, 1),
    state: { tissuePull: 0.01 },
    promises: [CLEAR],
  },
  "tissue-box-rectangular-drawn": {
    create: () => AutoMovieArchetypeTissueBox.create({ location: { file: "src/executable/cases/tissueBoxCases.ts", line: 47, column: 19 }, kind: "rectangular", ...R.rectangular }, 1),
    state: travelEndState("tissuePull"),
    promises: DRAWN,
  },
  "tissue-box-cube": {
    create: () => AutoMovieArchetypeTissueBox.create({ location: { file: "src/executable/cases/tissueBoxCases.ts", line: 52, column: 19 }, kind: "cube", ...R.cube }, 1),
    promises: RESTING,
  },
  "tissue-box-cube-drawn": {
    create: () => AutoMovieArchetypeTissueBox.create({ location: { file: "src/executable/cases/tissueBoxCases.ts", line: 56, column: 19 }, kind: "cube", ...R.cube }, 1),
    state: travelEndState("tissuePull"),
    promises: DRAWN,
  },
  "tissue-box-slot-longer-than-cube": {
    create: () => AutoMovieArchetypeTissueBox.create({ location: { file: "src/executable/cases/tissueBoxCases.ts", line: 61, column: 19 }, kind: "cube", ...R.cube, slotLength: 0.2 }, 1),
    refused: "The slot lies inside the top.",
  },
  "tissue-box-slot-wider-than-carton": {
    create: () => AutoMovieArchetypeTissueBox.create({ location: { file: "src/executable/cases/tissueBoxCases.ts", line: 65, column: 19 }, kind: "rectangular", ...R.rectangular, slotWidth: 0.115 }, 1),
    refused: "The slot lies inside the top.",
  },
  "tissue-box-tissue-thicker-than-slot": {
    create: () => AutoMovieArchetypeTissueBox.create({ location: { file: "src/executable/cases/tissueBoxCases.ts", line: 69, column: 19 }, kind: "rectangular", ...R.rectangular, tipThickness: 0.023 }, 1),
    refused: "tissueTip",
  },
  "tissue-box-own-nearly-empty": {
    create: () => ownBox({}),
    promises: [
      ...RESTING,
      { name: "the stack is as low as the author left it", read: { type: "extent", parts: ["tissueStack"], along: "y", end: "max" }, equals: 0.015, within: 1e-9 },
    ],
  },
  "tissue-box-own-nearly-empty-drawn": {
    create: () => ownBox({}),
    state: travelEndState("tissuePull"),
    promises: DRAWN,
  },
  ...refusalCases(ownBox, {
    "tissue-box-boards-fill-the-box": [{ stackHeight: 0.12 }, "The boards leave room for the tissues."],
    "tissue-box-tissue-wider-than-its-slot": [{ gatherWidth: 0.13 }, "tissueTip"],
  }),
};
