import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeBar } from "../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeMatter } from "../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFlex } from "./AutoMovieArchetypeFlex";

const IDENTITY: IAutoMoviePartPort["frame"] = { type: "turns", xyz: [0, 0, 0], turns: [] };
const DOWN: IAutoMoviePartPort["frame"] = {
  type: "facing",
  xyz: [0, 0, 0],
  out: [0, -1, 0],
  along: [1, 0, 0],
};
const steel = { material: "steel", weight: { type: "measured", kg: 1 } } as const;

function bar(length: number): IAutoMoviePartLeaf {
  return AutoMovieArchetypeBar.straight({ length, radius: 0.005, matter: AutoMovieArchetypeMatter.weighed("steel") });
}

function riderLeaf(): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.05, height: 0.05, depth: 0.05 },
      ...steel,
    },
    ports: { base: { frame: IDENTITY, accepts: "both" } },
  });
}

function carrier(mid: IAutoMoviePartPort["frame"] = DOWN): ReturnType<typeof AutoMovieArchetypePart.frame> {
  return AutoMovieArchetypePart.frame({
    base: { frame: IDENTITY, accepts: "both" },
    middle: { frame: mid, accepts: "support" },
  });
}

test("flex between bends a wire by its sag and keeps the span length", () => {
  const part = AutoMovieArchetypeFlex.between({
    base: "frame",
    body: carrier(DOWN),
    spans: {
      wire: {
        at: AutoMovieArchetypePart.ref("frame", "middle"),
        sag: [0, 0.1],
        form: "linear",
        members: {
          wire: {
            part: bar(2),
            demand: { mount: "middle" },
            publish: { ports: { middle: "middle", left: "bottom", right: "top" } },
          },
        },
        carries: {
          rider: {
            part: riderLeaf(),
            demand: { mount: "base" },
            publish: { ports: { rider: "base" } },
          },
        },
      },
    },
  });
  readPart(part, (view) => {
    assertTriple(view.port("left", {}).at, [-1, 0, 0], "left rest");
    assertTriple(view.port("right", {}).at, [1, 0, 0], "right rest");
    const sag = 0.1;
    const near = Math.sqrt(0.99);
    assertNear(Math.abs(view.port("left", { wireSag: sag }).at[0]) - near, 0, "left end inward");
    assertNear(Math.abs(view.port("right", { wireSag: sag }).at[0]) - near, 0, "right end inward");
    assertTriple(view.port("middle", { wireSag: sag }).at, [0, -sag, 0], "middle sag");
    assertTriple(view.port("rider", { wireSag: sag }).at, [0, -sag, 0], "carried member");
    assertTriple(view.port("rider", {}).out, [0, -1, 0], "carried orientation");
    view.refuses({ wireSag: -0.01 }, { wireSag: 0.11 });
  });
});

test("flex between has one control per span and one for several members", () => {
  const part = AutoMovieArchetypeFlex.between({
    base: "frame",
    body: AutoMovieArchetypePart.frame({
      base: { frame: IDENTITY, accepts: "both" },
      left: { frame: DOWN, accepts: "support" },
      right: {
        frame: {
          type: "facing",
          xyz: [1, 0, 0],
          out: [0, -1, 0],
          along: [1, 0, 0],
        },
        accepts: "support",
      },
    }),
    spans: {
      first: {
        at: AutoMovieArchetypePart.ref("frame", "left"),
        sag: [0, 0.1],
        form: "cubic",
        members: {
          firstBar: {
            part: bar(2),
            demand: { mount: "middle" },
            publish: { ports: { firstLeft: "bottom", firstRight: "top" } },
          },
        },
      },
      second: {
        at: AutoMovieArchetypePart.ref("frame", "right"),
        sag: [0, 0.1],
        form: "linear",
        members: {
          secondA: {
            part: bar(2),
            demand: { mount: "middle" },
            publish: { ports: { secondLeft: "bottom", secondRight: "top" } },
          },
          secondB: {
            part: bar(2),
            demand: { mount: "middle" },
            publish: { ports: { otherLeft: "bottom", otherRight: "top" } },
          },
        },
      },
    },
  });
  readPart(part, (view) => {
    const first = view.port("firstLeft", { firstSag: 0.1 }).at;
    assert.ok(first[0] > -1 && first[0] < 0 && Math.abs(first[1]) <= 1e-6, `${first}`);
    assertTriple(view.port("secondLeft", { secondSag: 0.1 }).at, [1 - Math.sqrt(0.99), 0, 0], "second span a");
    assertTriple(view.port("otherLeft", { secondSag: 0.1 }).at, [1 - Math.sqrt(0.99), 0, 0], "second span b");
  });
  const compiler = new AutoMovieCompiler();
  try {
    const products = readPartProducts(compiler, part);
    assert.deepEqual(
      Object.keys(products.controls ?? {}).sort(),
      ["firstSag", "secondSag"],
    );
  } finally {
    compiler.close();
  }
});

