import type { IAutoMovieMotionSlot, IAutoMovieSite } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitSlots } from "./admitSlots";

function site(id: string): IAutoMovieSite<string, string> {
  return {
    id,
    link: "root",
    affordance: { id, kind: "seat", extent: null, frame: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } } },
  };
}

function slot(overrides: Partial<IAutoMovieMotionSlot.ISlot<string>>): IAutoMovieMotionSlot.ISlot<string> {
  return { site: "seat", roles: ["seat"], capacity: 1, load: 0, ...overrides };
}

describe("admitSlots", (): void => {
  const sites: IAutoMovieSite<string, string>[] = [site("seat"), site("step")];

  test("admits one slot per site with a role, a whole positive capacity and a nonnegative load", (): void => {
    admitSlots([slot({}), slot({ site: "step", roles: ["foot", "stand"], capacity: 2, load: 0 })], sites);
  });

  test("refuses each broken rule, in order", (): void => {
    const cases: [IAutoMovieMotionSlot.ISlot<string>[], RegExp][] = [
      [[slot({ site: "roof" })], /names no site roof/],
      [[slot({}), slot({})], /seat has two slots/],
      [[slot({ roles: [] })], /admits no role/],
      [[slot({ capacity: 0 })], /positive whole capacity/],
      [[slot({ capacity: 1.5 })], /positive whole capacity/],
      [[slot({ load: -1 })], /load of at least zero/],
    ];
    for (const [slots, message] of cases) assert.throws((): void => admitSlots(slots, sites), message);
  });
});
