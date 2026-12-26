import type { IAutoMovieResolvedBody, IAutoMovieRigMass } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawChain } from "../test/drawChain";
import { relateBodies } from "../test/relateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { weighBody } from "./weighBody";

const zero = TRIAL_ORIGIN.position;
const gravity = { x: 0, y: -10, z: 0 };

test.each([32, 64])("weighing %i links follows the root through massless joints once", (size) => {
  const chain = drawChain("arm", Array.from({ length: size - 1 }, () => ({ length: 1 })));
  const mass = (kg: number): IAutoMovieRigMass => ({
    mass: kg, moments: zero, products: zero, centre: zero,
  });
  const rig = {
    ...chain, links: chain.links.map((link, index) => ({
      ...link, mass: mass(index === 0 || index === size - 1 ? 1 : 0),
    })),
  };
  const { staging } = relateBodies({ bodies: [{ rig }], relations: [], end: 1 });
  const body = staging.bodies[0]!;
  let names = 0;
  let parents = 0;
  const watched: IAutoMovieResolvedBody = {
    ...body, rig: {
      ...body.rig,
      rig: { ...body.rig.rig, links: body.rig.rig.links.slice().reverse().map((link) => ({
        ...link, get id() { ++names; return link.id; },
      })) },
      links: body.rig.links.map((link) => ({
        ...link, get parent() { ++parents; return link.parent; },
      })),
    },
  };
  const links = body.rig.links.map((_, x) => ({
    ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 },
    velocity: zero, acceleration: zero, turning: zero, turningRate: zero,
  }));
  for (const split of [false, true, false]) {
    const parted = new Set(split ? [size / 2] : []);
    names = parents = 0;
    const found = weighBody(0, watched, { links, freedoms: [], value: () => 0, parted }, gravity);
    assert.ok(typeof found !== "string");
    assert.equal(found.mass, split ? 1 : 2);
    assert.equal(found.centre.x, split ? 0 : (size - 1) / 2);
    assert.equal(found.wrenches.length, size);
    assert.equal(found.wrenches.at(-1)!.force.y, 10);
    assert.equal(names, size);
    assert.ok(parents <= size);
  }
});
