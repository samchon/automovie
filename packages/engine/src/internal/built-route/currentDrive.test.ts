import type { IAutoMovieBuiltConnector, IAutoMovieConnectorState } from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { currentDrive } from "./currentDrive";

const connector = (extra: Partial<IAutoMovieBuiltConnector>): IAutoMovieBuiltConnector => ({ id: "c", kind: "passage", from: "a", to: "b", bidirectional: false, route: [], elements: [], ...extra });
const operation = (drive: IAutoMovieConnectorState["drive"]): IAutoMovieBuiltConnector["operation"] => ({ carriages: [], state: "on", states: [{ id: "off", carriages: [], drive: drive === "forward" ? "reverse" : "forward" }, { id: "on", carriages: [], drive }] });

test("reads the drive of the current state, not the first one", () => {
  assert.equal(currentDrive(connector({ operation: operation("reverse") })), "reverse");
  assert.equal(currentDrive(connector({ operation: operation("still") })), "still");
});

test("an unoperated connector or a missing state has no drive", () => {
  assert.equal(currentDrive(connector({})), null);
  assert.equal(currentDrive(connector({ operation: { carriages: [], states: [], state: "on" } })), null);
});
