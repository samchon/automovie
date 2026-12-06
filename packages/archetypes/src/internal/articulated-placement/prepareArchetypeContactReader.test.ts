import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import { prepareArchetypeContactReader } from "./prepareArchetypeContactReader";
import { prepareArticulationArchetype } from "./prepareArticulationArchetype";

const CRANK: IAutoMovieAffordance = {
  id: "crank",
  kind: "crank",
  frame: AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 }),
  extent: null,
  travel: 180,
};
/** A pedal 2 m out and 1 m up on the crank. */
const PEDAL: IAutoMovieAffordance = {
  id: "pedal",
  kind: "pedal",
  frame: AutoMovieArchetypeFrame.upright({ x: 2, y: 1, z: 0 }),
  extent: null,
  travel: 0.5,
  rides: "crank",
};
/** A fixed post a line runs to. */
const POST: IAutoMovieAffordance = {
  id: "post",
  kind: "surface",
  frame: AutoMovieArchetypeFrame.upright({ x: 0, y: 3, z: 0 }),
  extent: null,
};
const CONTACTS: readonly IAutoMovieAffordance[] = [CRANK, PEDAL, POST];
const PROJECT = prepareArticulationArchetype("sample", { parts: [], affordances: [...CONTACTS] });

function line(overhang?: number): AutoMovieArchetypeSpan.ISpan {
  return {
    id: "line",
    from: { type: "affordance", affordance: "post" },
    to: overhang === undefined ? { type: "affordance", affordance: "pedal" } : { type: "affordance", affordance: "pedal", overhang },
    radius: 0.005,
    length: null,
  };
}

describe("prepareArchetypeContactReader", (): void => {
  test("reads a contact at any travels with its own semantics and the posed frame", (): void => {
    const read = prepareArchetypeContactReader([], CONTACTS, new Map(), PROJECT)!;
    // The crank turns about +Y: (2, 1, 0) at 90 degrees is (0, 1, -2). Revisiting 90 shows no stale pose.
    for (const crank of [90, 10, 0, 90]) {
      const pedal = read("pedal", { crank })!;
      const radians: number = (crank * Math.PI) / 180;
      const { x, y, z } = pedal.frame.translation;
      assert.ok(Math.hypot(x - 2 * Math.cos(radians), y - 1, z + 2 * Math.sin(radians)) <= 1e-12);
      assert.deepEqual({ ...pedal, frame: PEDAL.frame }, PEDAL);
    }
    assert.equal(read("absent", {}), undefined);
  });

  test("gives no reader when a span is fixed to a part", (): void => {
    const span: AutoMovieArchetypeSpan.ISpan = {
      ...line(),
      to: { type: "part", part: "frame", at: { x: 0, y: 0, z: 0 } },
    };
    assert.equal(prepareArchetypeContactReader([span], CONTACTS, new Map(), PROJECT), undefined);
  });

  test("withholds a held span grip and reads the rest", (): void => {
    const read = prepareArchetypeContactReader([line(0.1)], CONTACTS, new Map(), PROJECT)!;
    assert.equal(read("pedal", {}), undefined);
    assert.deepEqual(read("post", {}), POST);
  });

  test("reads only while every span anchor stays where the admitted travels put it", (): void => {
    const read = prepareArchetypeContactReader([line()], CONTACTS, new Map([["crank", 90]]), PROJECT)!;
    assert.ok(read("post", { crank: 90 }));
    // Turning the crank away moves the pedal anchor off its admitted frame.
    assert.equal(read("post", { crank: 0 }), undefined);
    assert.equal(read("post", {}), undefined);
  });
});
