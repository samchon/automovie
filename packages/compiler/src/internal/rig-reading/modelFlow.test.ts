import { nclose } from "@automovie/config";
import type { IAutoMovieRigLink, IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelFlow } from "./modelFlow";
import { pushOfLinks } from "./pushOfLinks";

const still = { x: 0, y: 0, z: 0, w: 1 };
/** A quarter turn about X, which lays the Y of a link along the Z of the model. */
const laid = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
const origin = { x: 0, y: 0, z: 0 };
const place = { position: origin, rotation: still };

const link = (id: string, ...solids: readonly IAutoMovieRigSolid[]): IAutoMovieRigLink => ({ id, mass: null, solids });
const plate: IAutoMovieRigSolid = { kind: "box", id: "plate", material: "wood", transform: place, halfExtents: { x: 0.3, y: 0.01, z: 0.2 } };
const knob: IAutoMovieRigSolid = { kind: "sphere", id: "knob", material: "wood", transform: place, radius: 0.05 };

/** The first link stands as the model does, and the second one is laid down in it. */
const tree = { frames: new Map([["board", place], ["leaf", { position: origin, rotation: laid }]]) };

describe("The push of a stream that a model measured", (): void => {
  test("is met by the whole body from the side at which it was measured", (): void => {
    for (const links of [[link("board", plate)], [link("board", plate, knob), link("leaf", plate)]])
      for (const out of [{ x: 0, y: 3, z: 0 }, { x: 0, y: 0, z: -1 }, { x: 0.6, y: 0.8, z: 0 }]) {
        const flowing = modelFlow({ drag: { coefficient: 1.6, area: 0.25, out } }, links, tree);
        const length: number = Math.sqrt(out.x ** 2 + out.y ** 2 + out.z ** 2);
        const unit = { x: out.x / length, y: out.y / length, z: out.z / length };
        const push: number = flowing.reduce((sum, one) => sum + pushOfLinks([one], tree, unit, one.flow!), 0);
        assert.ok(nclose(push, 0.4, 1e-9), `${push} from ${JSON.stringify(out)}`);
        // From behind it is what the body has without a measurement.
        const behind = { x: -unit.x, y: -unit.y, z: -unit.z };
        const back: number = flowing.reduce((sum, one) => sum + pushOfLinks([one], tree, behind, one.flow!), 0);
        assert.ok(nclose(back, pushOfLinks(links, tree, behind, null), 1e-9));
      }
  });

  test("is left out where no side is named, and where the round parts alone take more", (): void => {
    const links = [link("board", plate, { ...knob, radius: 1 })];
    assert.equal(modelFlow({ drag: { coefficient: 1, area: 0.1 } }, links, tree), links);
    assert.equal(modelFlow({ drag: { coefficient: 1, area: 0.1, out: { x: 0, y: 1, z: 0 } } }, links, tree), links);
    assert.equal(modelFlow({ drag: null }, links, tree), links);
  });
});
