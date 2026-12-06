import type { IAutoMovieInteractionEvent } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { EVENT } from "./EVENT";
import { instants } from "./instants";
import { name } from "./name";

const hits = [
  { id: "3", time: 0.9, target: "ann", actor: "bo", object: null },
  { id: "1", time: 0.2, target: "ann", actor: null, object: "ball" },
  { id: "2", time: 0.5, target: "cy", actor: "bo", object: null },
  { id: "4", time: 0.4, target: "ann", actor: "cy", object: null },
] as unknown as IAutoMovieInteractionEvent[];
const self = { resolving: false, hits } as unknown as IHumanPerformanceState;

test("names no track for a name outside the hit tracks", () => {
  assert.equal(instants(self, "kick:ann"), undefined);
});

test("lists every hit on the subject as a hit instant in time order", () => {
  assert.deepEqual(instants(self, "hit:ann"), [
    { name: EVENT, time: 0.2 },
    { name: EVENT, time: 0.4 },
    { name: EVENT, time: 0.9 },
  ]);
});

test("keeps only the hits by the named striker or striking prop", () => {
  assert.deepEqual(instants(self, "hit:ann:bo"), [{ name: EVENT, time: 0.9 }]);
  assert.deepEqual(instants(self, "hit:ann:ball"), [{ name: EVENT, time: 0.2 }]);
  assert.deepEqual(instants(self, "hit:ann:nobody"), []);
});

test("reads the track a hit track's name writes (round trip)", () => {
  assert.deepEqual(instants(self, name({ on: "ann", by: "cy" } as never)), [{ name: EVENT, time: 0.4 }]);
  assert.equal(instants(self, name({ on: "cy" } as never))!.length, 1);
});
