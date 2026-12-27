import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerReference,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSource,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartCopy,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartImport,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBand } from "./AutoMovieArchetypeBand";
import { AutoMovieArchetypePart as A } from "./AutoMovieArchetypePart";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;
const SOURCE: IAutoMovieModelSource = {
  type: "estimate",
  reason: "unit test fixture band",
};

function port(
  x: number,
  y: number,
  z: number,
  accepts: IAutoMoviePartPort["accepts"] = "both",
): IAutoMoviePartPort {
  return {
    frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] },
    accepts,
  };
}

function compileDrawBox(
  id: string,
  draw: IAutoMovieModelDraw,
  { element }: IAutoMoviePartLeaf,
) {
  return compiler.model.compile({
    type: "model",
    id,
    name: id,
    draw,
    parts: [
      {
        id: "block",
        shape: element.shape,
        color: "#808080",
      },
    ],
    connections: [{ parent: { part: null }, child: { part: "block" } }],
    physics: null,
  });
}

test("declares physical weights and independent frame ports", () => {
  // 1. Each weight rule of one block is a declaration of its own.
  const weighed = (weight: IAutoMoviePartLeaf["element"]["weight"]): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: { type: "box", width: 0.1, height: 0.2, depth: 0.3 },
        material: "wood",
        weight,
      },
      ports: {
        base: {
          ...port(0, -0.1, 0, "base"),
          fit: { spec: "iso-pilot", radius: 0.01, clearance: [0, 0.0005] },
        },
        top: port(0, 0.1, 0, "support"),
      },
    });
  const blockLeaf: IAutoMoviePartLeaf = weighed({ type: "density", kgPerM3: 500 });
  const drawnOnlyLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "sphere", radius: 0.05 },
      weight: { type: "drawing" },
    },
    ports: { mount: port(0, -0.05, 0, "base") },
  });
  const blockModel: IAutoMoviePartModel = A.model("block-3kg", A.use(blockLeaf));
  const blockRef: IAutoMovieCompilerReference<"part-model"> = {
    type: "reference",
    target: "part-model",
    id: blockModel.id,
  };
  const box: IAutoMovieModelDeclaration = {
    type: "model",
    id: "carriage",
    name: "carriage",
    draw: { family: "box", seed: 1, units: {} },
    parts: [{ id: "block", shape: blockLeaf.element.shape, color: "#808080" }],
    connections: [{ parent: { part: null }, child: { part: "block" } }],
    physics: null,
  };

  // 2. Empty coordinate frame carrying a hinge without solid geometry or weight.
  const emptyFrame: IAutoMoviePartFrameOnly = A.frame(
    {
      anchor: port(0, 0, 0, "base"),
      pivot: port(0, 0.05, 0, "support"),
    },
    {
      clearance: {
        frame: { xyz: [0, 0.05, 0], xyzw: [0, 0, 0, 1] },
        surface: { type: "rectangle", width: 0.2, depth: 0.2 },
      },
    },
  );
  const hingedOnFrame: IAutoMoviePartAssembly = A.assemble({
    base: "frame",
    uses: {
      frame: A.use(emptyFrame),
      arm: A.use(blockLeaf, { seed: 7, detail: "low" }),
      badge: A.use(drawnOnlyLeaf, { detail: "high" }),
    },
    joins: {
      swing: A.hinge(A.ref("frame", "pivot"), A.ref("arm", "base"), [-90, 90], {
        home: 0,
        drive: "independent",
      }),
      cap: A.fixed(A.ref("arm", "top"), A.ref("badge", "mount")),
    },
    ports: {
      base: A.ref("frame", "anchor"),
      tip: A.ref("arm", "top"),
    },
    controls: {
      swing: { joint: "swing" },
    },
  });
  const sliderAssembly: IAutoMoviePartAssembly = A.assemble({
    base: "rail",
    uses: {
      rail: A.use(A.frame({ root: port(0, 0, 0, "base"), track: port(0, 0, 0, "support") })),
      carriage: A.use(hingedOnFrame, { seed: 11 }),
    },
    joins: {
      travel: A.slide(A.ref("rail", "track"), A.ref("carriage", "base"), [0, 0.5]),
    },
    ports: { root: A.ref("rail", "root"), tip: A.ref("carriage", "tip") },
    controls: {
      travel: { joint: "travel" },
      swing: A.ref("carriage", "swing"),
    },
  });
  // A part model has an id space of its own, so it stands beside a model of the same id.
  for (const declared of [
    box,
    blockModel,
    A.model("carriage", A.use(sliderAssembly)),
    A.model("borrowed", A.use(blockRef, { seed: 1 })),
  ])
    requireArchetypeFixture(compiler.add(declared));
  // The session answers whether a root differs from the one that it holds.
  const changes = (weight: IAutoMoviePartLeaf["element"]["weight"]): boolean =>
    requireArchetypeFixture(compiler.update(A.model(blockModel.id, A.use(weighed(weight)))));
  assert.equal(changes({ type: "density", kgPerM3: 500 }), false);
  for (const weight of [
    { type: "density", kgPerM3: 600 },
    { type: "measured", kg: 600 },
    { type: "allocated", share: 600 },
    { type: "drawing" },
  ] as const) {
    assert.equal(changes(weight), true);
    assert.equal(changes(weight), false);
  }

  // 3. Rig without geometry: a pose needs none.
  const rigSource: IAutoMovieSuppliedModel = {
    type: "supplied-model",
    id: "rig-without-geometry",
    source: {
      type: "rig",
      entity: {
        root: { id: "post", frame: { position: { x: 0, y: 0, z: 0 }, rotation: STILL } },
        joints: [
          {
            parent: "post",
            child: "wing",
            frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: STILL },
            motion: {
              type: "axes",
              axes: [
                {
                  id: "swing",
                  motion: "turn",
                  direction: { x: 0, y: 1, z: 0 },
                  range: { least: -90, most: 90 },
                  rest: 0,
                  damping: 0,
                },
              ],
            },
          },
        ],
        bodies: [
          {
            link: "wing",
            parts: [],
            body: { mass: 6, centerOfMass: { x: 0.5, y: 0, z: 0 } },
            inertia: { x: 0.2, y: 0.3, z: 0.4 },
            shapes: [
              {
                kind: "box",
                id: "panel",
                material: "wood",
                halfExtents: { x: 0.5, y: 0.4, z: 0.02 },
                transform: { position: { x: 0.5, y: 0, z: 0 }, rotation: STILL },
              },
            ],
          },
        ],
        sites: [
          {
            id: "tip",
            link: "wing",
            affordance: {
              id: "tip",
              frame: {
                translation: { x: 1, y: 0, z: 0 },
                rotation: STILL,
                scale: { x: 1, y: 1, z: 1 },
              },
              surface: { type: "point" },
              extent: null,
            },
          },
        ],
      },
    },
  };
  const importedRig: IAutoMoviePartImport = A.supplied({
    source: rigSource,
    ports: {
      base: { ...port(0, 0, 0, "base"), link: "post" },
      tip: { ...port(1, 0, 0, "support"), link: "wing" },
    },
    controls: { swing: { joint: "wing", axis: "swing" } },
  });

  const rigReader = requireArchetypeFixture(
    compiler.model.prepare(importedRig.source, { tables: ["site", "solids"], sites: ["tip"] }),
  );
  const posedTip = requireArchetypeFixture(
    rigReader.read({
      type: "site",
      id: "tip",
      state: { wing: [90] },
      placement: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: STILL,
        scale: { x: 1, y: 1, z: 1 },
      },
    }),
  );
  // +90 deg about +Y maps local (1, 0, 0) at pivot (0, 0.5, 0) to (0, 0.5, -1).
  assert.ok(Math.abs(posedTip.frame.translation.x) <= 1e-6);
  assert.ok(Math.abs(posedTip.frame.translation.y - 0.5) <= 1e-6);
  assert.ok(Math.abs(posedTip.frame.translation.z + 1) <= 1e-6);

  // 4. Custom dimension outside sampled band is accepted with a warning (never clamped).
  const customDraw: IAutoMovieModelDraw<"width" | "height" | "depth"> = {
    family: "custom-box",
    seed: 1,
    units: { width: "m", height: "m", depth: "m" },
    bands: {
      width: AutoMovieArchetypeBand.metres(0.05, 0.15, SOURCE),
      height: AutoMovieArchetypeBand.metres(0.1, 0.25, SOURCE),
      depth: AutoMovieArchetypeBand.metres(0.1, 0.35, SOURCE),
    },
    fixed: { width: 0.4, height: 0.2, depth: 0.3 },
  };
  const customPart: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "box",
        width: { dimension: "width" },
        height: { dimension: "height" },
        depth: { dimension: "depth" },
      },
      weight: { type: "density", kgPerM3: 500 },
    },
    ports: { base: port(0, 0, 0, "base") },
  });
  const compiledCustom = compileDrawBox("custom-outside-band", customDraw, customPart);
  assert.equal(compiledCustom.success, true);
  assert.equal(compiledCustom.value.model.dimensions.width, 0.4);
  assert.ok((compiledCustom.warnings ?? []).length > 0);

  // 5. Unit conflict (metres added to kilograms) fails with a typed finding.
  const conflictDraw: IAutoMovieModelDraw<"width" | "mass"> = {
    family: "unit-conflict-box",
    seed: 1,
    units: { width: "m", mass: "kg" },
    fixed: { width: 0.1, mass: 3 },
  };
  const conflictExpr: IAutoMovieModelDeclaration.IExpression<string> = {
    operator: "+",
    left: { dimension: "width" },
    right: { dimension: "mass" },
  };
  const conflictPart: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width: conflictExpr, height: 0.2, depth: 0.3 },
      weight: { type: "measured", kg: 3 },
    },
    ports: { base: port(0, 0, 0, "base") },
  });
  const compiledConflict = compileDrawBox("unit-conflict", conflictDraw, conflictPart);
  assert.equal(compiledConflict.success, false);
  assert.ok(compiledConflict.errors.some(({ segments }) => segments.includes("width")));
  // The unit is the only fault, since the same sum of two lengths stands.
  const agreed = compileDrawBox(
    "unit-agreed",
    { ...conflictDraw, units: { width: "m", mass: "m" } },
    conflictPart,
  );
  assert.equal(agreed.success, true);
});

