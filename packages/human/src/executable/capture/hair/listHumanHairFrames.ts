import type { AutoMovieHumanHairColor } from "@automovie/interface";

import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCaptureBodyView } from "../IHumanCaptureBodyView";
import type { IHumanHairFrame } from "./IHumanHairFrame";

/** Fixed light, lens and crop. Isolate coverage, tint, projection and motion. */
export function listHumanHairFrames(skeleton: string): IHumanHairFrame[] {
  const d: number = Math.SQRT1_2;
  const front: IHumanCaptureBodyView = {
    name: "front",
    direction: [0, 0, 1],
    up: [0, 1, 0],
  };
  const views: IHumanCaptureBodyView[] = [
    front,
    { name: "right", direction: [-1, 0, 0], up: [0, 1, 0] },
    { name: "rear", direction: [0, 0, -1], up: [0, 1, 0] },
    { name: "oblique", direction: [-d, 0, d], up: [0, 1, 0] },
    { name: "crown", direction: [0, 1, 0], up: [0, 0, -1] },
    { name: "grazing", direction: [0, d, d], up: [0, d, -d] },
  ];
  const action: IHumanCaptureAction = {
    name: "neutral",
    sample: { pose: { skeleton, root: null, joints: [] }, expression: null },
  };
  const absent: IHumanHairFrame = {
    name: "absent",
    action,
    view: front,
    distance: 0.55,
  };
  const standard: NonNullable<IHumanHairFrame["appearance"]> = {
    hair: {
      style: "crop",
      color: "brown",
      curl: "I",
      hairline: "round",
      length: 18,
    },
    browPair: { left: { color: "brown" }, right: { color: "brown" } },
  };
  const bare: typeof standard.browPair = {
    left: { density: 0, color: "brown" },
    right: { density: 0, color: "brown" },
  };
  const crop: IHumanHairFrame = {
    ...absent,
    name: "brown",
    appearance: standard,
  };
  const frames: IHumanHairFrame[] = [
    absent,
    {
      ...absent,
      name: "shaved",
      appearance: { hair: { ...standard.hair, length: 0 }, browPair: bare },
    },
    { ...crop, name: "crop alone", appearance: { ...standard, browPair: bare } },
    crop,
    {
      ...crop,
      name: "left red",
      appearance: {
        ...standard,
        browPair: { left: { color: "red" }, right: standard.browPair.right },
      },
    },
  ];
  for (
    const color of
    ["black", "blond", "red", "gray"] satisfies AutoMovieHumanHairColor[]
  )
    frames.push({ ...crop, name: color, appearance: { ...standard, hair: { ...standard.hair, color } } });
  for (const distance of [0.55, 1.1])
    for (const view of views) frames.push({ ...crop, view, distance });
  for (let i: number = 0; i <= 12; ++i) {
    const t: number = i / 12;
    frames.push({
      ...crop,
      action: {
        name: "turn " + i,
        sample: {
          pose: {
            skeleton,
            root: null,
            joints: [
              { bone: "head", flexion: null, abduction: null, twist: 20 * t },
            ],
          },
          expression: {
            preset: "neutral",
            intensity: 1,
            blendshapes: [
              { channel: "browOuterUpLeft", weight: t },
              { channel: "eyeBlinkLeft", weight: 1 - Math.abs(2 * t - 1) },
            ],
          },
        },
      },
    });
  }
  frames.push(crop, absent, { ...absent, name: "diffuse 18%", grayCard: true });
  // Each later cell changes only the cut, then only one brow's width and the
  // other's coverage.
  const short: typeof standard = {
    ...standard,
    hair: { ...standard.hair, style: "short" },
  };
  for (const view of [front, views[1]!, views[2]!, views[3]!, views[4]!])
    frames.push({ ...crop, name: "short", appearance: short, view });
  const cropped: typeof standard = {
    ...standard,
    hair: { ...standard.hair, length: 12 },
  };
  for (const view of [front, views[4]!])
    frames.push({ ...crop, name: "crop 12", appearance: cropped, view });
  frames.push({
    ...crop,
    name: "short, wide left, sparse right",
    appearance: {
      hair: short.hair,
      browPair: {
        left: { color: "brown", thickness: 1.6 },
        right: { color: "brown", density: 0.5 },
      },
    },
  });
  // Draped cuts, one change of length, style or curl at a time. Lengths stay
  // above the neck's base joint on an average head.
  for (const [name, edit] of [
    ["crop 60", { length: 60 }],
    ["short 60", { style: "short", length: 60 }],
    ["bob", { style: "bob", length: 200 }],
    ["curl II", { length: 100, curl: "II" }],
    ["curl III", { length: 100, curl: "III" }],
    ["curl IV", { length: 100, curl: "IV" }],
  ] satisfies [string, Partial<typeof standard.hair>][]) {
    const appearance: typeof standard = {
      ...standard,
      hair: { ...standard.hair, ...edit },
    };
    for (const view of [front, views[1]!, views[2]!, views[4]!])
      frames.push({ ...crop, name, appearance, view });
  }
  for (const hairline of ["mShaped", "bellShaped"] as const) {
    const appearance: typeof standard = {
      ...standard,
      hair: { ...standard.hair, hairline },
    };
    for (const view of [front, views[3]!])
      frames.push({ ...crop, name: hairline, appearance, view });
  }
  // The same cut at the same distance with all of its guides, then thinned.
  for (const distance of [1, 3, 5])
    for (const thinned of [false, true])
      frames.push({ ...crop, name: thinned ? "thinned" : "all guides", distance, thinned });
  // The tightest curl on the longest cut, whose cards take the most fitting.
  const curled: typeof standard = {
    ...standard,
    hair: { ...standard.hair, style: "bob", length: 200, curl: "IV" },
  };
  for (const view of [front, views[1]!, views[2]!, views[3]!])
    frames.push({ ...crop, name: "bob IV", appearance: curled, view });
  return frames;
}
