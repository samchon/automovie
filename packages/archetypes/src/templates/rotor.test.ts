import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../internal/test/archetypes/readPart";
import { AutoMovieArchetypePart as A } from "../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeRotor as Rotor } from "./AutoMovieArchetypeRotor";

test("three unrelated fillings keep their own contacts", () => {
  const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const mount = { frame, accepts: "both" } as const;
  for (const [name, shape, kg] of [
    ["waterWheel", { type: "box", width: 0.05, height: 0.1, depth: 0.12 }, 0.5],
    ["fan", { type: "sphere", radius: 0.03 }, 0.35],
    ["roulette", { type: "tube", stations: [{ y: 0, outer: 0.03 }, { y: 0.1, outer: 0.02 }] }, 0.2],
  ] as const) {
    const filling = A.leaf({
      element: { shape, material: "wood", weight: { type: "measured", kg } },
      ports: { root: mount },
      sites: { [name]: { frame, surface: { type: "point" } } },
    });
    const slot = {
      part: filling, demand: { mount: "root" }, at: A.ref("base", "socket"),
      publish: { sites: { touch: name } },
    };
    const part = Rotor.part({
      base: "base", body: A.frame({ socket: mount }),
      hub: { part: A.frame({ root: mount, outside: mount }), at: slot.at, demand: slot.demand },
      members: { blade: { part: filling, demand: slot.demand, socket: "outside", publish: slot.publish } },
    });
    readPart(part, (product) => {
      assert.equal(product.weigh().mass, kg);
      assert.ok(product.sites().includes("touch"), name);
      assert.equal(product.follows("hub", "hub", 720), 720);
    });
  }
});
