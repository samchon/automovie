import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IPropDemand } from "./IPropDemand";
import { bindDisplaySite } from "./bindDisplaySite";

test("binds each prop site once while keeping dynamic material reads live", async () => {
  const bound: string[] = [];
  const prop: IAutoMovieMotionHumanProp = {
    subject: "bar",
    frame: { position: { x: 5, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: { handle: { point: { x: 0, y: 1, z: 0 }, normal: { x: 0, y: 1, z: 0 } } },
    point(id) {
      bound.push(id);
      return (time) => ({ point: { x: 10 + time, y: 2, z: 3 }, normal: { x: 0, y: 1, z: 0 } });
    },
  };
  const { state } = await standingPerformanceState([prop]);
  const demand: IPropDemand = {
    state: state.props[0]!, siteIds: [], sites: [], frame: false, travel: false,
  };
  assert.equal(bindDisplaySite(demand, "missing"), -1);
  assert.equal(bindDisplaySite(demand, "handle"), 0);
  assert.equal(bindDisplaySite(demand, "handle"), 0);
  assert.deepEqual(bound, ["handle"]);
  assert.deepEqual(demand.siteIds, ["handle"]);
  assert.equal(demand.sites.length, 1);
  const reader = demand.sites[0]!;
  assert.equal(reader.needsTravel, true);
  for (const [time, x] of [[2, 12], [0, 10], [2, 12]] as const) {
    const actual = reader.early(time, prop.frame, undefined);
    assert.deepEqual(actual?.frame.position, { x, y: 2, z: 3 });
    assert.deepEqual(actual?.geometry, {
      type: "normal",
      point: { x, y: 2, z: 3 },
      normal: { x: 0, y: 1, z: 0 },
    });
  }
});
