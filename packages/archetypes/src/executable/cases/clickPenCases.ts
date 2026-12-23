import { AutoMovieArchetypePen } from "../../models/props/equipment/AutoMovieArchetypePen";
import type { IArchetypeCase } from "./IArchetypeCase";
import { CLICK_PEN_INPUTS } from "./internal/CLICK_PEN_INPUTS";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { padPromises } from "./internal/padPromises";
import { spanPromise } from "./internal/spanPromise";

/** What a thumb needs of a retractable pen's button. */
export const clickPenCases: Readonly<Record<string, IArchetypeCase>> = {
  "click-pen-released": {
    create: () => AutoMovieArchetypePen.create({ location: { file: "src/executable/cases/clickPenCases.ts", line: 11, column: 19 }, ...CLICK_PEN_INPUTS }),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "length", ["barrel"]),
      spanPromise("z", "clickLength", ["clickButton"]),
      {
        name: "the button faces away from the writing tip",
        read: { type: "angle", from: { site: "clickButton", axis: "y" }, to: { site: "face", axis: "y" } },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the thumb meets the button at its outer end",
        read: {
          type: "distance",
          from: { parts: ["clickButton"], align: { z: "min" } },
          to: { site: "clickButton" },
        },
        equals: 0,
      },
      {
        name: "the pen still writes at the barrel's length from its base",
        read: { type: "distance", from: { at: {} }, to: { site: "face" }, along: "z" },
        equals: { read: { type: "dimension", id: "length" } },
      },
    ],
  },
  "click-pen-pressed": {
    create: () => AutoMovieArchetypePen.create({ location: { file: "src/executable/cases/clickPenCases.ts", line: 41, column: 19 }, ...CLICK_PEN_INPUTS }),
    state: { clickButton: CLICK_PEN_INPUTS.clickButton.travel },
    promises: [
      ...padPromises("clickButtonPad", "clickButton", "z", "min"),
      {
        name: "a full press leaves the rest of the button outside the barrel",
        read: {
          type: "distance",
          from: { site: "clickButton" },
          to: { parts: ["barrel"], align: { z: "min" } },
          along: "z",
        },
        equals: {
          read: { type: "dimension", id: "clickLength" },
          plus: { read: { type: "dimension", id: "clickTravel" }, times: -1 },
        },
      },
    ],
  },
  "click-pen-pressed-past-its-stop": {
    create: () => AutoMovieArchetypePen.create({ location: { file: "src/executable/cases/clickPenCases.ts", line: 62, column: 19 }, ...CLICK_PEN_INPUTS }),
    state: { clickButton: CLICK_PEN_INPUTS.clickButton.length },
    refused: true,
  },
  "click-pen-button-wider-than-the-barrel": {
    create: () => AutoMovieArchetypePen.create({ location: { file: "src/executable/cases/clickPenCases.ts", line: 67, column: 19 }, ...CLICK_PEN_INPUTS, clickButton: { ...CLICK_PEN_INPUTS.clickButton, diameter: 0.012 } }),
    refused: true,
  },
};