// Open until the compiler weighs a part model.
test.todo("weighs a block of 0.1 by 0.2 by 0.3 metres and 500 kg/m^3 as 3 kg");

/** A block of 500 kg/m^3. */
function block(
  width: number,
  height: number,
  depth: number,
  ports: IAutoMoviePartLeaf["ports"],
): IAutoMoviePartLeaf {
  return A.leaf({
    element: {
      shape: { type: "box", width, height, depth },
      weight: { type: "density", kgPerM3: 500 },
    },
    ports,
  });
}

/** A face that turns on a stand of a plate and a pin. */
function indicator(face: IAutoMoviePart): IAutoMoviePartAssembly {
  const stand: IAutoMoviePartAssembly = A.assemble({
    base: "plate",
    uses: {
      plate: A.use(block(0.16, 0.02, 0.16, { foot: port(0, -0.01, 0), seat: port(0, 0.01, 0) })),
      pin: A.use(block(0.02, 0.04, 0.02, { foot: port(0, -0.02, 0), tip: port(0, 0.02, 0) })),
    },
    joins: { stem: A.fixed(A.ref("plate", "seat"), A.ref("pin", "foot")) },
    ports: { foot: A.ref("plate", "foot"), axle: A.ref("pin", "tip") },
  });
  return A.assemble({
    base: "stand",
    uses: { stand: A.use(stand), face: A.use(face) },
    joins: { turn: A.hinge(A.ref("stand", "axle"), A.ref("face", "hub"), [-120, 120]) },
    ports: { base: A.ref("stand", "foot"), mark: A.ref("face", "mark") },
    controls: { turn: { joint: "turn" }, brake: { channel: "brake" } },
    rig: {
      channels: [{ id: "brake", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
      couplings: [{ type: "latch", id: "lock", locked: { of: "turn" }, by: { of: "brake" }, free: { least: 0, most: 0.5 } }],
    },
  });
}

/** A tyre on a flange that turns in a base and is guided by a second bearing. */
function axle(upper: number): IAutoMoviePartAssembly {
  const hub: IAutoMoviePartAssembly = A.assemble({
    base: "base",
    uses: {
      base: A.use(block(0.4, 0.02, 0.4, { bearing: port(0, 0.01, 0), guide: port(0, -0.01, 0) })),
      flange: A.use(block(0.1, 0.02, 0.1, { pivot: port(0, -0.01, 0), tail: port(0, -0.03, 0), face: port(0, 0.01, 0) })),
    },
    joins: { spin: A.hinge(A.ref("base", "bearing"), A.ref("flange", "pivot"), "endless") },
    guides: [{ a: A.ref("base", "guide"), b: A.ref("flange", "tail"), gap: 0.001 }],
    ports: { mount: A.ref("flange", "face"), base: A.ref("base", "guide") },
    controls: { spin: { joint: "spin" } },
  });
  const tyre: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.3, inner: 0.02 }, { y: 0.2, outer: 0.3, inner: 0.02 }] },
      material: "rubber",
      weight: { type: "allocated", share: 1 },
    },
    ports: { seat: port(0, 0, 0), tread: port(0, 0, 0) },
  });
  return A.assemble({
    base: "hub",
    uses: { hub: A.use(hub), tyre: A.use(tyre) },
    joins: { mount: A.fixed(A.ref("hub", "mount"), A.ref("tyre", "seat")) },
    controls: { spin: A.ref("hub", "spin") },
    bands: {
      road: {
        at: A.ref("tyre", "tread"), axis: A.ref("hub", "spin"), coaxialGap: 0, coaxialAngle: 0,
        radius: { dimension: "radius" }, interval: [0.02, upper], material: "rubber",
      },
    },
    totalKg: 5,
  });
}

