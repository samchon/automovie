import { AutoMovieArchetypePen } from "../../templates/props/AutoMovieArchetypePen";
import type { IArchetypeCase } from "./IArchetypeCase";
import { CLICK_PEN_INPUTS } from "./internal/CLICK_PEN_INPUTS";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { asPartCase } from "./internal/asPartCase";
import { faultyCases } from "./internal/faultyCases";
import { padPromises } from "./internal/padPromises";
import { pairedPartCases } from "./internal/pairedPartCases";
import { spanPromise } from "./internal/spanPromise";

/** The retractable pen with a long point and a hold of its own. */
function ownPoint(change: Partial<AutoMovieArchetypePen.IPartParams>) {
  return asPartCase(
    "case",
    AutoMovieArchetypePen.part({
      length: CLICK_PEN_INPUTS.length,
      thickness: CLICK_PEN_INPUTS.thickness,
      kg: CLICK_PEN_INPUTS.mass,
      clickButton: CLICK_PEN_INPUTS.clickButton,
      pointLength: 0.02,
      tipDiameter: 0.0007,
      pinch: 0.035,
      ...change,
    }),
  );
}

/** What a thumb needs of a retractable pen's button. */
export const clickPenCases: Readonly<Record<string, IArchetypeCase>> = {
  ...pairedPartCases("click-pen-part-pressed", () => AutoMovieArchetypePen.part({
    length: CLICK_PEN_INPUTS.length,
    thickness: CLICK_PEN_INPUTS.thickness,
    kg: CLICK_PEN_INPUTS.mass,
    clickButton: CLICK_PEN_INPUTS.clickButton,
  }), {
    state: { clickButton: 0.005 },
    promises: [
      RESTING_PROMISE,
      {
        name: "3 mm of the button remain behind the barrel when pressed",
        read: { type: "distance", from: { site: "clickButtonPad" }, to: { at: {} }, along: "z" },
        equals: 0.003,
      },
      {
        name: "the point stays at the far end",
        read: { type: "distance", from: { at: {} }, to: { site: "face" }, along: "z" },
        equals: 0.135,
      },
    ],
  }),
  "click-pen-released": {
    create: () => asPartCase("case", AutoMovieArchetypePen.part({
      length: CLICK_PEN_INPUTS.length,
      thickness: CLICK_PEN_INPUTS.thickness,
      kg: CLICK_PEN_INPUTS.mass,
      clickButton: CLICK_PEN_INPUTS.clickButton,
    })),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "length", ["barrel", "point"]),
      spanPromise("z", "pointLength", ["point"]),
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
    create: () => asPartCase("case", AutoMovieArchetypePen.part({
      length: CLICK_PEN_INPUTS.length,
      thickness: CLICK_PEN_INPUTS.thickness,
      kg: CLICK_PEN_INPUTS.mass,
      clickButton: CLICK_PEN_INPUTS.clickButton,
    })),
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
  "click-pen-with-its-own-point": {
    create: () => ownPoint({}),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "length", ["barrel", "point"]),
      spanPromise("z", "pointLength", ["point"]),
      {
        name: "the fingers hold the pen the stated way behind its tip",
        read: { type: "distance", from: { site: "grip" }, to: { site: "face" }, along: "z" },
        equals: { read: { type: "dimension", id: "pinch" } },
      },
    ],
  },
  ...faultyCases(ownPoint, {
    "click-pen-held-on-its-point-faulty": [
      { pinch: 0.01 },
      "The point ends before the grip.",
    ],
    "click-pen-held-behind-its-end-faulty": [
      { pinch: 0.2 },
      "The grip sits on the barrel behind the tip.",
    ],
    "click-pen-with-a-blunt-tip-faulty": [
      { tipDiameter: 0.02 },
      "The point narrows from the barrel.",
    ],
  }),
  "click-pen-pressed-past-its-stop": {
    create: () => asPartCase("case", AutoMovieArchetypePen.part({
      length: CLICK_PEN_INPUTS.length,
      thickness: CLICK_PEN_INPUTS.thickness,
      kg: CLICK_PEN_INPUTS.mass,
      clickButton: CLICK_PEN_INPUTS.clickButton,
    })),
    state: { clickButton: CLICK_PEN_INPUTS.clickButton.length },
    faults: true,
  },
  "click-pen-button-wider-than-the-barrel": {
    create: () => asPartCase("case", AutoMovieArchetypePen.part({
      length: CLICK_PEN_INPUTS.length,
      thickness: CLICK_PEN_INPUTS.thickness,
      kg: CLICK_PEN_INPUTS.mass,
      clickButton: { ...CLICK_PEN_INPUTS.clickButton, diameter: 0.012 },
    })),
    faults: true,
  },
};
