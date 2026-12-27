import type { IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeDoor } from "./AutoMovieArchetypeDoor";

for (const params of [
  {
    kind: "hinged", hinge: "right", hardware: "lever", width: 0.81, swing: 100, latchTurn: 60,
    deadbolt: { rise: 0.08, cylinderDiameter: 0.022, cylinderProjection: 0.008, thumbturnLength: 0.045, turn: 90 },
  },
  { kind: "sliding", hinge: "left", width: 1.2 },
  { kind: "sliding", hinge: "right", width: 1.2 },
] as const)
  test(`high detail follows a ${params.kind} leaf through its travel` +
    (params.kind === "sliding" && params.hinge === "right" ? " to the right" : ""), () => {
    const create = AutoMovieArchetypeDoor.create;
    const low = create({ ...params, detail: "low" }, 31);
    const high = create({ ...params, detail: "high" }, 31);
    assert.deepEqual(create(params, 31), low);
    const { model, affordance } = prepareArchetype(high);
    const joint = params.kind === "hinged" ? "hinge" : "slide";
    const travel = affordance(joint).travel!;
    const states: IAutoMovieModelReader.IState[] = [];
    for (const fraction of [0.5, 1]) {
      if (params.kind === "hinged") {
        states.push({ deadboltThumbturn: [fraction * params.deadbolt.turn] });
        states.push({ latch: [fraction * params.latchTurn] });
        states.push({ latch: [params.latchTurn], hinge: [fraction * travel] });
      } else states.push({ slide: [fraction * travel] });
    }
    const { drawn } = assertArchetypeDetail(low, high, states);
    const jambs = params.kind === "hinged"
      ? ["jamb-left", "jamb-right"]
      : [`jamb-${params.hinge}`, "jamb-pocket-front", "jamb-pocket-back"];
    assert.deepEqual([...drawn].filter((id) => id.startsWith("jamb-")).sort(), jambs.sort());
    for (const id of ["head", "leaf"]) assert.ok(drawn.has(id), id);
    const hardware = params.kind === "hinged"
      ? ["deadbolt-rose", "deadbolt-cylinder", "pull-stem", "push-stem"]
      : ["pull-bar", "push-bar"];
    for (const id of hardware) assert.ok(drawn.has(id), id);
    const leaf = model.parts.find(({ id }) => id === "leaf")!;
    assert.ok(leaf.geometry.type === "mesh");
    const p = leaf.geometry.mesh.positions;
    const depth = model.dimensions.thickness!;
    const levels = new Set<number>();
    for (let i = 2; i < p.length; i += 3) levels.add(Math.round(100 * p[i]! / depth));
    // The raised field is below each stile and above the bottom of the recess.
    for (const z of [24, 44, 50]) assert.ok(levels.has(z) && levels.has(-z));
    let span = 0;
    let height = 0;
    for (let i = 0; i < p.length; i += 3) {
      span = Math.max(span, 2 * p[i]!);
      height = Math.max(height, 2 * p[i + 1]!);
    }
    assert.ok(Math.abs(span - params.width) <= 1e-12);
    assert.ok(Math.abs(height - model.dimensions.height!) <= 1e-12);
  });
