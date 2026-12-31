import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeContact } from "../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeWheeledChassis } from "./AutoMovieArchetypeWheeledChassis";

const port = (x: number, y: number, z: number) => ({
  frame: { type: "turns" as const, xyz: [x, y, z] as const, turns: [] },
  accepts: "both" as const,
});

function leaf(shape: Parameters<typeof AutoMovieArchetypePart.leaf>[0]["element"]["shape"], kg: number, extras: {
  ports?: Parameters<typeof AutoMovieArchetypePart.leaf>[0]["ports"];
  sites?: Parameters<typeof AutoMovieArchetypePart.leaf>[0]["sites"];
} = {}) {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape,
      material: "steel",
      color: "#8899aa",
      roughness: 0.5,
      weight: { type: "measured", kg },
    },
    ports: extras.ports ?? { base: { frame: { type: "turns", xyz: [0, 0, 0], turns: [] }, accepts: "base" } },
    ...(extras.sites === undefined ? {} : { sites: extras.sites }),
  });
}

function wheel() {
  return leaf({ type: "cylinder", radius: 0.15, height: 0.04 }, 12, {
    ports: {
      hub: { frame: { type: "turns", xyz: [0, 0, 0], turns: [] }, accepts: "base" },
      rim: { frame: { type: "turns", xyz: [0, 0, 0], turns: [] }, accepts: "both" },
    },
  });
}

test("wheeled chassis mounts suspension, steering, rolling bands, closures, seats and controls", () => {
  const body = AutoMovieArchetypePart.frame({
    front: port(0.7, 0.3, 1.2),
    rear: port(0.7, 0.3, -1.2),
    bay: port(0, 0.2, 0),
    doorHinge: port(0.6, 0.1, 0.8),
    seatHinge: port(0, 0.1, -0.2),
    lamp: port(0.5, 0.5, 1.5),
    control: port(0.2, 0.4, 0.5),
  });
  const latch = AutoMovieArchetypeCoupling.hold({
    id: "doorCatch",
    held: "door",
    at: 0,
    while: [],
  });
  const part = AutoMovieArchetypeWheeledChassis.part({
    base: "frame",
    body,
    wheels: {
      front: {
        part: wheel(),
        demand: { mount: "hub" },
        at: AutoMovieArchetypePart.ref("frame", "front"),
        suspend: { range: [-0.05, 0.05] },
        steer: {
          range: [-30, 30],
          axle: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "x", degrees: 90 }] },
        },
        roll: { type: "hinge", range: "endless" },
        band: {
          at: "hub",
          coaxialGap: 0,
          coaxialAngle: 0,
          radius: 0.15,
          interval: [-0.02, 0.02],
          material: "rubber",
        },
      },
      rear: {
        part: wheel(),
        demand: { mount: "hub" },
        at: AutoMovieArchetypePart.ref("frame", "rear"),
        roll: { type: "hinge", range: "endless" },
        follows: { leader: "frontRoll", ratio: 1 },
      },
    },
    bays: {
      cargo: {
        part: leaf({ type: "box", width: 0.8, height: 0.3, depth: 0.6 }, 20, {
          sites: {
            top: AutoMovieArchetypeContact.top({
              frame: { type: "turns", xyz: [0, 0.15, 0], turns: [] },
              width: 0.8,
              depth: 0.6,
            }),
          },
        }),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("frame", "bay"),
        publish: { sites: { cargoTop: "top" } },
      },
    },
    closures: {
      door: {
        part: leaf({ type: "box", width: 0.7, height: 0.6, depth: 0.04 }, 8),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("frame", "doorHinge"),
        joint: { type: "hinge", range: [-90, 0] },
        latch,
      },
    },
    seats: {
      seat: {
        part: leaf({ type: "box", width: 0.4, height: 0.5, depth: 0.4 }, 6),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("frame", "seatHinge"),
        joint: { type: "hinge", range: [-10, 60] },
      },
    },
    lamps: {
      head: {
        part: leaf({ type: "box", width: 0.1, height: 0.05, depth: 0.02 }, 0.5),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("frame", "lamp"),
      },
    },
    cockpit: {
      steering: {
        part: leaf({ type: "torus", radius: 0.12, tube: 0.015 }, 0.8),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("frame", "control"),
        joint: { type: "hinge", range: [-90, 90] },
      },
    },
  });
  assert.deepEqual(part.joins.frontRoll?.to, AutoMovieArchetypePart.ref("front", "hub"));
  assert.deepEqual(part.rig?.couplings?.some((coupling) => coupling.id === "doorCatch"), true);
  assert.deepEqual(part.bands?.front, {
    at: AutoMovieArchetypePart.ref("front", "hub"),
    axis: { joint: "frontRoll" },
    coaxialGap: 0,
    coaxialAngle: 0,
    radius: 0.15,
    interval: [-0.02, 0.02],
    material: "rubber",
  });
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, part);
    assert.deepEqual(result.errors, []);
    for (const control of [
      "frontSuspension",
      "frontSteer",
      "frontRoll",
      "rearRoll",
      "door",
      "seat",
      "steering",
    ]) assert.ok(Object.hasOwn(result.controls ?? {}, control), control);
    assert.ok(result.sites?.some(({ id }) => id === "cargoTop"));
    assert.ok(result.couplings?.some((coupling) => coupling.id === "rearRollFollows"));
  } finally {
    compiler.close();
  }
});

