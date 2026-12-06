import type { IAutoMovieBuiltConnector } from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { open } from "./open";

const connector = (extra: Partial<IAutoMovieBuiltConnector>): IAutoMovieBuiltConnector => ({ id: "c", kind: "passage", from: "a", to: "b", bidirectional: false, route: [], elements: [], ...extra });

test("a connector with no opening time is always open", () => {
  assert.equal(open(connector({}), -1e9), true);
});

test("a timed connector opens at its time, not before", () => {
  assert.equal(open(connector({ availableFrom: 4 }), 3.999), false);
  assert.equal(open(connector({ availableFrom: 4 }), 4), true);
});