function fromBar() {
  return AutoMovieArchetypeBar.straight({ length: 1, radius: 0.01, matter: AutoMovieArchetypeMatter.weighed("steel") });
}

function centeredBar(): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [{ y: -0.5, outer: 0.01 }, { y: 0.5, outer: 0.01 }],
      },
      ...steel,
    },
    ports: {
      base: { frame: IDENTITY, accepts: "both" },
      bottom: {
        frame: { type: "turns", xyz: [0, -0.5, 0], turns: [{ axis: "x", degrees: 180 }] },
        accepts: "support",
      },
      top: {
        frame: { type: "turns", xyz: [0, 0.5, 0], turns: [] },
        accepts: "support",
      },
    },
  });
}

const BEND = {
  id: "pole",
  about: { x: 1, y: 0, z: 0 },
  held: "first",
  turn: 90,
  links: 2,
  longest: 0.5,
  halvings: 1,
} as const;

function fromCarrier(): ReturnType<typeof AutoMovieArchetypePart.frame> {
  return AutoMovieArchetypePart.frame({
    base: { frame: IDENTITY, accepts: "both" },
    mount: { frame: IDENTITY, accepts: "support" },
  });
}

test("flex from bends a held bar by its drive and both ways", () => {
  const part = AutoMovieArchetypeFlex.from({
    base: "frame",
    body: fromCarrier(),
    drive: { name: "bend" },
    members: {
      pole: {
        member: {
          part: fromBar(),
          at: AutoMovieArchetypePart.ref("frame", "mount"),
          demand: { mount: "base" },
          publish: { ports: { tip: "top", root: "base" } },
        },
        bend: BEND,
      },
    },
  });
  readPart(part, (view) => {
    assertTriple(view.port("tip", {}).at, [0, 1, 0], "straight tip");
    const bent = view.port("tip", { bend: 1 }).at;
    assertNear(bent[1]!, 0.5, "bent along");
    assertNear(Math.abs(bent[2]!), 0.5, "bent aside");
    assertTriple(view.port("root", { bend: 1 }).at, [0, 0, 0], "held root");
    view.refuses({ bend: 1.1 });
  });
  const both = AutoMovieArchetypeFlex.from({
    base: "frame",
    body: fromCarrier(),
    drive: { name: "bend", bothWays: true },
    members: {
      pole: {
        member: {
          part: fromBar(),
          at: AutoMovieArchetypePart.ref("frame", "mount"),
          demand: { mount: "base" },
          publish: { ports: { tip: "top" } },
        },
        bend: BEND,
      },
    },
  });
  readPart(both, (view) => {
    const plus = view.port("tip", { bend: 1 }).at;
    const minus = view.port("tip", { bend: -1 }).at;
    assertNear(plus[1]!, minus[1]!, "both ways length");
    assertNear(plus[2]!, -minus[2]!, "both ways side");
  });
});

test("flex from takes a channel with a full metre value and keeps its channel", () => {
  const part = AutoMovieArchetypeFlex.from({
    base: "frame",
    body: fromCarrier(),
    drive: { by: "flex", full: 0.05 },
    members: {
      pole: {
        member: {
          part: fromBar(),
          at: AutoMovieArchetypePart.ref("frame", "mount"),
          demand: { mount: "base" },
          publish: { ports: { tip: "top" } },
        },
        bend: BEND,
      },
    },
    publish: {
      rig: {
        channels: [{ id: "flex", unit: "m", range: { least: 0, most: 0.05 }, rest: 0 }],
      },
    },
  });
  readPart(part, (view) => {
    const tip = view.port("tip", { flex: 0.05 }).at;
    assertNear(tip[1]!, 0.5, "full bend along");
    assertNear(Math.abs(tip[2]!), 0.5, "full bend aside");
    assertTriple(view.port("tip", { flex: 0 }).at, [0, 1, 0], "no bend");
  });
  assert.equal(part.rig?.channels?.length, 1);
  assert.deepEqual(part.rig?.channels?.[0]?.id, "flex");
});

