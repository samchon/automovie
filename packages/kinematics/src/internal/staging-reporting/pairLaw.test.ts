import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { playStated } from "../test/playStated";
import type { ISolidUnit } from "./ISolidUnit";
import { pairLaw } from "./pairLaw";

/** A body of one box. */
const rigOf = (id: string): IAutoMovieRig => ({
  type: "rig", id, materials: [{ id: "steel" }], sites: [],
  links: [{
    id: "root", mass: null,
    solids: [{
      kind: "box", id: "box", material: "steel", halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
  }],
});

test("a touch alone states no distance where neither the staging nor a rig does", (): void => {
  const { staging } = playStated({
    end: 1, clearance: null, statements: [],
    bodies: [{ id: "a", rig: rigOf("a") }, { id: "b", rig: rigOf("b"), place: [0.5, 0, 0] }],
  });
  const [one, other] = staging.bodies.map(({ rig }, body): ISolidUnit => ({ body, link: 0, numbers: [0], solids: rig.rig.links[0]!.solids }));
  const law = pairLaw({
    staging, second: 0.5, rigs: [[], []], drawn: [[], []], meetings: [],
    touches: [{
      by: "relation", a: [{ body: 0, link: 0 }], b: [{ body: 1, link: 0 }], depth: 0.01,
      interval: { start: 0, end: 1 }, core: { start: 0, end: 1 },
    }],
  }, one!, other!);
  assert.equal(law, "clearance");
});
