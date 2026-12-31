import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeDiscus } from "./AutoMovieArchetypeDiscus";
import { AutoMovieArchetypeHammerThrow } from "./AutoMovieArchetypeHammerThrow";
import { AutoMovieArchetypeJavelin } from "./AutoMovieArchetypeJavelin";
import { AutoMovieArchetypeRelayBaton } from "./AutoMovieArchetypeRelayBaton";
import { AutoMovieArchetypeShot } from "./AutoMovieArchetypeShot";
import { AutoMovieArchetypeVaultingPole } from "./AutoMovieArchetypeVaultingPole";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("discus keeps revolve body drawing and octagonal face-touching rim", () => {
  const part = AutoMovieArchetypeDiscus.part();
  const disc = part.uses.disc;
  const rim = part.uses.rim;
  assert.ok(disc && typeof disc.part === "object" && disc.part.type === "leaf");
  assert.equal(disc.part.drawing?.type, "revolve");
  assert.ok(rim && typeof rim.part === "object" && rim.part.type === "leaf");
  assert.equal(rim.part.element.shape.type, "ring");
});

test("throwing hammer places grip site at the handle top and attaches default finishes", () => {
  const part = AutoMovieArchetypeHammerThrow.part();
  const head = part.uses.head;
  const handle = part.uses.handle;
  assert.ok(head && typeof head.part === "object" && head.part.type === "leaf" && head.part.drawing?.type === "finish");
  assert.ok(handle && typeof handle.part === "object" && handle.part.type === "leaf" && handle.part.drawing?.type === "finish");

  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  const grip = product.ports?.grip;
  assert.ok(grip !== undefined && grip.xyz[1] > 1.2, "hammer grip must sit at the top handle");
});

test("javelin splits mass across head, shaft and tail with drawn-only wound cord", () => {
  const part = AutoMovieArchetypeJavelin.part();
  assert.deepEqual(Object.keys(part.uses).sort(), ["cord", "frame", "head", "shaft", "tail"]);
  const cord = part.uses.cord;
  assert.ok(cord && typeof cord.part === "object" && cord.part.type === "leaf");
  assert.equal(cord.part.element.weight.type, "drawing");
  assert.equal(cord.part.drawing?.type, "finish");

  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
});

test("shot and relay baton attach default finish drawings", () => {
  const shot = AutoMovieArchetypeShot.part();
  const ball = shot.uses.ball;
  assert.ok(ball && typeof ball.part === "object" && ball.part.type === "leaf" && ball.part.drawing?.type === "finish");

  const baton = AutoMovieArchetypeRelayBaton.part();
  const tube = baton.uses.tube;
  assert.ok(tube && typeof tube.part === "object" && tube.part.type === "leaf" && tube.part.drawing?.type === "finish");
});

test("vaulting pole uses round grip sleeve finish, omits base site and refuses zero links", () => {
  const part = AutoMovieArchetypeVaultingPole.part();
  const rod = part.uses.rod;
  assert.ok(rod && typeof rod.part === "object" && rod.part.type === "leaf" && rod.part.drawing?.type === "finish");
  assert.ok(!("base" in (part.sites ?? {})));

  const invalid = readPartProducts(compiler, AutoMovieArchetypeVaultingPole.part({ links: 0 }));
  assert.ok(invalid.errors.length > 0, "links below 1 must report a finding");
});
