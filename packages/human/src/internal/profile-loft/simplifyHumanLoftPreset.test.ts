import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLoftPart } from "./IHumanLoftPart";
import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import { placeHumanLoftPart } from "./placeHumanLoftPart";
import { simplifyHumanLoftPreset } from "./simplifyHumanLoftPreset";

const joints: IHumanLoftPreset["joints"] = { shoulder: [50, 0, 0], hand: [250, 0, 0] };

/** Dense round sections of radius 20 along the whole line between the joints. */
const arm: IHumanLoftPart = {
  path: [{ joint: "shoulder" }, { joint: "hand" }], front: [0, 0, 1], detail: 2.8,
  profiles: Array.from({ length: 21 }, (_, i) => ({
    plane: { type: "across", segment: 0, fraction: 0.05 + 0.9 * i / 20 },
    points: Array.from({ length: 48 }, (__, j): readonly [number, number] =>
      [20 * Math.cos(Math.PI * j / 24), 20 * Math.sin(Math.PI * j / 24)]),
    vermilion: [6.5, 30] as const,
  })),
  ends: { start: [0, 0, 0], end: [0, 0, 0] },
};

test("few of the drawn points hold the curves of a dense drawing", (): void => {
  const simple: IHumanLoftPart = simplifyHumanLoftPreset({ parts: { arm }, joints, assembly: "arm" }).arm!;
  assert.ok(simple.profiles.length <= 10);
  for (const { points } of simple.profiles) {
    assert.ok(points.length <= 16 && points.length % 2 === 0);
    for (const [s, f] of points) assert.ok(Math.abs(Math.hypot(s, f) - 20) < 0.2);
  }
  const { positions } = AutoMovieGeometryLoftAssembly.mesh({
    type: "part", name: "arm", sketch: placeHumanLoftPart(simple, joints), mirrored: false,
  });
  for (let v = 0; v < positions.length; v += 3)
    if (positions[v]! > 70 && positions[v]! < 230)
      assert.ok(Math.abs(Math.hypot(positions[v + 1]!, positions[v + 2]!) - 20) < 0.4);
});

test("a part gives up the sketches at its root that another part covers", (): void => {
  const finger: IHumanLoftPart = {
    ...arm, ends: { start: [0, 0, 60], end: [0, 0, 60] },
    profiles: arm.profiles.map((profile, i) => ({
      ...profile, plane: { type: "across", segment: 0, fraction: 0.4 + 0.8 * i / 20 },
    })),
  };
  const simple = simplifyHumanLoftPreset({
    parts: { arm, finger }, joints, assembly: { type: "union", radius: 2, children: ["arm", "finger"] },
  });
  const roots: number[] = simple.finger!.profiles.map(({ plane }) => plane.type === "across" ? plane.fraction : 0);
  // The arm ends at the second joint, and one sketch of the finger stays in it.
  assert.ok(Math.min(...roots) > 0.85 && Math.min(...roots) < 1);
  assert.ok(simple.arm!.profiles.length > 1);
});

test("a part is drawn with less where it runs inside another", (): void => {
  // The core waves by 0.65 millimetres, too little for landmarks. The arm covers all of it by 12 millimetres.
  const core: IHumanLoftPart = {
    ...arm, profiles: arm.profiles.map((profile, i) => ({
      ...profile, vermilion: undefined,
      plane: { type: "across", segment: 0, fraction: 0.1 + 0.8 * i / 20 },
      points: Array.from({ length: 48 }, (_, j): readonly [number, number] => {
        const wide: number = 8 + 0.65 * Math.sin(Math.PI * i / 2);
        return [wide * Math.cos(Math.PI * j / 24), wide * Math.sin(Math.PI * j / 24)];
      }),
    })),
  };
  const count = (children: readonly string[], type: "union" | "difference"): number => simplifyHumanLoftPreset({
    parts: { arm, core }, joints, assembly: { type, radius: 0, children },
  }).core!.profiles.length;
  // What is taken away shows its skin, wherever it lies.
  assert.ok(count(["core", "arm"], "union") < count(["arm", "core"], "difference") / 2);
});

test("a marked place on a sketch stays there when points around it go", (): void => {
  const { points, vermilion } = 
    simplifyHumanLoftPreset({ parts: { arm }, joints, assembly: "arm" }).arm!.profiles[0]!;
  for (const [k, place] of [6.5, 30].entries()) {
    const at: number = vermilion![k]!;
    const [a, b] = [points[Math.floor(at)]!, points[Math.ceil(at)]!];
    const share: number = at - Math.floor(at);
    const turn: number = Math.atan2(a[1] + share * (b[1] - a[1]), a[0] + share * (b[0] - a[0]));
    const off: number = turn - Math.PI * place / 24;
    assert.ok(Math.abs(Math.sin(off)) < 0.05);
  }
});
