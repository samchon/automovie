import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanFigure } from "./IHumanFigure";
import { keypointPlaces } from "./keypointPlaces";

test.each([16, 32])("the face and toes share one first-match search for %d unrelated parts", (count): void => {
  const part = (bone: string, x: number, y: number): IHumanFigure["solids"][number] => ({
    carrier: { bone, parent: null, origin: { x, y, z: 0 } }, shapes: [],
  });
  const joint = (bone: IHumanFigure["joints"][number]["bone"], x: number, y: number): IHumanFigure["joints"][number] => ({
    bone, carrier: bone, parent: null, position: [x, y, 0], tip: [x, y, 0.2],
  });
  const solids = [part("head", 0, 1.6), part("leftUpperArm", 0.2, 1.4), part("rightUpperArm", -0.2, 1.4),
    part("leftToes", 0.1, 0), part("rightToes", -0.1, 0)];
  const toes = [joint("leftHalluxDistal", 0.08, 0), joint("leftToe5Distal", 0.12, 0),
    joint("rightHalluxDistal", -0.08, 0), joint("rightToe5Distal", -0.12, 0)];
  for (const eyes of [[], [joint("leftEye", 0.03, 1.65), joint("rightEye", -0.03, 1.65)]]) {
    const joints = [...toes, ...eyes];
    const expected = keypointPlaces({ solids, joints, face: null });
    const items = [...Array.from({ length: count }, (_, i) => part("other" + i, i, 0)), ...solids, part("head", 1, 1)];
    const links = [...Array.from({ length: count }, (_, i) => joint("spine", i, 0)), ...joints, { ...toes[0]!, tip: null }];
    let parts = 0;
    let bones = 0;
    items.forEach((item, i) => Object.defineProperty(items, i, { get() { ++parts; return item; } }));
    links.forEach((link, i) => Object.defineProperty(links, i, { get() { ++bones; return link; } }));
    assert.deepEqual(keypointPlaces({ solids: items, joints: links, face: null }), expected);
    assert.ok(parts <= items.length && bones <= links.length, JSON.stringify({ parts, bones }));
    assert.throws(() => keypointPlaces({ solids, joints: [{ ...toes[0]!, tip: null }, ...joints], face: null }),
      /no measured tip of leftHalluxDistal/);
  }
});