test("wheeled chassis keeps a missing wheel mount for a slot finding", () => {
  const part = AutoMovieArchetypeWheeledChassis.part({
    base: "frame",
    body: AutoMovieArchetypePart.frame({ front: port(0.7, 0.3, 1.2) }),
    wheels: {
      front: {
        part: wheel(),
        demand: { mount: "missing" },
        at: AutoMovieArchetypePart.ref("frame", "front"),
        roll: { type: "hinge", range: "endless" },
      },
    },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, part);
    assert.ok(result.errors.some(({ kind, path, value }) =>
      kind === "reference" && path.includes("front") && value === "missing",
    ));
  } finally {
    compiler.close();
  }
});

test("wheeled chassis preserves colliding join names as unconditional conflict variants", () => {
  const part = AutoMovieArchetypeWheeledChassis.part({
    base: "frame",
    body: AutoMovieArchetypePart.frame({ front: port(0.7, 0.3, 1.2), bay: port(0, 0.2, 0) }),
    wheels: {
      front: {
        part: wheel(),
        demand: { mount: "hub" },
        at: AutoMovieArchetypePart.ref("frame", "front"),
        roll: { type: "hinge", range: "endless" },
      },
    },
    bays: {
      cargo: {
        part: leaf({ type: "box", width: 0.4, height: 0.2, depth: 0.4 }, 10),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("frame", "bay"),
        joinName: "frontRoll",
      },
    },
  });
  assert.ok(part.joins.frontRoll);
  assert.ok(
    part.variants?.some(
      (variant) => Array.isArray(variant.when) && variant.when.length === 0 && variant.joins?.frontRoll,
    ),
  );
});

test("wheeled chassis accepts array latches and forwards draw and ground", () => {
  const draw = { family: "chassis-test", units: { track: "m" }, fixed: { track: 1.4 } } as const;
  const ground = { stands: true };
  const first = AutoMovieArchetypeCoupling.hold({ id: "latchA", held: "door", at: 0, while: [] });
  const second = AutoMovieArchetypeCoupling.hold({ id: "latchB", held: "door", at: 0, while: [] });
  const part = AutoMovieArchetypeWheeledChassis.part({
    base: "frame",
    body: AutoMovieArchetypePart.frame({ doorHinge: port(0.6, 0.1, 0.8) }),
    wheels: {},
    closures: {
      door: {
        part: leaf({ type: "box", width: 0.7, height: 0.6, depth: 0.04 }, 8),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("frame", "doorHinge"),
        joint: { type: "hinge", range: [-90, 0] },
        latch: [first, second],
      },
    },
    draw,
    ground,
  });
  assert.deepEqual(part.draw, draw);
  assert.deepEqual(part.ground, ground);
  assert.deepEqual(part.rig?.couplings?.map(({ id }) => id), ["latchA", "latchB"]);
});
