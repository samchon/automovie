import { AutoMovieArchetypeCraftTool, AutoMovieArchetypeEasel, AutoMovieArchetypePalette } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanCraft as Craft } from "../../../templates/performance/play/AutoMovieMotionHumanCraft";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, goesTo, owns, region, siteAt, still, workCase, X } from "./workCase";

type Prop = IAutoMovieMotionPerformance.IProp;

const { at, fixture, inHand } = socialActCase;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/craftFeatures.ts", line: 1, column: 1,
};

/** Hands and tools at a craft go where the work needs them. None has been played yet. */
export function craftFeatures(): readonly IMotionFeatureCase[] {
  return [paint()];
}

/** The canvas is an arm's length and a brush ahead of the painter, its middle at the height of the breast. */
function studio(): readonly Prop[] {
  return [
    fixture("easel", AutoMovieArchetypeEasel.create({ location: LOCATION, width: 0.5, height: 0.6, centre: 1.25, mass: 4 }), at(0, 0, 0.62)),
    inHand("brush", AutoMovieArchetypeCraftTool.create({ location: LOCATION, id: "brush", kind: "paintbrush" }), "right", "grip"),
    inHand("palette", AutoMovieArchetypePalette.create({ location: LOCATION, id: "palette", kind: "palette" }), "left", "hold"),
  ];
}

/** A row of dabs, a sweep across and a fine line with the little finger on the canvas, then two feet back. */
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

function paint(): IMotionFeatureCase {
  const { strokes, clear, palette, appraise } = PAINTING;
  const count: number = strokes.length;
  const names: readonly string[] = Array.from({ length: count }, (_, i) => i + 1)
    .flatMap((i) => [`dip${i}`, `stroke${i}`, `stroke${i}Clear`]);
  const inPaint: number = Math.hypot(palette.dip.x, palette.dip.z) + palette.dip.radius;
  return workCase({
    name: "craft-paint-at-easel", props: studio(), play: Craft.paintAtEasel(PAINTING),
    promises: [
      actingOrder(...names, "backing", "appraising", "returning"),
      // The bristles are in the paint on the face while they go round in it.
      ...strokes.map((_, i): IMotionFeaturePromise => ({
        type: "apart", a: siteAt("brush", "tip"), b: siteAt("palette", "face"), during: actingDuring(`dip${i + 1}`, `dip${i + 1}Left`), maximum: inPaint + 0.002,
      })),
      // The sweep and the fine line stay in the plane of the canvas, and every stroke ends off it.
      ...[2, 3].map((i): IMotionFeaturePromise => ({
        type: "past", point: siteAt("brush", "tip"), of: siteAt("easel", "canvas"), along: AHEAD,
        during: actingDuring(`stroke${i}`, `stroke${i}Left`), minimum: -0.002, maximum: 0.002,
      })),
      { type: "past", point: siteAt("brush", "tip"), of: siteAt("easel", "canvas"), along: AHEAD, during: actingDuring("stroke1", "stroke1Left"), maximum: 0.002 },
      ...strokes.map((_, i): IMotionFeaturePromise => ({
        type: "past", point: siteAt("brush", "tip"), of: siteAt("easel", "canvas"), along: AHEAD, during: actingAt(`stroke${i + 1}Clear`), maximum: 0.002 - clear,
      })),
      goesTo("brush", "tip", "stroke2", "stroke2Left", { ...X, x: -1 }, 0.195),
      owns("brush", actingDuring("start", "end")), owns("palette", actingDuring("start", "end")),
      still("easel", "canvas", "start", "end"),
      ...(["soleLeft", "soleRight"] as const).map((sole): IMotionFeaturePromise => ({
        type: "travel", point: region(sole), from: actingEvent("start"), to: actingEvent("appraising"), along: AHEAD,
        minimum: -appraise.back - 0.01, maximum: 0.01 - appraise.back,
      })),
      ...(["soleLeft", "soleRight"] as const).map((sole): IMotionFeaturePromise => ({
        type: "travel", point: region(sole), from: actingEvent("start"), to: actingEvent("end"), maximum: 0.01,
      })),
    ],
  });
}
