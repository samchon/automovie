import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureClearance } from "../edge-passing/measureClearance";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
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

/** How often two blocks of one rig come too near whose centres stand over each other at `height`, metres. */
const countBreaches = (height: number): number => {
  const box = (id: string) => ({ id, mass: null, solids: rigOf(id).links[0]!.solids.map((one) => ({ ...one, id: `${id}Box` })) });
  const rig: IAutoMovieRig = {
    ...rigOf("stack"), links: [{ id: "root", mass: null, solids: [] }, box("block"), box("pad")],
    joints: ["block", "pad"].map((child) => ({
      id: child, parent: "root", child, frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "up", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 1 }, rest: child === "pad" ? height : 0 }] },
    })),
    relations: [{ type: "apart", id: "kept", a: ["block"], b: ["pad"], gap: 0, tolerance: 0.001 }],
  };
  let count: number = 0;
  withTimed({
    ...TRIAL_SETTING, id: "stands", end: atMoment("end"), clearance: null, bodies: [placeBody("stack", rig, {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  }, (timed): void => {
    const { measured } = measureClearance(timed, acceptStaged(layBase(timed)), null, null).value!;
    count = measured.filter(({ clearance }) => clearance.answer === "below").length;
  });
  return count;
};

test("a relation of a rig is missed only beyond the whole tolerance that it declares", (): void => {
  assert.equal(countBreaches(0.2 - 0.0007), 0);
  assert.equal(countBreaches(0.2 - 0.0012), 1);
});

test("a later meeting overrides the same pair even when its two sides are reversed", () => {
  const { staging } = playStated({
    end: 1, clearance: null, statements: [],
    bodies: [{ id: "a", rig: rigOf("a") }, { id: "b", rig: rigOf("b"), place: [0.5, 0, 0] }],
  });
  const [one, other] = staging.bodies.map(({ rig }, body): ISolidUnit => ({
    body, link: 0, numbers: [0], solids: rig.rig.links[0]!.solids,
  }));
  const set = (body: number) => ({
    carried: false, parts: [{ body, links: Int32Array.of(0), solids: new Int32Array() }],
  });
  for (const last of ["pass", "solid"] as const) {
    const pass = { type: "pass" } as const;
    const solid = { type: "solid" } as const;
    const laws = last === "solid" ? [pass, solid] : [solid, pass];
    const meetings = laws.map((law, statement) => ({
      statement, law, interval: { start: 0, end: 1 },
      a: set(statement), b: set(1 - statement),
      bodiesA: new Set([statement]), bodiesB: new Set([1 - statement]),
    }));
    const law = pairLaw({
      staging, second: 0.5, rigs: [[], []], drawn: [[], []], meetings, touches: [],
    }, one!, other!);
    if (last === "pass") assert.equal(law, null);
    else {
      assert.ok(law && typeof law !== "string");
      assert.equal(law.type, "solid");
      assert.equal(law.statement, 1);
    }
  }
});

test("ranked meetings of one pair resolve in any order, and unlike sides that give way resolve to both", (): void => {
  const { staging } = playStated({
    end: 1, clearance: null, statements: [],
    bodies: [{ id: "a", rig: rigOf("a") }, { id: "b", rig: rigOf("b"), place: [0.5, 0, 0] }],
  });
  const [one, other] = staging.bodies.map(({ rig }, body): ISolidUnit => ({
    body, link: 0, numbers: [0], solids: rig.rig.links[0]!.solids,
  }));
  const set = (body: number) => ({
    carried: false, parts: [{ body, links: Int32Array.of(0), solids: new Int32Array() }],
  });
  type Stated = Parameters<typeof pairLaw>[0]["meetings"][number];
  const meeting = (statement: number, law: Stated["law"], rank?: number, turned: boolean = false): Stated => {
    const sides = turned ? [1, 0] as const : [0, 1] as const;
    return {
      statement, law, ...(rank !== undefined && { rank }), interval: { start: 0, end: 1 },
      a: set(sides[0]), b: set(sides[1]), bodiesA: new Set([sides[0]]), bodiesB: new Set([sides[1]]),
    };
  };
  const read = (...meetings: readonly Stated[]) => {
    const law = pairLaw({ staging, second: 0.5, rigs: [[], []], drawn: [[], []], meetings, touches: [] }, one!, other!);
    assert.ok(law && typeof law !== "string");
    return law;
  };
  const near: Stated = meeting(0, { type: "clear", margin: 0.1, yields: "a" }, 1);
  // A stated rank counts over a later statement without one.
  for (const order of [[near, meeting(1, { type: "solid" })], [meeting(1, { type: "solid" }), near]])
    assert.equal(read(...order).statement, 0);
  // Of one rank the greater distance counts, and as both let the same side give way, that one does.
  const far: Stated = meeting(1, { type: "clear", margin: 0.2, yields: "b" }, 1, true);
  for (const order of [[near, far], [far, near]]) {
    const law = read(...order);
    assert.deepEqual([law.statement, law.gap, law.yields], [1, 0.2, "a"]);
  }
  // One lets its first side give way and the other its second one, so neither side is chosen.
  const unlike: Stated = meeting(1, { type: "clear", margin: 0.2, yields: "a" }, 1, true);
  for (const order of [[near, unlike], [unlike, near]]) assert.equal(read(...order).yields, "both");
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
