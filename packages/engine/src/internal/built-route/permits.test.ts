import type { IAutoMovieBuiltConnector, IAutoMovieConnectorState } from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { permits } from "./permits";

const connector = (extra: Partial<IAutoMovieBuiltConnector>): IAutoMovieBuiltConnector => ({ id: "c", kind: "passage", from: "a", to: "b", bidirectional: false, route: [], elements: [], ...extra });
const operation = (drive: IAutoMovieConnectorState["drive"]): IAutoMovieBuiltConnector["operation"] => ({ carriages: [], state: "on", states: [{ id: "off", carriages: [], drive: drive === "forward" ? "reverse" : "forward" }, { id: "on", carriages: [], drive }] });

test("a driven connector carries only its way, whatever bidirectional says", () => {
  assert.equal(permits(connector({ bidirectional: true, operation: operation("forward") }), 0, 1), true);
  assert.equal(permits(connector({ bidirectional: true, operation: operation("forward") }), 1, 0), false);
  assert.equal(permits(connector({ bidirectional: true, operation: operation("reverse") }), 0, 1), false);
  assert.equal(permits(connector({ bidirectional: true, operation: operation("reverse") }), 1, 0), true);
});

test("an undriven connector goes forward, and back only when bidirectional", () => {
  for (const extra of [{}, { operation: operation("still") }]) {
    assert.equal(permits(connector(extra), 0, 1), true);
    assert.equal(permits(connector(extra), 1, 0), false);
    assert.equal(permits(connector({ ...extra, bidirectional: true }), 1, 0), true);
  }
});
