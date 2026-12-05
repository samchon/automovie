import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieEngineViewSection } from "@automovie/engine";
import type { IAutoMovieHumanTrunkViews } from "@automovie/interface";

import { AutoMovieHumanTrunkSectionFamily } from "../index";

test("Trunk sections retain a circular site's girth in millimetres", () => {
  const girth: number = 20 * Math.PI;
  const site: IAutoMovieHumanTrunkViews.ISite = {
    site: "circle",
    y: 20,
    half: 10,
    front: 10,
    back: -10,
    fullness: { type: "girth", girth },
  };

  const plane = AutoMovieHumanTrunkSectionFamily.at(site);
  const fullness = plane.resolve().fullness;
  assert.ok(fullness !== null);
  const length: number | null = AutoMovieEngineViewSection.length(
    plane.section(fullness.shoulder),
  );
  assert.ok(length !== null && Math.abs(length - girth) < 1e-5);
});
