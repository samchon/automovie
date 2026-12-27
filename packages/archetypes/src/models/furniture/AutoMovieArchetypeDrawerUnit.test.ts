import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { assertDrawnBounds } from "../../internal/test/archetypes/assertDrawnBounds";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeElevator } from "../architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetypeDrawerUnit } from "./AutoMovieArchetypeDrawerUnit";

const PANEL = { floors: 3, lowest: 0.9, pitch: 0.1, button: 0.03, travel: 0.003 } as const;

/** Models with their glossiest part and their dullest one. */
const FINISHED: readonly [IAutoMovieModelDeclaration<string, string>, string, string][] = [
  [AutoMovieArchetypeDrawerUnit.create({ kind: "chest", mass: 35, height: 0.9 }, 1), "pull", "roof"],
  [AutoMovieArchetypeDrawerUnit.create({ kind: "filingCabinet", mass: 50 }, 1), "pull", "roof"],
  [AutoMovieArchetypeElevator.create({ mass: 750, wall: 0.05, leaf: 0.03, panel: PANEL }, 1), "car-key", "landing-left"],
];

for (const [{ name, parts }, glossy, dull] of FINISHED)
  test(`a ${name} states the finish of all its parts, from the glossiest to the dullest`, (): void => {
    const finishes = new Map(parts.map(({ id, roughness }) => [id, roughness as number]));
    for (const [id, roughness] of finishes) assert.ok(roughness > 0 && roughness < 1, id);
    assert.equal(finishes.get(glossy), Math.min(...finishes.values()), glossy);
    assert.equal(finishes.get(dull), Math.max(...finishes.values()), dull);
  });

for (const params of [
  { kind: "chest", model: "3832-E16", mass: 35, drawers: 3, width: 0.75, height: 0.9, depth: 0.45 },
  { kind: "filingCabinet", mass: 50, drawers: 4, width: 0.381, height: 1.3208, depth: 0.635 },
] as const)
  test(`each ${params.kind} drawer keeps its reveal, runners and pull through its stroke`, () => {
    const { drawers, width, height, depth, kind } = params;
    const travel = kind === "chest" ? 16 * 0.0254 : 23.5 * 0.0254;
    const open = { drawer1: [travel], [`drawer${drawers}`]: [travel / 2] };
    const detail = assertDetailSelection(
      (options) => AutoMovieArchetypeDrawerUnit.create({ ...params, ...options }), "front", [open],
    );
    const { site } = prepareArchetype(detail.high);
    const pitch = height / drawers;
    const side = width / 2 - 0.01;
    const front = depth / 2;
    const label = kind === "filingCabinet" ? 0.002 : 0;
    for (let i = 1; i <= drawers; ++i) {
      assertDrawnBounds(detail, `front-${i}`, [-side, (i - 1) * pitch + 0.01, front - 0.02],
        [side, i * pitch - 0.01, front + label]);
      for (const piece of ["pull", "trackLeft", "trackRight", "runnerLeft", "runnerRight", "box"])
        assert.ok(detail.drawn.has(`${piece}-${i}`), piece);
      const stroke = i === 1 ? travel : i === drawers ? travel / 2 : 0;
      const pull = site(`pull${i}`, open);
      assertNear(pull.y, (i - 0.5) * pitch, "pull height");
      assertNear(pull.z - site(`pull${i}`).z, stroke, "pull travel");
      assertNear(site(`slide${i}`, open).z - site(`slide${i}`).z, stroke / 2, "slide travel");
    }
  });
