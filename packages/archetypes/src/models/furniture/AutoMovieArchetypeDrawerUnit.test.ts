import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeElevator } from "../architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetypeDrawerUnit } from "./AutoMovieArchetypeDrawerUnit";

const PANEL = { floors: 3, lowest: 0.9, pitch: 0.1, button: 0.03, travel: 0.003 } as const;

for (const [name, part] of [
  ["chest", AutoMovieArchetypeDrawerUnit.part({ kind: "chest", mass: 35, height: 0.9 })],
  ["filingCabinet", AutoMovieArchetypeDrawerUnit.part({ kind: "filingCabinet", mass: 50 })],
  ["elevator", AutoMovieArchetypeElevator.part({ mass: 750, wall: 0.05, leaf: 0.03, panel: PANEL })],
] as const)
  test(`a ${name} states realistic material roughness on all its parts`, (): void => {
    const fixture = openPartFixture({ [name]: part });
    try {
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: name },
          { type: "scene" },
        ),
      );
      assert.ok(scene.materials.length > 0, name);
      for (const material of scene.materials)
        assert.ok(material.roughness > 0 && material.roughness < 1, `${name}: ${material.id}`);
    } finally {
      fixture.close();
    }
  });

for (const params of [
  { kind: "chest", model: "3832-E16", mass: 35, drawers: 3, width: 0.75, height: 0.9, depth: 0.45 },
  { kind: "filingCabinet", mass: 50, drawers: 4, width: 0.381, height: 1.3208, depth: 0.635 },
] as const)
  test(`each ${params.kind} drawer keeps its reveal, runners and pull through its stroke`, () => {
    const { drawers, height, kind } = params;
    const travel = kind === "chest" ? 16 * 0.0254 : 23.5 * 0.0254;
    const open = { drawer1: travel, [`drawer${drawers}`]: travel / 2 };
    const part = AutoMovieArchetypeDrawerUnit.part(params);
    const pullSites = Array.from({ length: drawers }, (_, i) => `pull${i + 1}`);
    assertPartDetail(part, {
      ports: pullSites,
      state: open,
      label: `drawerUnit-${kind}`,
    });
    const fixture = openPartFixture({ unit: { part, detail: "high" } });
    try {
      const pitch = height / drawers;
      const reader = requireArchetypeFixture(
        fixture.compiler.parts.prepare("unit", {
          ports: pullSites,
          controls: Array.from({ length: drawers }, (_, i) => [
            `drawer${i + 1}`,
            `slide${i + 1}`,
          ]).flat(),
        }),
      );
      try {
        const restPose = requireArchetypeFixture(reader.pose({}));
        const openPose = requireArchetypeFixture(reader.pose(open));
        for (let i = 1; i <= drawers; ++i) {
          const stroke = i === 1 ? travel : i === drawers ? travel / 2 : 0;
          const restPull = restPose.ports[`pull${i}`]!.xyz;
          const openPull = openPose.ports[`pull${i}`]!.xyz;
          assertNear(openPull[1], (i - 0.5) * pitch, "pull height");
          assertNear(openPull[2] - restPull[2], stroke, "pull travel");
          assertNear(openPose.values[`slide${i}`]!, stroke / 2, "slide travel");
        }
      } finally {
        reader.close();
      }
    } finally {
      fixture.close();
    }
  });
