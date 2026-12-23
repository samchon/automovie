import { AutoMovieArchetypeCraftTool, AutoMovieArchetypeEasel, AutoMovieArchetypePalette } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionPerformance } from "@automovie/interface";
import type { AutoMovieMotionHumanCraft as Craft } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

type Prop = IAutoMovieMotionPerformance.IProp;

const { act }: typeof SceneBuild = SceneBuild;
const { at, fixture, inHand, work } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/craftFixtures.ts", line: 1, column: 1,
};

/** Three strokes on a canvas with a look at them from further back. */
export function craftFixtures(): readonly MotionFixture[] {
  return [work({ props: studio(), play: act("paintAtEasel", PAINTING) })];
}

function studio(): readonly Prop[] {
  return [
    fixture("easel", AutoMovieArchetypeEasel.create({ location: LOCATION, width: 0.5, height: 0.6, centre: 1.25, mass: 4 }), at(0, 0, 0.62)),
    inHand("brush", AutoMovieArchetypeCraftTool.create({ location: LOCATION, id: "brush", kind: "paintbrush" }), "right", "grip"),
    inHand("palette", AutoMovieArchetypePalette.create({ location: LOCATION, id: "palette", kind: "palette" }), "left", "hold"),
  ];
}

/** Dabs, a sweep and a fine line, each with fresh paint. */
const PAINTING = {
  easel: "easel", brush: "brush", hand: "right", clear: 0.06,
  attitude: { forward: { x: 0.3, y: -1, z: 0.4 }, up: { x: 0, y: 0.3, z: 1 } },
  palette: {
    prop: "palette", at: { out: 0.6, up: -0.9, ahead: 1, y: { x: 0, y: 1, z: 0 }, z: { x: 0.5, y: 0, z: 1 } },
    dip: { x: 0, z: 0.03, radius: 0.012, turns: 2, seconds: 0.8, attitude: { forward: { x: 0.4, y: -1, z: 0.3 }, up: { x: 0, y: 0.3, z: 1 } } },
    before: "each",
  },
  strokes: [
    { style: { type: "dab", taps: 3, lift: 0.02 }, from: { x: -0.05, up: 0.02 }, to: { x: 0.03, up: 0.05 }, seconds: 1.2 },
    { style: { type: "sweep" }, from: { x: 0.08, up: -0.04 }, to: { x: -0.12, up: 0 }, seconds: 0.9 },
    { style: { type: "detail", brace: { x: -0.07, up: -0.08 } }, from: { x: -0.03, up: -0.02 }, to: { x: -0.02, up: 0 }, seconds: 1 },
  ],
  appraise: { first: "right", back: 0.25, lift: 0.04, tilt: 8, pace: { step: 0.45, look: 1.2 } },
  pace: { dip: 0.7, approach: 0.7, clear: 0.25, withdraw: 0.6 },
} as const satisfies Craft.IPaint;