test("preserves nested controls and keyed uses in declarations", () => {
  const session = new AutoMovieCompiler();
  // Tells whether the session takes the root for another one than it holds.
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("instrument", root)));
  const dial = (): IAutoMoviePartAssembly =>
    indicator(block(0.12, 0.01, 0.02, { hub: port(0, -0.005, 0), mark: port(0.05, 0.005, 0) }));
  const panel = (left: IAutoMoviePartUse, right: IAutoMoviePartUse, driven = "left"): IAutoMoviePartAssembly =>
    A.assemble({
      base: "panel",
      uses: {
        panel: A.use(block(0.6, 0.02, 0.24, {
          left: port(-0.15, 0.01, 0), right: port(0.15, 0.01, 0), foot: port(0, -0.01, 0),
        })),
        left,
        right,
      },
      joins: {
        l: A.fixed(A.ref("panel", "left"), A.ref("left", "base")),
        r: A.fixed(A.ref("panel", "right"), A.ref("right", "base")),
      },
      controls: { lhs: A.ref(driven, "turn"), rhs: A.ref("right", "turn") },
      ports: { base: A.ref("panel", "foot") },
    });
  const row = (key: string, copies: readonly IAutoMoviePartCopy[], name = "row"): IAutoMoviePartUse =>
    A.use(A.assemble({
      base: "rail",
      uses: {
        rail: A.use(A.frame({ root: port(0, 0, 0) })),
        [name]: A.repeat(A.use(dial()), copies),
      },
      joins: {},
      controls: { turn: A.ref(name, "turn", key) },
    }));
  const west: IAutoMoviePartCopy = { key: "west", frame: { xyz: [-1, 0, 0], xyzw: [0, 0, 0, 1] } };
  const east: IAutoMoviePartCopy = { key: "east", frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] } };
  try {
    const shared: IAutoMoviePartUse = A.use(dial());
    requireArchetypeFixture(session.add(A.model("instrument", A.use(panel(shared, shared)))));

    // One shared definition and two equal ones declare the same instrument, before and after a repeat of it.
    A.repeat(shared, [west, east]);
    assert.equal(changes(A.use(panel(shared, shared))), false);
    assert.equal(changes(A.use(panel(A.use(dial()), A.use(dial())))), false);

    // Each of these is another declaration than the one before it, and the same one again is not.
    for (const next of [
      () => A.use(panel(shared, shared, "right")),
      () => A.use(panel(shared, A.use(dial(), { seed: 2 }))),
      () => A.use(A.assemble({ base: "a", uses: { a: A.use(panel(shared, shared)) }, joins: {}, controls: { turn: A.ref("a", "lhs") } })),
      () => A.use(A.assemble({ base: "a/b", uses: { "a/b": A.use(dial()) }, joins: {}, controls: { turn: A.ref("a/b", "turn") } })),
      () => row("west", [west, east]),
      () => row("east", [west, east]),
      () => row("east", [west, { ...east, seed: 5 }]),
      () => row("east", [west, { ...east, seed: 5 }], "line"),
      () => row("east", []),
      () => A.use(axle(0.18)),
      () => A.use(axle(0.17)),
      () => A.use(A.assemble({ base: "cart", uses: { cart: A.use(axle(0.17)) }, joins: {}, bands: { road: A.ref("cart", "road") } })),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});
