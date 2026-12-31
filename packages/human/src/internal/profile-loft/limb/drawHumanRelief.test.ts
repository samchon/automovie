import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { composeHumanSkin } from "../composeHumanSkin";
import { keepHumanSkinParts } from "../keepHumanSkinParts";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import { sketchHumanBackRelief } from "./sketchHumanBackRelief";
import { sketchHumanKneeRelief } from "./sketchHumanKneeRelief";
import { turnHumanSection } from "./turnHumanSection";

type Point = AutoMovieVector3Tuple;

/** Straight host with independent physical positions for the two knees. */
function cylinder(x: number, radius: number): IHumanSkinSketch {
  const origin = (place: number): Point => [x, place * 400, 0];
  const at = (place: number, angle: number): Point => {
    const { cos, sin } = turnHumanSection(angle);
    return [x + radius * cos, place * 400, radius * sin];
  };
  const places = x ? [0.85, 0.9, 1, 1.1, 1.2, 1.25] : [1, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3];
  return {
    start: origin(places[0]! - 0.1), end: origin(places.at(-1)! + 0.1),
    half: radius, detail: 1, places,
    rows: places.map((place) => Array.from({ length: 72 }, (_, j) => at(place, 5 * j))),
    legStations: { 0.957: 0.957, 1.015: 1.015, 1.128: 1.128 },
    lowerPatella: 1.074,
    profile: {
      at, reach: { from: 0, to: 3, depth: 1, root: 0 },
      frame: (place) => ({ origin: origin(place), side: [1, 0, 0], front: [0, 0, 1], along: [0, 1, 0] }),
    },
  };
}

test("blade spans follow the first and last joints and right bearings stay in source space", () => {
  const host = cylinder(0, 135);
  const scapula = { ...HUMAN_TRUNK_FORM.swellings.scapula!, place: 2.28, above: 0.12, below: 0.34, direction: 314 };
  const parts = sketchHumanBackRelief(host, 380, true, {
    ...HUMAN_TRUNK_FORM, swellings: { ...HUMAN_TRUNK_FORM.swellings, scapula },
  });
  for (const name of ["scapula", "scapula.right"]) {
    const blade = parts[name]!;
    assert.ok(Math.abs(blade.start![1] - 400 * (2.28 - 0.12)) < 1e-9);
    assert.ok(Math.abs(blade.end![1] - 400 * (2.28 + 0.34)) < 1e-9);
    assert.deepEqual(blade.relief, { place: blade.places![5], bearing: 314, width: scapula.width });
    const crest = blade.rows[5]![0]!;
    assert.ok(Math.abs(crest[1] - 400 * 2.39) < 1e-9);
    assert.ok(crest[0] > 0 && crest[2] < 0);
  }
});

test("knee relief follows the assigned tapes and tendon of a changed leg", () => {
  const form = {
    ...HUMAN_LEG_FORM,
    stations: HUMAN_LEG_FORM.stations.map((station) => ({
      ...station, place: station.place === 0.957 ? 0.95 : station.place === 1.015 ? 1.02 : station.place,
    })),
    swellings: { ...HUMAN_LEG_FORM.swellings,
      patella: { ...HUMAN_LEG_FORM.swellings.patella!, direction: 92 },
      tibialTuberosity: { ...HUMAN_LEG_FORM.swellings.tibialTuberosity!, direction: 104, place: 1.13 },
    },
  };
  const leg = { ...cylinder(100, 55), legStations: { 0.95: 0.97, 1.02: 1.03, 1.13: 1.15 }, lowerPatella: 1.09 };
  const parts = sketchHumanKneeRelief(leg, 100, form);
  for (const [name, place, bearing] of [["patella", 1, 92], ["infrapatellarHollow", 1.12, 86]] as const) {
    const relief = parts[name]!.relief!;
    assert.equal(relief.bearing, bearing);
    assert.equal(relief.place, parts[name]!.places![5]);
    assert.ok(Math.abs(relief.place - place) < 1e-12);
  }
});

test("the groove is confined to the carried waist and rib interval", () => {
  const form = {
    ...HUMAN_TRUNK_FORM,
    hip: { ...HUMAN_TRUNK_FORM.hip!, waist: 1.48 },
    stations: HUMAN_TRUNK_FORM.stations.map((station) =>
      station.girth.underbustCircumference === 1 ? { ...station, place: 1.71 } : station),
    swellings: { ...HUMAN_TRUNK_FORM.swellings,
      spinalFurrow: { ...HUMAN_TRUNK_FORM.swellings.spinalFurrow!, place: 1.63 },
    },
  };
  const groove = sketchHumanBackRelief(cylinder(0, 135), 380, false, form).spinalGroove!;
  assert.ok(groove.start![1] > 1.48 * 400 && groove.start![1] < 1.63 * 400);
  assert.ok(groove.end![1] > 1.63 * 400 && groove.end![1] < 1.71 * 400);
  assert.equal(groove.relief!.bearing, 270);
});

test.each(["trunk", "leg"] as const)("the %s loft adds bone and removes tissue at separate depths", (name) => {
  const trunk = name === "trunk";
  const host = trunk ? cylinder(0, 135) : cylinder(100, 55);
  const parts = trunk ? sketchHumanBackRelief(host, 380, false) : sketchHumanKneeRelief(host, 100);
  const added = trunk ? "scapula" : "patella";
  const cut = trunk ? "spinalGroove" : "infrapatellarHollow";
  const read = (names: string[]) => {
    const assembly = keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set([name, ...names]))!;
    const { tree, mirror } = composeHumanSkin(assembly, { [name]: host, ...parts });
    return AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
  };
  const full = read([added, cut]);
  for (const [part, sign] of [[added, 1], [cut, -1]] as const) {
    const without = read([part === added ? cut : added]);
    const shape = parts[part]!;
    const middle = shape.rows[(shape.rows.length - 1) / 2]!;
    const crest = middle[sign === 1 ? 0 : 8]!;
    const turn = trunk ? sign === 1 ? 308 : 270 : sign === 1 ? 90.5 : 84;
    const skin = host.profile!.at(crest[1] / 400, turn);
    for (const side of [1, -1]) {
      const witness: Point = [side * (skin[0] + crest[0]) / 2, crest[1], (skin[2] + crest[2]) / 2];
      assert.ok(sign * without(witness) > 0, `${part} control on side ${side}`);
      assert.ok(sign * full(witness) < 0, `${part} did not change the solid on side ${side}`);
    }
  }
});
