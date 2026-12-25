import type { IAutoMoviePreparationHost } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { tellWork } from "./tellWork";

describe("Work on a staging that a host prepares", (): void => {
  const listen = () => {
    const heard: IAutoMoviePreparationHost.IEvent[] = [];
    return { heard, host: { __automovieMotionProgress: (event: IAutoMoviePreparationHost.IEvent): void => void heard.push(event) } };
  };
  const address = { path: ["dig", "swing"], passes: [2] };

  test("its begin is told without a time and its end with one, also when it fails", (): void => {
    const { heard, host } = listen();
    assert.equal(tellWork("yard", "pose", address, () => 7, host), 7);
    assert.throws(() => tellWork("yard", "compile", null, () => { throw new Error("broken"); }, host), /broken/u);
    assert.deepEqual(
      heard.map((event) => event.type === "statement" && [event.part, event.address, event.milliseconds === undefined]),
      [["pose", address, true], ["pose", address, false], ["compile", null, true], ["compile", null, false]],
    );
    assert.ok(heard.every((event) => event.type === "statement" && (event.milliseconds ?? 0) >= 0));
  });

  test("the work is the same when nobody listens", (): void => {
    assert.equal(tellWork("yard", "pose", null, () => 7, {}), 7);
  });
});
