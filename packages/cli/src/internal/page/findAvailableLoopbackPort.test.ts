import assert from "node:assert/strict";
import * as net from "node:net";
import { describe, test } from "node:test";

import { findAvailableLoopbackPort } from "./findAvailableLoopbackPort";

describe("findAvailableLoopbackPort", () => {
  test("returns a released loopback port that a new server can bind", async () => {
    const port: number = await findAvailableLoopbackPort();
    assert.ok(port >= 1 && port <= 65_535);
    // The probe server is closed before resolving, so the port binds again.
    const server: net.Server = net.createServer();
    await new Promise<void>((resolve: () => void, reject: (error: Error) => void): void => {
      server.once("error", reject);
      server.listen(port, "127.0.0.1", resolve);
    });
    assert.equal((server.address() as net.AddressInfo).port, port);
    await new Promise<void>((resolve: () => void): void => {
      server.close((): void => resolve());
    });
  });
});