test("flex from held at the middle mirrors its ends", () => {
  const part = AutoMovieArchetypeFlex.from({
    base: "frame",
    body: fromCarrier(),
    drive: { name: "bend" },
    members: {
      pole: {
        member: {
          part: centeredBar(),
          at: AutoMovieArchetypePart.ref("frame", "mount"),
          demand: { mount: "base" },
          publish: { ports: { root: "bottom", tip: "top" } },
        },
        bend: { ...BEND, held: 0.5, links: 2, longest: 0.5 },
      },
    },
  });
  readPart(part, (view) => {
    const root = view.port("root", { bend: 1 }).at;
    const tip = view.port("tip", { bend: 1 }).at;
    assertNear(root[0], tip[0], "mirror x");
    assertNear(root[1], -tip[1], "mirror y");
    assertNear(root[2], tip[2], "mirror z");
    assertNear(Math.hypot(...root), 0.5, "root reach");
    assertNear(Math.hypot(...tip), 0.5, "tip reach");
  });
});

test("flex from free bends publish their hinge controls and share a drive", () => {
  const free = AutoMovieArchetypeFlex.from({
    base: "frame",
    body: fromCarrier(),
    members: {
      pole: {
        member: {
          part: fromBar(),
          at: AutoMovieArchetypePart.ref("frame", "mount"),
          demand: { mount: "base" },
          publish: { ports: { tip: "top" } },
        },
        bend: { ...BEND, links: 3, longest: 0.34 },
      },
    },
  });
  const assembled = AutoMovieGeometryModel.assemblePart({ id: "flex-free", root: AutoMovieArchetypePart.use(free) });
  const failure = assembled.success ? null : assembled.errors;
  assert.ok(assembled.success, JSON.stringify(failure));
  assert.ok(assembled.value, JSON.stringify(failure));
  assert.deepEqual(Object.keys(assembled.value.controls).sort(), ["pole1", "pole2"]);
  readPart(free, (view) => {
    const tip = view.port("tip", { pole1: 45, pole2: 0 }).at;
    assert.ok(Math.abs(tip[0]) <= 1e-9);
    assert.ok(tip[1] < 1 || Math.abs(tip[2]!) > 1e-9);
  });

  const shared = AutoMovieArchetypeFlex.from({
    base: "frame",
    body: fromCarrier(),
    drive: { name: "bend" },
    members: {
      one: {
        member: {
          part: fromBar(),
          at: AutoMovieArchetypePart.ref("frame", "mount"),
          demand: { mount: "base" },
          publish: { ports: { oneTip: "top" } },
        },
        bend: BEND,
      },
      two: {
        member: {
          part: fromBar(),
          at: AutoMovieArchetypePart.ref("frame", "mount"),
          demand: { mount: "base" },
          publish: { ports: { twoTip: "top" } },
        },
        bend: BEND,
      },
    },
  });
  const sharedCompiler = new AutoMovieCompiler();
  try {
    const products = readPartProducts(sharedCompiler, shared);
    assert.deepEqual(products.errors, []);
    assert.deepEqual(Object.keys(products.controls ?? {}), ["bend"]);
  } finally {
    sharedCompiler.close();
  }
  readPart(shared, (view) => {
    const one = view.port("oneTip", { bend: 1 }).at;
    const two = view.port("twoTip", { bend: 1 }).at;
    assertTriple(one, [0, 0.5, one[2]!], "one bends");
    assertTriple(two, one, "two bends alike");
  });
});

test("flex reports a missing mount at a slot and keeps the sibling", () => {
  const part = AutoMovieArchetypeFlex.from({
    base: "frame",
    body: fromCarrier(),
    members: {
      good: {
        member: {
          part: fromBar(),
          at: AutoMovieArchetypePart.ref("frame", "mount"),
          demand: { mount: "base" },
          publish: { ports: { goodTip: "top" } },
        },
        bend: BEND,
      },
      bad: {
        member: {
          part: fromBar(),
          at: AutoMovieArchetypePart.ref("frame", "mount"),
          demand: { mount: "absent" },
        },
        bend: BEND,
      },
    },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const products = readPartProducts(compiler, part);
    assert.ok(products.errors.some((error) => error.path.includes("slot")), JSON.stringify(products.errors));
    assert.ok(products.ports?.goodTip);
  } finally {
    compiler.close();
  }
});

test("flex between and flex from forward optional draw and ground declarations", () => {
  const draw = { family: "flex-test", units: { sag: "m" }, fixed: { sag: 0.05 } } as const;
  const ground = { stands: true };
  const between = AutoMovieArchetypeFlex.between({
    base: "frame",
    body: carrier(DOWN),
    spans: {},
    publish: { draw, ground },
  });
  const from = AutoMovieArchetypeFlex.from({
    base: "frame",
    body: fromCarrier(),
    members: {},
    publish: { draw, ground },
  });
  assert.deepEqual(between.draw, draw);
  assert.deepEqual(between.ground, ground);
  assert.deepEqual(from.draw, draw);
  assert.deepEqual(from.ground, ground);
});
