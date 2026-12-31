import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeContact } from "../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeVesselHull } from "./AutoMovieArchetypeVesselHull";

const port = (x: number, y: number, z: number, accepts: "base" | "support" | "both" = "both") => ({
  frame: { type: "turns" as const, xyz: [x, y, z] as const, turns: [] },
  accepts,
});

function leaf(kg: number, extras: {
  ports?: Parameters<typeof AutoMovieArchetypePart.leaf>[0]["ports"];
  sites?: Parameters<typeof AutoMovieArchetypePart.leaf>[0]["sites"];
} = {}) {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
      material: "wood",
      color: "#8a6d4b",
      roughness: 0.7,
      weight: { type: "measured", kg },
    },
    ports: extras.ports ?? { base: port(0, 0, 0, "base") },
    ...(extras.sites === undefined ? {} : { sites: extras.sites }),
  });
}

function hull() {
  return leaf(500, {
    ports: {
      base: port(0, 0, 0, "both"),
      mooring: port(0.5, 0.2, 2, "both"),
      tether: port(-0.5, 0.2, -2, "both"),
    },
    sites: {
      deck: AutoMovieArchetypeContact.top({
        frame: { type: "turns", xyz: [0, 0.1, 0], turns: [] },
        width: 1,
        depth: 3,
      }),
      cabin: AutoMovieArchetypeContact.top({
        frame: { type: "turns", xyz: [0, 0.2, 0], turns: [] },
        width: 0.8,
        depth: 1,
      }),
    },
  });
}

test("vessel hull composes control surfaces, fixed and moving propulsion and named sites and ports", () => {
  const part = AutoMovieArchetypeVesselHull.part({
    base: "hull",
    body: hull(),
    controls: {
      rudder: {
        part: leaf(8),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("hull", "mooring"),
        joint: { type: "hinge", range: [-35, 35] },
      },
    },
    propulsion: {
      propeller: {
        part: leaf(6),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("hull", "tether"),
        joint: { type: "hinge", range: "endless" },
      },
      sail: {
        part: leaf(12),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("hull", "base"),
      },
    },
    deckSites: { mainDeck: "deck" },
    cabinSites: { wheelhouse: "cabin" },
    mooringPorts: { bowLine: "mooring" },
    tetherPorts: { sternLine: "tether" },
  });
  assert.equal(part.joins.propeller.type, "hinge");
  assert.equal(part.joins.sail.type, "fixed");
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, part);
    assert.deepEqual(result.errors, []);
    for (const site of ["mainDeck", "wheelhouse"])
      assert.ok(result.sites?.some(({ id }) => id === site), site);
    for (const control of ["rudder", "propeller"])
      assert.ok(Object.hasOwn(result.controls ?? {}, control), control);
    assert.ok(result.ports?.bowLine);
    assert.ok(result.ports?.sternLine);
  } finally {
    compiler.close();
  }
});

test("vessel hull keeps a faulty propulsion demand for slot findings", () => {
  const part = AutoMovieArchetypeVesselHull.part({
    base: "hull",
    body: hull(),
    propulsion: {
      rotor: {
        part: leaf(4),
        demand: { mount: "missing" },
        at: AutoMovieArchetypePart.ref("hull", "base"),
        joint: { type: "hinge", range: "endless" },
      },
    },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, part);
    assert.ok(result.errors.some(({ kind, path, value }) =>
      kind === "reference" && path.includes("rotor") && value === "missing",
    ));
  } finally {
    compiler.close();
  }
});

test("vessel hull preserves colliding control and propulsion names as conflict variants", () => {
  const part = AutoMovieArchetypeVesselHull.part({
    base: "hull",
    body: hull(),
    controls: {
      drive: {
        part: leaf(6),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("hull", "mooring"),
        joint: { type: "hinge", range: [-35, 35] },
      },
    },
    propulsion: {
      drive: {
        part: leaf(8),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("hull", "tether"),
      },
    },
  });
  assert.ok(part.uses.drive);
  assert.ok(
    part.variants?.some(
      (variant) => Array.isArray(variant.when) && variant.when.length === 0 && variant.uses?.drive,
    ),
  );
  assert.ok(
    part.variants?.some(
      (variant) => Array.isArray(variant.when) && variant.when.length === 0 && variant.joins?.drive,
    ),
  );
});
