import type { IAutoMovieResolvedBody, IAutoMovieResolvedLink, IAutoMovieRig, IAutoMovieRigLink, IAutoMovieRigMass, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawChain } from "../test/drawChain";
import { relateBodies } from "../test/relateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import type { IMovingFrame } from "./IMovingFrame";
import type { IWeighedBody } from "./IWeighedBody";
import { weighBody } from "./weighBody";

const zero: IAutoMovieVector3 = TRIAL_ORIGIN.position;
const gravity: IAutoMovieVector3 = { x: 0, y: -10, z: 0 };

test.each([32, 64])("weighing %i links follows the root through massless joints once", (size: number): void => {
  const chain: IAutoMovieRig = drawChain("arm", Array.from({ length: size - 1 }, (): drawChain.IJoint => ({ length: 1 })));
  function mass(kg: number): IAutoMovieRigMass {
    return {
      mass: kg, moments: zero, products: zero, centre: zero,
    };
  }
  const rig: IAutoMovieRig = {
    ...chain, links: chain.links.map((link: IAutoMovieRigLink, index: number): IAutoMovieRigLink => ({
      ...link, mass: mass(index === 0 || index === size - 1 ? 1 : 0),
    })),
  };
  const { staging }: ReturnType<typeof relateBodies> = relateBodies({ bodies: [{ rig }], relations: [], end: 1 });
  const body: IAutoMovieResolvedBody = staging.bodies[0]!;
  let names: number = 0;
  let parents: number = 0;
  const watched: IAutoMovieResolvedBody = {
    ...body, rig: {
      ...body.rig,
      rig: { ...body.rig.rig, links: body.rig.rig.links.slice().reverse().map((link: IAutoMovieRigLink): IAutoMovieRigLink => ({
        ...link, get id(): string { ++names; return link.id; },
      })) },
      links: body.rig.links.map((link: IAutoMovieResolvedLink): IAutoMovieResolvedLink => ({
        ...link, get parent(): number { ++parents; return link.parent; },
      })),
    },
  };
  const links: readonly IMovingFrame[] = body.rig.links.map((_: IAutoMovieResolvedLink, x: number): IMovingFrame => ({
    ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 },
    velocity: zero, acceleration: zero, turning: zero, turningRate: zero,
  }));
  for (const split of [false, true, false]) {
    const parted: ReadonlySet<number> = new Set(split ? [size / 2] : []);
    names = parents = 0;
    const found: IWeighedBody | string = weighBody(0, watched, { links, freedoms: [], value: (): number => 0, parted }, gravity);
    assert.ok(typeof found !== "string");
    assert.equal(found.mass, split ? 1 : 2);
    assert.equal(found.centre.x, split ? 0 : (size - 1) / 2);
    assert.equal(found.wrenches.length, size);
    assert.equal(found.wrenches.at(-1)!.force.y, 10);
    assert.equal(names, size);
    assert.ok(parents <= size);
  }
});
