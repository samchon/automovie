import type { IAutoMovieResolvedFrame } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { raiseBoom } from "../internal/test/raiseBoom";
import { AutoMovieKinematicsFrameVariation } from "./AutoMovieKinematicsFrameVariation";

describe("How much a frame can change", (): void => {
  const bound = (link: string, seen: string | null): AutoMovieKinematicsFrameVariation.IVariation => {
    const { staging, pieces } = raiseBoom(40);
    const frame = (id: string): IAutoMovieResolvedFrame => ({
      type: "fixed", body: 1, link: staging.bodies[1]?.rig.links.findIndex((one) => one.id === id) ?? -1, site: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    return acceptStaged(AutoMovieKinematicsFrameVariation.bound({
      staging, pieces, interval: { start: 0.5, end: 1.5 }, frame: frame(link), in: seen === null ? null : frame(seen),
    }));
  };

  test("the bound of a speed holds and is not far above it", (): void => {
    const { place, axes } = bound("stick", null);
    // The stick's joint is 5 metres from the hinge that turns with 40 - (40 / 3) t degrees per second.
    const rate: number = ((40 - (40 / 3) * 0.5) * Math.PI) / 180;
    assert.ok((place[0] ?? 0) >= 5 * rate - 1e-9 && (place[0] ?? Infinity) < 5 * rate * 1.2);
    assert.ok((axes[0] ?? 0) >= rate - 1e-9);
  });

  test("what moves both frames together adds nothing", (): void => {
    const { place, axes } = bound("bucket", "stick");
    for (const value of [...place, ...axes]) assert.ok(value < 1e-9);
  });
});
