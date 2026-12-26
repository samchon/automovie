import type { IAutoMovieModelPlace } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryAffordanceMarks } from "./AutoMovieGeometryAffordanceMarks";

describe("AutoMovieGeometryAffordanceMarks", (): void => {
  test("color returns distinct sRGB colours for site, hinge, and slider marks", (): void => {
    const site: number = AutoMovieGeometryAffordanceMarks.color(undefined);
    const hinge: number = AutoMovieGeometryAffordanceMarks.color("hinge");
    const slider: number = AutoMovieGeometryAffordanceMarks.color("slider");
    assert.equal(site, 0x1a1a1a);
    assert.equal(hinge, 0xe377c2);
    assert.equal(slider, 0x7f7f7f);
    assert.equal(new Set([site, hinge, slider]).size, 3);
  });

  test("of builds marks across unrelated site, hinge, and slider frames and returns empty when none exist", (): void => {
    const bounds = { min: { x: -2, y: 0, z: -2 }, max: { x: 4, y: 2, z: 2 } };
    const empty = AutoMovieGeometryAffordanceMarks.of({
      path: "box",
      affordances: [],
      bounds,
    });
    assert.deepEqual(empty, []);

    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const unitScale = { x: 1, y: 1, z: 1 };
    const affordances: IAutoMovieModelPlace[] = [
      {
        id: "grip",
        frame: { translation: { x: 0.2, y: 0.5, z: -0.1 }, rotation: identity, scale: unitScale },
        extent: null,
        aperture: 0.04,
      },
      {
        id: "pivot",
        kind: "hinge",
        frame: { translation: { x: -1.5, y: 0.2, z: 0.8 }, rotation: identity, scale: unitScale },
        extent: null,
        travel: 90,
      },
      {
        id: "rail",
        kind: "slider",
        frame: { translation: { x: 3.0, y: 1.2, z: 0.0 }, rotation: identity, scale: unitScale },
        extent: null,
        travel: 0.4,
      },
    ];
    const marks = AutoMovieGeometryAffordanceMarks.of({
      path: "rig/prop",
      affordances,
      bounds,
    });
    assert.ok(marks.length >= 3);
    assert.ok(marks.some((m) => m.path === "rig/prop/affordance/grip" && m.kind === "affordance/site" && m.color === 0x1a1a1a));
    assert.ok(marks.some((m) => m.path === "rig/prop/affordance/pivot" && m.kind === "affordance/hinge" && m.color === 0xe377c2));
    assert.ok(marks.some((m) => m.path === "rig/prop/affordance/rail" && m.kind === "affordance/slider" && m.color === 0x7f7f7f));
  });
});
