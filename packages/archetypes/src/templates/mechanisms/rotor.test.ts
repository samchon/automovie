import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeRotor } from "./AutoMovieArchetypeRotor";

const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const mount = { frame, accepts: "both" } as const;

test("a rotor keeps the contacts of three unrelated fillings", () => {
  for (const [name, shape, kg] of [
    ["waterWheel", { type: "box", width: 0.05, height: 0.1, depth: 0.12 }, 0.5],
    ["fan", { type: "sphere", radius: 0.03 }, 0.35],
    ["roulette", { type: "tube", stations: [{ y: 0, outer: 0.03 }, { y: 0.1, outer: 0.02 }] }, 0.2],
  ] as const) {
    const filling = AutoMovieArchetypePart.leaf({
      element: { shape, material: "wood", weight: { type: "measured", kg } },
      ports: { root: mount },
      sites: { [name]: { frame, surface: { type: "point" } } },
    });
    const slot = {
      part: filling, demand: { mount: "root" }, at: AutoMovieArchetypePart.ref("base", "socket"),
      publish: { sites: { touch: name } },
    };
    const part = AutoMovieArchetypeRotor.part({
      base: "base", body: AutoMovieArchetypePart.frame({ socket: mount }),
      hub: { part: AutoMovieArchetypePart.frame({ root: mount, outside: mount }), at: slot.at, demand: slot.demand },
      members: { blade: { part: filling, demand: slot.demand, socket: "outside", publish: slot.publish } },
    });
    readPart(part, (product) => {
      assert.equal(product.weigh().mass, kg);
      assert.ok(product.sites().includes("touch"), name);
      assert.equal(product.follows("hub", "hub", 720), 720);
    });
  }
});

test("a rotor member with its own hinge turns with the hub and flaps alone", () => {
  const blade = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.02, depth: 0.04 },
      material: "wood", weight: { type: "measured", kg: 0.5 },
    },
    ports: {
      root: { frame, accepts: "base" },
      tip: { frame: { ...frame, xyz: [0.1, 0, 0] }, accepts: "both" },
    },
  });
  const hub = AutoMovieArchetypePart.frame({
    mount: { frame, accepts: "base" },
    hingeSeat: { frame: { ...frame, xyz: [0.2, 0, 0] }, accepts: "support" },
    fixedSeat: { frame: { ...frame, xyz: [0.2, 0.05, 0] }, accepts: "support" },
  });
  const part = AutoMovieArchetypeRotor.part({
    base: "body",
    body: AutoMovieArchetypePart.frame({ socket: { frame, accepts: "support" } }),
    hub: { part: hub, at: AutoMovieArchetypePart.ref("body", "socket"), demand: { mount: "mount" } },
    members: {
      hingeBlade: {
        part: blade, demand: { mount: "root" }, socket: "hingeSeat",
        joint: { type: "hinge", range: [0, 15] },
        publish: { ports: { hingeTip: "tip" } },
      },
      fixedBlade: {
        part: blade, demand: { mount: "root" }, socket: "fixedSeat",
        publish: { ports: { fixedTip: "tip" } },
      },
    },
  });
  readPart(part, (r) => {
    r.stands("hingeTip", [0.3, 0, 0]);
    r.stands("fixedTip", [0.3, 0.05, 0]);
    const flap = 10 * Math.PI / 180;
    const local = [0.2 + 0.1 * Math.cos(flap), 0, -0.1 * Math.sin(flap)] as const;
    assertTriple(r.port("hingeTip", { hingeBlade: 10 }).at, local, "member flaps alone");
    assertTriple(r.port("fixedTip", { hingeBlade: 10 }).at, [0.3, 0.05, 0], "other member stays");

    const quarter = 90 * Math.PI / 180;
    assertTriple(
      r.port("fixedTip", { hub: 90 }).at,
      [0, 0.05, -0.3],
      "fixed member turns with the hub",
    );
    assertTriple(
      r.port("hingeTip", { hub: 90 }).at,
      [0.3 * Math.cos(quarter), 0, -0.3 * Math.sin(quarter)],
      "hinged member turns with the hub",
    );
    assertTriple(
      r.port("hingeTip", { hub: 90, hingeBlade: 10 }).at,
      [local[0] * Math.cos(quarter) + local[2] * Math.sin(quarter), 0, -local[0] * Math.sin(quarter) + local[2] * Math.cos(quarter)],
      "hinged member flaps after the hub turned",
    );
    r.omits("fixedBlade");
    assertNear(r.port("hingeTip", { hub: 0, hingeBlade: 0 }).at[0], 0.3, "rest tip");
  });
});
