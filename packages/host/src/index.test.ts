import assert from "node:assert/strict";
import { test } from "vitest";

import * as host from "./index";

test("exposes typed production operations independently of command dispatch", (): void => {
  assert.equal("run" in host, false);
  assert.equal("AutoMovieHostCommand" in host, false);
  assert.equal(typeof host.AutoMovieHostCapture.capture, "function");
  assert.equal(typeof host.AutoMovieHostCaptureSession.open, "function");
  assert.equal(typeof host.AutoMovieHostRender.render, "function");
  assert.deepEqual(host.AutoMovieHostCandidate.rate([]), []);
});
