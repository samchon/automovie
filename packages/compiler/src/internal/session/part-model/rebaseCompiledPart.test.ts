import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { cubeModel } from "../../test/saloonRooms";
import { rebaseCompiledPart } from "./rebaseCompiledPart";

function seatWithName(kind: "port" | "site"): IAutoMoviePartLeaf {
  const { part } = cubeModel("seat", 2).root;
  assert.equal(part.type, "leaf");
  return {
    ...part,
    ports: { ...part.ports, [kind === "port" ? "__proto__" : "handle"]: part.ports.back! },
    sites: {
      [kind === "site" ? "__proto__" : "seat"]: {
        frame: { xyz: [0, 1, 0], xyzw: [0, 0, 0, 1] },
        surface: { type: "rectangle", width: 1, depth: 1 },
      },
    },
  };
}

test.each(["port", "site"] as const)("keeps a literal __proto__ %s when mounting away from the origin", (kind) => {
  const made = AutoMovieGeometryModel.assemblePart({ id: "seat", root: { part: seatWithName(kind) } });
  assert.ok(made.success, JSON.stringify(made.success ? [] : made.errors));
  const mounted = rebaseCompiledPart(made.value, made.value.ports.side!);
  const rows = kind === "port" ? mounted.ports : mounted.sites;
  assert.equal(Object.getPrototypeOf(rows), Object.prototype);
  assert.ok(Object.hasOwn(rows, "__proto__"));
  assert.deepEqual(rows["__proto__"]!.restFrame.translation, {
    x: 0, y: kind === "port" ? 0 : 1, z: kind === "port" ? 2 : 1,
  });
});

test.each(["port", "site"] as const)("locates a mounted seat with a literal __proto__ %s in its room", (kind) => {
  using compiler = new AutoMovieCompiler();
  const seat = seatWithName(kind);
  const environment = compiler.environment.compile({
    type: "environment", id: "room",
    entries: [{
      id: "bench", type: "place", place: { offset: { x: 4, y: 0, z: 0 } },
      content: { type: "object", model: { part: seat, slot: { demand: { mount: "side" } } } },
    }],
  });
  assert.ok(environment.success, JSON.stringify(environment.success ? [] : environment.errors));
  const anchor = compiler.environment.anchor({
    environment: environment.value, path: ["bench", kind === "site" ? "__proto__" : "seat"],
  });
  assert.ok(anchor.success, JSON.stringify(anchor.success ? [] : anchor.errors));
  assert.deepEqual(anchor.value.frame.position, { x: 4, y: 1, z: 1 });
});
