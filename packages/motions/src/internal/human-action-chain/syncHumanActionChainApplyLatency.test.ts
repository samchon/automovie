import type { IAutoMovieComposition } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { syncHumanActionChainApplyLatency } from "./syncHumanActionChainApplyLatency";

function intent(capability: string, parameters?: Record<string, unknown>): IAutoMovieComposition {
  return {
    type: "intent",
    intent: { subject: "ana", capability, ...(parameters === undefined ? {} : { parameters }) },
  };
}

test("gives an intent the sync's latency and keeps its other parameters", () => {
  const node: IAutoMovieComposition = intent("HumanWave", { hand: "right" });
  assert.deepEqual(syncHumanActionChainApplyLatency(node, { latency: "reaction" }), intent("HumanWave", {
    hand: "right",
    latency: "reaction",
  }));
  // The written node is a copy; the authored one keeps its parameters.
  assert.deepEqual(node, intent("HumanWave", { hand: "right" }));
});

test("gives a parallel only its leading part the latency", () => {
  const second: IAutoMovieComposition = intent("HumanNod");
  const node: IAutoMovieComposition = {
    type: "parallel",
    parts: [intent("HumanWave"), second],
  };
  const synced: IAutoMovieComposition = syncHumanActionChainApplyLatency(node, {
    latency: "reaction",
  });
  assert.deepEqual(synced, {
    type: "parallel",
    parts: [intent("HumanWave", { latency: "reaction" }), second],
  });
  assert.equal(synced.type === "parallel" ? synced.parts[1] : undefined, second);
});

test("leaves a sequence as it was authored", () => {
  const node: IAutoMovieComposition = {
    type: "sequence",
    parts: [intent("HumanWave"), intent("HumanNod")],
  };
  assert.equal(syncHumanActionChainApplyLatency(node, { latency: "reaction" }), node);
});
