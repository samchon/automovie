import type {
  AutoMovieArkitChannel,
  AutoMovieHumanHairColor,
  IAutoMovieHumanAppearance,
} from "@automovie/interface";

import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCaptureBodyView } from "../IHumanCaptureBodyView";
import type { IHumanLashFrame } from "./IHumanLashFrame";

/**
 * Fixed light and lens on the eyes. Isolate length, side independence, dye,
 * representation, lid pose, gaze and view, one at a time, against one
 * standard pair, then repeat the first cell to show replay.
 */
export function listHumanLashFrames(skeleton: string): IHumanLashFrame[] {
  const d: number = Math.SQRT1_2;
  const front: IHumanCaptureBodyView = {
    name: "front",
    direction: [0, 0, 1],
    up: [0, 1, 0],
  };
  const views: IHumanCaptureBodyView[] = [
    front,
    { name: "right profile", direction: [-1, 0, 0], up: [0, 1, 0] },
    { name: "above", direction: [0, d, d], up: [0, d, -d] },
    { name: "below", direction: [0, -d, d], up: [0, d, d] },
  ];
  function action(
    name: string,
    blendshapes: { channel: AutoMovieArkitChannel; weight: number }[],
    twist: number = 0,
  ): IHumanCaptureAction {
    return {
      name,
      sample: {
        pose: {
          skeleton,
          root: null,
          joints: twist === 0
            ? []
            : [{ bone: "head", flexion: null, abduction: null, twist }],
        },
        expression: blendshapes.length === 0
          ? null
          : { preset: "neutral", intensity: 1, blendshapes },
      },
    };
  }
  function both(channel: "eyeBlink" | "eyeWide" | "eyeSquint", weight: number): {
    channel: AutoMovieArkitChannel;
    weight: number;
  }[] {
    return [
      { channel: `${channel}Left`, weight },
      { channel: `${channel}Right`, weight },
    ];
  }
  function pair(
    left: number,
    right: number,
    color: AutoMovieHumanHairColor = "black",
  ): IAutoMovieHumanAppearance["lashPair"] {
    return { left: { color, length: left }, right: { color, length: right } };
  }
  const neutral: IHumanCaptureAction = action("neutral", []);
  const bare: IHumanLashFrame = {
    name: "bare lids",
    representation: "card",
    action: neutral,
    view: front,
    aim: "both",
    distance: 0.16,
  };
  const standard: IHumanLashFrame = {
    ...bare,
    name: "10 mm",
    lashPair: pair(10, 10),
  };
  const frames: IHumanLashFrame[] = [bare, standard];
  for (const length of [12, 15])
    frames.push({ ...standard, name: `${length} mm`, lashPair: pair(length, length) });
  frames.push(
    { ...standard, name: "left 0, right 10", lashPair: pair(0, 10) },
    { ...standard, name: "left 6, right 12", lashPair: pair(6, 12) },
    // The invalid side is refused alone; the right side still draws.
    { ...standard, name: "left 16 refused", lashPair: pair(16, 10) },
  );
  for (const color of [
    "darkBrown", "brown", "lightBrown", "blond", "auburn", "red", "gray", "white",
  ] satisfies AutoMovieHumanHairColor[])
    frames.push({ ...standard, name: color, lashPair: pair(10, 10, color) });
  for (const view of views)
    for (const representation of ["card", "tube", "ribbon"] as const)
      for (const aim of ["both", "right"] as const)
        frames.push({
          ...standard, representation, view, aim,
          distance: aim === "both" ? 0.16 : 0.07,
        });
  for (let i: number = 0; i <= 4; ++i)
    frames.push({ ...standard, action: action(`blink ${i / 4}`, both("eyeBlink", i / 4)) });
  for (const view of views.slice(1))
    frames.push({ ...standard, action: action("blink 1", both("eyeBlink", 1)), view, aim: "right", distance: 0.07 });
  frames.push(
    { ...standard, action: action("wide", both("eyeWide", 1)) },
    { ...standard, action: action("squint", both("eyeSquint", 1)) },
  );
  for (const look of ["Up", "Down", "In", "Out"] as const)
    frames.push({ ...standard, action: action(`look ${look.toLowerCase()}`, [
      { channel: `eyeLook${look}Left`, weight: 1 },
      { channel: `eyeLook${look}Right`, weight: 1 },
    ]) });
  const wink: IHumanCaptureAction = action(
    "left wink, head turned",
    [{ channel: "eyeBlinkLeft", weight: 1 }],
    20,
  );
  frames.push(
    { ...standard, action: wink },
    { ...standard, action: wink, aim: "left", distance: 0.07 },
    { ...standard, name: "10 mm replay" },
  );
  return frames;
}
