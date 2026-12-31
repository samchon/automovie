import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerReference,
  IAutoMovieConstructionLoft,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSource,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartBoundary,
  IAutoMoviePartCopy,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartImport,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartPort,
  IAutoMoviePartSeamPolicy,
  IAutoMoviePartUse,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../index";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBand } from "./AutoMovieArchetypeBand";
import * as autoMovieArchetypePart from "./AutoMovieArchetypePart";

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
  session: AutoMovieCompiler,
  id: string,
  draw: IAutoMovieModelDraw,
  { element }: IAutoMoviePartLeaf,
) {
  return session.model.compile({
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
  const compiler = new AutoMovieCompiler();
  try {
  // 1. Each weight rule of one block is a declaration of its own.
  const weighed = (weight: IAutoMoviePartLeaf["element"]["weight"]): IAutoMoviePartLeaf =>
    autoMovieArchetypePart.AutoMovieArchetypePart.leaf({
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
  const drawnOnlyLeaf: IAutoMoviePartLeaf = autoMovieArchetypePart.AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "sphere", radius: 0.05 },
      weight: { type: "drawing" },
    },
    ports: { mount: port(0, -0.05, 0, "base") },
  });
  const blockModel: IAutoMoviePartModel = autoMovieArchetypePart.AutoMovieArchetypePart.model("block-3kg", autoMovieArchetypePart.AutoMovieArchetypePart.use(blockLeaf));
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
  const emptyFrame: IAutoMoviePartFrameOnly = autoMovieArchetypePart.AutoMovieArchetypePart.frame(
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
  const hingedOnFrame: IAutoMoviePartAssembly = autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: autoMovieArchetypePart.AutoMovieArchetypePart.use(emptyFrame),
      arm: autoMovieArchetypePart.AutoMovieArchetypePart.use(blockLeaf, { seed: 7, detail: "low" }),
      badge: autoMovieArchetypePart.AutoMovieArchetypePart.use(drawnOnlyLeaf, { detail: "high" }),
    },
    joins: {
      swing: autoMovieArchetypePart.AutoMovieArchetypePart.hinge(autoMovieArchetypePart.AutoMovieArchetypePart.ref("frame", "pivot"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("arm", "base"), [-90, 90], {
        home: 0,
        drive: "independent",
      }),
      cap: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("arm", "top"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("badge", "mount")),
    },
    ports: {
      base: autoMovieArchetypePart.AutoMovieArchetypePart.ref("frame", "anchor"),
      tip: autoMovieArchetypePart.AutoMovieArchetypePart.ref("arm", "top"),
    },
    controls: {
      swing: { joint: "swing" },
    },
  });
  const sliderAssembly: IAutoMoviePartAssembly = autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
    base: "rail",
    uses: {
      rail: autoMovieArchetypePart.AutoMovieArchetypePart.use(autoMovieArchetypePart.AutoMovieArchetypePart.frame({ root: port(0, 0, 0, "base"), track: port(0, 0, 0, "support") })),
      carriage: autoMovieArchetypePart.AutoMovieArchetypePart.use(hingedOnFrame, { seed: 11 }),
    },
    joins: {
      travel: autoMovieArchetypePart.AutoMovieArchetypePart.slide(autoMovieArchetypePart.AutoMovieArchetypePart.ref("rail", "track"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("carriage", "base"), [0, 0.5]),
    },
    ports: { root: autoMovieArchetypePart.AutoMovieArchetypePart.ref("rail", "root"), tip: autoMovieArchetypePart.AutoMovieArchetypePart.ref("carriage", "tip") },
    controls: {
      travel: { joint: "travel" },
      swing: autoMovieArchetypePart.AutoMovieArchetypePart.ref("carriage", "swing"),
    },
  });
  // A part model has an id space of its own, so it stands beside a model of the same id.
  for (const declared of [
    box,
    blockModel,
    autoMovieArchetypePart.AutoMovieArchetypePart.model("carriage", autoMovieArchetypePart.AutoMovieArchetypePart.use(sliderAssembly)),
    autoMovieArchetypePart.AutoMovieArchetypePart.model("borrowed", autoMovieArchetypePart.AutoMovieArchetypePart.use(blockRef, { seed: 1 })),
  ])
    requireArchetypeFixture(compiler.add(declared));
  // The session answers whether a root differs from the one that it holds.
  const changes = (weight: IAutoMoviePartLeaf["element"]["weight"]): boolean =>
    requireArchetypeFixture(compiler.update(autoMovieArchetypePart.AutoMovieArchetypePart.model(blockModel.id, autoMovieArchetypePart.AutoMovieArchetypePart.use(weighed(weight)))));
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
  const importedRig: IAutoMoviePartImport = undrawnRig();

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
  const customPart: IAutoMoviePartLeaf = autoMovieArchetypePart.AutoMovieArchetypePart.leaf({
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
  const compiledCustom = compileDrawBox(compiler, "custom-outside-band", customDraw, customPart);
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
  const conflictPart: IAutoMoviePartLeaf = autoMovieArchetypePart.AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: conflictExpr, height: 0.2, depth: 0.3 },
      weight: { type: "measured", kg: 3 },
    },
    ports: { base: port(0, 0, 0, "base") },
  });
  const compiledConflict = compileDrawBox(compiler, "unit-conflict", conflictDraw, conflictPart);
  assert.equal(compiledConflict.success, false);
  assert.ok(compiledConflict.errors.some(({ segments }) => segments.includes("width")));
  // The unit is the only fault, since the same sum of two lengths stands.
  const agreed = compileDrawBox(
    compiler,
    "unit-agreed",
    { ...conflictDraw, units: { width: "m", mass: "m" } },
    conflictPart,
  );
  assert.equal(agreed.success, true);
  } finally {
    compiler.close();
  }
});

test("weighs a block of 0.1 by 0.2 by 0.3 metres and 500 kg/m^3 as 3 kg", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const blockLeaf: IAutoMoviePartLeaf = autoMovieArchetypePart.AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: 0.1, height: 0.2, depth: 0.3 },
        material: "wood",
        weight: { type: "density", kgPerM3: 500 },
      },
      ports: {
        base: port(0, -0.1, 0, "base"),
        top: port(0, 0.1, 0, "support"),
      },
    });
    const drawnOnlyLeaf: IAutoMoviePartLeaf = autoMovieArchetypePart.AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "sphere", radius: 0.05 },
        weight: { type: "drawing" },
      },
      ports: { mount: port(0, -0.05, 0, "base") },
    });
    const decorated: IAutoMoviePartAssembly = autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "block",
      uses: { block: autoMovieArchetypePart.AutoMovieArchetypePart.use(blockLeaf), badge: autoMovieArchetypePart.AutoMovieArchetypePart.use(drawnOnlyLeaf) },
      joins: { cap: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("block", "top"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("badge", "mount")) },
      ports: { base: autoMovieArchetypePart.AutoMovieArchetypePart.ref("block", "base") },
    });
    requireArchetypeFixture(
      compiler.parts.replace([
        autoMovieArchetypePart.AutoMovieArchetypePart.model("block-3kg", autoMovieArchetypePart.AutoMovieArchetypePart.use(blockLeaf)),
        autoMovieArchetypePart.AutoMovieArchetypePart.model("decorated-3kg", autoMovieArchetypePart.AutoMovieArchetypePart.use(decorated)),
      ]),
    );
    const blockProps = requireArchetypeFixture(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "block-3kg" },
        { type: "properties" },
      ),
    );
    const decoratedProps = requireArchetypeFixture(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "decorated-3kg" },
        { type: "properties" },
      ),
    );
    assert.ok(blockProps !== null && decoratedProps !== null);
    assert.equal(nclose(blockProps.mass, 3, 1e-9), true);
    assert.equal(nclose(decoratedProps.mass, 3, 1e-9), true);
  } finally {
    compiler.close();
  }
});

test("reports missing geometry only when requesting a drawing from a rig without geometry", () => {
  const compiler = new AutoMovieCompiler();
  try {
    requireArchetypeFixture(compiler.parts.replace([autoMovieArchetypePart.AutoMovieArchetypePart.model("bare-rig", autoMovieArchetypePart.AutoMovieArchetypePart.use(undrawnRig()))]));
    const reader = requireArchetypeFixture(
      compiler.parts.prepare("bare-rig", { ports: ["tip"], controls: ["swing"] }),
    );
    try {
      // +90 deg about +Y maps local (1, 0, 0) at pivot (0, 0.5, 0) to (0, 0.5, -1).
      const { tip } = requireArchetypeFixture(reader.pose({ swing: 90 })).ports;
      [0, 0.5, -1].forEach((expected, axis) =>
        assert.equal(nclose(tip!.xyz[axis]!, expected, 1e-6), true),
      );
    } finally {
      reader.close();
    }
    const drawn = compiler.parts.appearance("bare-rig");
    assert.equal(drawn.success, false);
    assert.deepEqual(
      drawn.errors.map((error) =>
        error.domain === "compiler" ? [error.producer, error.kind] : [error.domain],
      ),
      [["model.drawing", "missing"]],
    );
  } finally {
    compiler.close();
  }
});

/** A post without geometry whose wing swings about +Y at a height of 0.5 m. */
function undrawnRig(): IAutoMoviePartImport {
  const source: IAutoMovieSuppliedModel = {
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
  return autoMovieArchetypePart.AutoMovieArchetypePart.supplied({
    source,
    ports: {
      base: { ...port(0, 0, 0, "base"), link: "post" },
      tip: { ...port(1, 0, 0, "support"), link: "wing" },
    },
    controls: { swing: { joint: "wing", axis: "swing" } },
  });
}

/** A block of 500 kg/m^3. */
function block(
  width: number,
  height: number,
  depth: number,
  ports: IAutoMoviePartLeaf["ports"],
): IAutoMoviePartLeaf {
  return autoMovieArchetypePart.AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height, depth },
      weight: { type: "density", kgPerM3: 500 },
    },
    ports,
  });
}

/** A face that turns on a stand of a plate and a pin. */
function indicator(face: IAutoMoviePart): IAutoMoviePartAssembly {
  const stand: IAutoMoviePartAssembly = autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
    base: "plate",
    uses: {
      plate: autoMovieArchetypePart.AutoMovieArchetypePart.use(block(0.16, 0.02, 0.16, { foot: port(0, -0.01, 0), seat: port(0, 0.01, 0) })),
      pin: autoMovieArchetypePart.AutoMovieArchetypePart.use(block(0.02, 0.04, 0.02, { foot: port(0, -0.02, 0), tip: port(0, 0.02, 0) })),
    },
    joins: { stem: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("plate", "seat"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("pin", "foot")) },
    ports: { foot: autoMovieArchetypePart.AutoMovieArchetypePart.ref("plate", "foot"), axle: autoMovieArchetypePart.AutoMovieArchetypePart.ref("pin", "tip") },
  });
  return autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
    base: "stand",
    uses: { stand: autoMovieArchetypePart.AutoMovieArchetypePart.use(stand), face: autoMovieArchetypePart.AutoMovieArchetypePart.use(face) },
    joins: { turn: autoMovieArchetypePart.AutoMovieArchetypePart.hinge(autoMovieArchetypePart.AutoMovieArchetypePart.ref("stand", "axle"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("face", "hub"), [-120, 120]) },
    ports: { base: autoMovieArchetypePart.AutoMovieArchetypePart.ref("stand", "foot"), mark: autoMovieArchetypePart.AutoMovieArchetypePart.ref("face", "mark") },
    controls: { turn: { joint: "turn" }, brake: { channel: "brake" } },
    rig: {
      channels: [{ id: "brake", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
      couplings: [{ type: "latch", id: "lock", locked: { of: "turn" }, by: { of: "brake" }, free: { least: 0, most: 0.5 } }],
    },
  });
}

/** A tyre on a flange that turns in a base and is guided by a second bearing. */
function axle(upper: number, secondHinge = false): IAutoMoviePartAssembly {
  const hub: IAutoMoviePartAssembly = autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
    base: "base",
    uses: {
      base: autoMovieArchetypePart.AutoMovieArchetypePart.use(block(0.4, 0.02, 0.4, { bearing: port(0, 0.01, 0), guide: port(0, -0.01, 0) })),
      flange: autoMovieArchetypePart.AutoMovieArchetypePart.use(block(0.1, 0.02, 0.1, { pivot: port(0, -0.01, 0), tail: port(0, -0.03, 0), face: port(0, 0.01, 0) })),
    },
    joins: secondHinge
      ? {
          spin: autoMovieArchetypePart.AutoMovieArchetypePart.hinge(autoMovieArchetypePart.AutoMovieArchetypePart.ref("base", "bearing"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("flange", "pivot"), "endless"),
          extraSpin: autoMovieArchetypePart.AutoMovieArchetypePart.hinge(autoMovieArchetypePart.AutoMovieArchetypePart.ref("base", "guide"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("flange", "tail"), "endless"),
        }
      : {
          spin: autoMovieArchetypePart.AutoMovieArchetypePart.hinge(autoMovieArchetypePart.AutoMovieArchetypePart.ref("base", "bearing"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("flange", "pivot"), "endless"),
        },
    ...(secondHinge
      ? {}
      : { guides: [{ a: autoMovieArchetypePart.AutoMovieArchetypePart.ref("base", "guide"), b: autoMovieArchetypePart.AutoMovieArchetypePart.ref("flange", "tail"), gap: 0.001 }] }),
    ports: { mount: autoMovieArchetypePart.AutoMovieArchetypePart.ref("flange", "face"), base: autoMovieArchetypePart.AutoMovieArchetypePart.ref("base", "guide") },
    controls: { spin: { joint: "spin" } },
  });
  const tyre: IAutoMoviePartLeaf = autoMovieArchetypePart.AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.3, inner: 0.02 }, { y: 0.2, outer: 0.3, inner: 0.02 }] },
      material: "rubber",
      weight: { type: "allocated", share: 1 },
    },
    ports: { seat: port(0, 0, 0), tread: port(0, 0, 0) },
  });
  return autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
    base: "hub",
    uses: { hub: autoMovieArchetypePart.AutoMovieArchetypePart.use(hub), tyre: autoMovieArchetypePart.AutoMovieArchetypePart.use(tyre) },
    joins: { mount: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("hub", "mount"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("tyre", "seat")) },
    controls: { spin: autoMovieArchetypePart.AutoMovieArchetypePart.ref("hub", "spin") },
    bands: {
      road: {
        at: autoMovieArchetypePart.AutoMovieArchetypePart.ref("tyre", "tread"), axis: autoMovieArchetypePart.AutoMovieArchetypePart.ref("hub", "spin"), coaxialGap: 0, coaxialAngle: 0,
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
    requireArchetypeFixture(session.update(autoMovieArchetypePart.AutoMovieArchetypePart.model("instrument", root)));
  const dial = (): IAutoMoviePartAssembly =>
    indicator(block(0.12, 0.01, 0.02, { hub: port(0, -0.005, 0), mark: port(0.05, 0.005, 0) }));
  const panel = (left: IAutoMoviePartUse, right: IAutoMoviePartUse, driven = "left"): IAutoMoviePartAssembly =>
    autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "panel",
      uses: {
        panel: autoMovieArchetypePart.AutoMovieArchetypePart.use(block(0.6, 0.02, 0.24, {
          left: port(-0.15, 0.01, 0), right: port(0.15, 0.01, 0), foot: port(0, -0.01, 0),
        })),
        left,
        right,
      },
      joins: {
        l: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("panel", "left"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("left", "base")),
        r: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("panel", "right"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("right", "base")),
      },
      controls: { lhs: autoMovieArchetypePart.AutoMovieArchetypePart.ref(driven, "turn"), rhs: autoMovieArchetypePart.AutoMovieArchetypePart.ref("right", "turn") },
      ports: {
        base: autoMovieArchetypePart.AutoMovieArchetypePart.ref("panel", "foot"),
        leftMark: autoMovieArchetypePart.AutoMovieArchetypePart.ref("left", "mark"),
        rightMark: autoMovieArchetypePart.AutoMovieArchetypePart.ref("right", "mark"),
      },
    });
  // Insert the complete panel twice into a parent rack through its forwarded base port.
  const twinConsole = (left: IAutoMoviePartUse, right: IAutoMoviePartUse): IAutoMoviePartAssembly => {
    const unit = panel(left, right);
    return autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "rack",
      uses: {
        rack: autoMovieArchetypePart.AutoMovieArchetypePart.use(block(1.4, 0.04, 0.3, {
          westBay: port(-0.35, 0.02, 0, "support"),
          eastBay: port(0.35, 0.02, 0, "support"),
        })),
        west: autoMovieArchetypePart.AutoMovieArchetypePart.use(unit),
        east: autoMovieArchetypePart.AutoMovieArchetypePart.use(unit),
      },
      joins: {
        mountWest: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("rack", "westBay"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("west", "base")),
        mountEast: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("rack", "eastBay"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("east", "base")),
      },
      controls: {
        westLhs: autoMovieArchetypePart.AutoMovieArchetypePart.ref("west", "lhs"),
        westRhs: autoMovieArchetypePart.AutoMovieArchetypePart.ref("west", "rhs"),
        eastLhs: autoMovieArchetypePart.AutoMovieArchetypePart.ref("east", "lhs"),
        eastRhs: autoMovieArchetypePart.AutoMovieArchetypePart.ref("east", "rhs"),
      },
    });
  };
  const row = (key: string, copies: readonly IAutoMoviePartCopy[], name = "row"): IAutoMoviePartUse =>
    autoMovieArchetypePart.AutoMovieArchetypePart.use(autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "rail",
      uses: {
        rail: autoMovieArchetypePart.AutoMovieArchetypePart.use(autoMovieArchetypePart.AutoMovieArchetypePart.frame({ root: port(0, 0, 0) })),
        [name]: autoMovieArchetypePart.AutoMovieArchetypePart.repeat(autoMovieArchetypePart.AutoMovieArchetypePart.use(dial()), copies),
      },
      joins: {},
      controls: { turn: autoMovieArchetypePart.AutoMovieArchetypePart.ref(name, "turn", key) },
    }));
  // Coupled leader/follower pair plus channel output on an assembly.
  const coupledPair = (followerDrive: "follower" | "independent"): IAutoMoviePartAssembly =>
    autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "plate",
      uses: {
        plate: autoMovieArchetypePart.AutoMovieArchetypePart.use(block(0.3, 0.02, 0.1, {
          leftPivot: port(-0.08, 0.01, 0, "support"),
          rightPivot: port(0.08, 0.01, 0, "support"),
        })),
        leaderArm: autoMovieArchetypePart.AutoMovieArchetypePart.use(block(0.1, 0.01, 0.02, { hub: port(0, -0.005, 0, "base") })),
        followerArm: autoMovieArchetypePart.AutoMovieArchetypePart.use(block(0.1, 0.01, 0.02, { hub: port(0, -0.005, 0, "base") })),
      },
      joins: {
        lead: autoMovieArchetypePart.AutoMovieArchetypePart.hinge(autoMovieArchetypePart.AutoMovieArchetypePart.ref("plate", "leftPivot"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("leaderArm", "hub"), [-90, 90], { drive: "independent" }),
        follow: autoMovieArchetypePart.AutoMovieArchetypePart.hinge(autoMovieArchetypePart.AutoMovieArchetypePart.ref("plate", "rightPivot"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("followerArm", "hub"), [-90, 90], { drive: followerDrive }),
      },
      controls: {
        lead: { joint: "lead" },
        follow: { joint: "follow" },
        lamp: { channel: "lamp" },
      },
      rig: {
        channels: [{ id: "lamp", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
        couplings: [
          {
            type: "sum",
            id: "mirror",
            terms: [
              { coordinate: { of: "follow" }, factor: 1 },
              { coordinate: { of: "lead" }, factor: 1 },
            ],
            range: { least: 0, most: 0 },
          },
        ],
      },
      outputs: [
        {
          channel: "lamp",
          factor: 1,
          rest: 0,
          to: { type: "light", light: "status", property: "emission" },
        },
      ],
    });
  // Incoming mounting port declared on a moving jaw rather than the fixed base.
  const movingJawMount = (): IAutoMoviePartAssembly =>
    autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "body",
      uses: {
        body: autoMovieArchetypePart.AutoMovieArchetypePart.use(block(0.2, 0.04, 0.2, { hinge: port(0, 0.02, 0, "support"), foot: port(0, -0.02, 0, "base") })),
        jaw: autoMovieArchetypePart.AutoMovieArchetypePart.use(block(0.15, 0.02, 0.08, { pin: port(0, -0.01, 0, "base"), gripBase: port(0, 0.01, 0, "base") })),
      },
      joins: { clamp: autoMovieArchetypePart.AutoMovieArchetypePart.hinge(autoMovieArchetypePart.AutoMovieArchetypePart.ref("body", "hinge"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("jaw", "pin"), [0, 45]) },
      ports: { base: autoMovieArchetypePart.AutoMovieArchetypePart.ref("jaw", "gripBase") },
      controls: { clamp: { joint: "clamp" } },
    });
  const west: IAutoMoviePartCopy = { key: "west", frame: { xyz: [-1, 0, 0], xyzw: [0, 0, 0, 1] } };
  const east: IAutoMoviePartCopy = { key: "east", frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] } };
  const dialRef: IAutoMovieCompilerReference<"part-model"> = {
    type: "reference",
    target: "part-model",
    id: "shared-dial",
  };
  const selfRef: IAutoMovieCompilerReference<"part-model"> = {
    type: "reference",
    target: "part-model",
    id: "instrument",
  };
  try {
    const shared: IAutoMoviePartUse = autoMovieArchetypePart.AutoMovieArchetypePart.use(dial());
    requireArchetypeFixture(session.add(autoMovieArchetypePart.AutoMovieArchetypePart.model("shared-dial", shared)));
    requireArchetypeFixture(session.add(autoMovieArchetypePart.AutoMovieArchetypePart.model("instrument", autoMovieArchetypePart.AutoMovieArchetypePart.use(panel(shared, shared)))));

    // One shared definition and two equal ones declare the same instrument, before and after a repeat of it.
    autoMovieArchetypePart.AutoMovieArchetypePart.repeat(shared, [west, east]);
    assert.equal(changes(autoMovieArchetypePart.AutoMovieArchetypePart.use(panel(shared, shared))), false);
    assert.equal(changes(autoMovieArchetypePart.AutoMovieArchetypePart.use(panel(autoMovieArchetypePart.AutoMovieArchetypePart.use(dial()), autoMovieArchetypePart.AutoMovieArchetypePart.use(dial())))), false);

    // Each of these is another declaration than the one before it, and the same one again is not.
    for (const next of [
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(panel(shared, shared, "right")),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(panel(shared, autoMovieArchetypePart.AutoMovieArchetypePart.use(dial(), { seed: 2 }))),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(twinConsole(shared, shared)),
      // Nested occurrence `a` containing `b` vs literal occurrence name `a/b` wrapping the same dial.
      () =>
        autoMovieArchetypePart.AutoMovieArchetypePart.use(
          autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
            base: "a",
            uses: {
              a: autoMovieArchetypePart.AutoMovieArchetypePart.use(
                autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
                  base: "b",
                  uses: { b: autoMovieArchetypePart.AutoMovieArchetypePart.use(dial()) },
                  joins: {},
                  controls: { turn: autoMovieArchetypePart.AutoMovieArchetypePart.ref("b", "turn") },
                }),
              ),
            },
            joins: {},
            controls: { turn: autoMovieArchetypePart.AutoMovieArchetypePart.ref("a", "turn") },
          }),
        ),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(autoMovieArchetypePart.AutoMovieArchetypePart.assemble({ base: "a/b", uses: { "a/b": autoMovieArchetypePart.AutoMovieArchetypePart.use(dial()) }, joins: {}, controls: { turn: autoMovieArchetypePart.AutoMovieArchetypePart.ref("a/b", "turn") } })),
      // Keyed copies, copy overrides, reordering, empty copies and duplicate copy keys.
      () => row("west", [west, east]),
      () => row("east", [west, east]),
      () => row("east", [east, west]),
      () => row("east", [west, { ...east, seed: 5, values: { angle: 15 } }]),
      () => row("east", [west, { ...east, seed: 5, values: { angle: 15 } }], "line"),
      () => row("east", [west, { ...west, seed: 3 }]),
      () => row("east", []),
      // Absent variant gated by `when`, shared part-model references, and recursive ancestor fixture.
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(panel(shared, autoMovieArchetypePart.AutoMovieArchetypePart.use(dial(), { when: { axis: "option", option: "dual" } }))),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(panel(autoMovieArchetypePart.AutoMovieArchetypePart.use(dialRef), autoMovieArchetypePart.AutoMovieArchetypePart.use(dialRef))),
      () =>
        autoMovieArchetypePart.AutoMovieArchetypePart.use(
          autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
            base: "self",
            uses: { self: autoMovieArchetypePart.AutoMovieArchetypePart.use(selfRef) },
            joins: {},
          }),
        ),
      // Follower drive vs independent drive with coupling and output.
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(coupledPair("follower")),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(coupledPair("independent")),
      // Incoming mounting port on a moving jaw.
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(movingJawMount()),
      // Guided bearing vs second hinge, rolling bands, forwarded bands and assembly mass budget.
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(axle(0.18, false)),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(axle(0.18, true)),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(axle(0.17, false)),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(autoMovieArchetypePart.AutoMovieArchetypePart.assemble({ base: "cart", uses: { cart: autoMovieArchetypePart.AutoMovieArchetypePart.use(axle(0.17, false)) }, joins: {}, bands: { road: autoMovieArchetypePart.AutoMovieArchetypePart.ref("cart", "road") } })),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});

test("resolves nested poses, rejects duplicate copy keys, cyclic references and incoming mounts on a moving jaw", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const dial = (): IAutoMoviePartAssembly =>
      indicator(
        block(0.12, 0.01, 0.02, {
          hub: port(0, -0.005, 0),
          mark: port(0.05, 0.005, 0),
        }),
      );
    const panel: IAutoMoviePartAssembly = autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "panel",
      uses: {
        panel: autoMovieArchetypePart.AutoMovieArchetypePart.use(
          block(0.6, 0.02, 0.24, {
            left: port(-0.15, 0.01, 0),
            right: port(0.15, 0.01, 0),
            foot: port(0, -0.01, 0),
          }),
        ),
        left: autoMovieArchetypePart.AutoMovieArchetypePart.use(dial()),
        right: autoMovieArchetypePart.AutoMovieArchetypePart.use(dial()),
      },
      joins: {
        l: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("panel", "left"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("left", "base")),
        r: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("panel", "right"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("right", "base")),
      },
      controls: { lhs: autoMovieArchetypePart.AutoMovieArchetypePart.ref("left", "turn"), rhs: autoMovieArchetypePart.AutoMovieArchetypePart.ref("right", "turn") },
      ports: {
        base: autoMovieArchetypePart.AutoMovieArchetypePart.ref("panel", "foot"),
        leftMark: autoMovieArchetypePart.AutoMovieArchetypePart.ref("left", "mark"),
        rightMark: autoMovieArchetypePart.AutoMovieArchetypePart.ref("right", "mark"),
      },
    });
    const twinConsole: IAutoMoviePartAssembly = autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "rack",
      uses: {
        rack: autoMovieArchetypePart.AutoMovieArchetypePart.use(
          block(1.4, 0.04, 0.3, {
            westBay: port(-0.35, 0.02, 0, "support"),
            eastBay: port(0.35, 0.02, 0, "support"),
          }),
        ),
        west: autoMovieArchetypePart.AutoMovieArchetypePart.use(panel),
        east: autoMovieArchetypePart.AutoMovieArchetypePart.use(panel),
      },
      joins: {
        mountWest: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("rack", "westBay"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("west", "base")),
        mountEast: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("rack", "eastBay"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("east", "base")),
      },
      ports: {
        westLeftMark: autoMovieArchetypePart.AutoMovieArchetypePart.ref("west", "leftMark"),
        eastRightMark: autoMovieArchetypePart.AutoMovieArchetypePart.ref("east", "rightMark"),
      },
      controls: {
        westLhs: autoMovieArchetypePart.AutoMovieArchetypePart.ref("west", "lhs"),
        eastRhs: autoMovieArchetypePart.AutoMovieArchetypePart.ref("east", "rhs"),
      },
    });
    const duplicateSource = { file: "panel.ts", line: 12, column: 3 };
    const duplicateCopyKeys: IAutoMoviePartAssembly = autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "rail",
      uses: {
        rail: autoMovieArchetypePart.AutoMovieArchetypePart.use(autoMovieArchetypePart.AutoMovieArchetypePart.frame({ root: port(0, 0, 0) })),
        row: autoMovieArchetypePart.AutoMovieArchetypePart.repeat(autoMovieArchetypePart.AutoMovieArchetypePart.use(dial()), [
          { key: "dup", frame: { xyz: [-1, 0, 0], xyzw: [0, 0, 0, 1] } },
          { key: "dup", frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] } },
        ]),
      },
      joins: {},
      controls: { turn: autoMovieArchetypePart.AutoMovieArchetypePart.ref("row", "turn", "dup") },
    });
    const cyclicSelf: IAutoMoviePartAssembly = autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "self",
      uses: {
        self: autoMovieArchetypePart.AutoMovieArchetypePart.use({ type: "reference", target: "part-model", id: "cyclic" }),
      },
      joins: {},
    });
    const movingJaw: IAutoMoviePartAssembly = autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "body",
      uses: {
        body: autoMovieArchetypePart.AutoMovieArchetypePart.use(
          block(0.2, 0.04, 0.2, {
            hinge: port(0, 0.02, 0, "support"),
            foot: port(0, -0.02, 0, "base"),
          }),
        ),
        jaw: autoMovieArchetypePart.AutoMovieArchetypePart.use(
          block(0.15, 0.02, 0.08, {
            pin: port(0, -0.01, 0, "base"),
            gripBase: port(0, 0.01, 0, "base"),
          }),
        ),
      },
      joins: {
        clamp: autoMovieArchetypePart.AutoMovieArchetypePart.hinge(autoMovieArchetypePart.AutoMovieArchetypePart.ref("body", "hinge"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("jaw", "pin"), [0, 45]),
      },
      ports: { base: autoMovieArchetypePart.AutoMovieArchetypePart.ref("jaw", "gripBase") },
      controls: { clamp: { joint: "clamp" } },
    });
    const mountedOnJaw: IAutoMoviePartAssembly = autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "bench",
      uses: {
        bench: autoMovieArchetypePart.AutoMovieArchetypePart.use(block(0.5, 0.04, 0.5, { seat: port(0, 0.02, 0, "support") })),
        vise: autoMovieArchetypePart.AutoMovieArchetypePart.use(movingJaw),
      },
      joins: {
        bolt: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("bench", "seat"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("vise", "base")),
      },
    });

    requireArchetypeFixture(
      compiler.parts.replace([
        autoMovieArchetypePart.AutoMovieArchetypePart.model("twin-console", autoMovieArchetypePart.AutoMovieArchetypePart.use(twinConsole)),
        autoMovieArchetypePart.AutoMovieArchetypePart.model("dup-keys", autoMovieArchetypePart.AutoMovieArchetypePart.use(duplicateCopyKeys), duplicateSource),
        autoMovieArchetypePart.AutoMovieArchetypePart.model("cyclic", autoMovieArchetypePart.AutoMovieArchetypePart.use(cyclicSelf)),
        autoMovieArchetypePart.AutoMovieArchetypePart.model("jaw-mount", autoMovieArchetypePart.AutoMovieArchetypePart.use(mountedOnJaw)),
      ]),
    );

    const reader = requireArchetypeFixture(
      compiler.parts.prepare("twin-console", {
        ports: ["westLeftMark", "eastRightMark"],
        controls: ["westLhs", "eastRhs"],
      }),
    );
    try {
      const rest = requireArchetypeFixture(reader.pose({}));
      const turned = requireArchetypeFixture(reader.pose({ westLhs: 90 }));
      // Rack top at y = +0.02, panel bottom at -0.01 => panel center at +0.03,
      // west bay at x = -0.35, left dial at x = -0.15, mark at +0.05 => (-0.45, 0.11, 0) at rest.
      assert.equal(nclose(rest.ports.westLeftMark!.xyz[0], -0.45, 1e-6), true);
      assert.equal(nclose(rest.ports.westLeftMark!.xyz[1], 0.11, 1e-6), true);
      assert.equal(nclose(turned.ports.westLeftMark!.xyz[0], -0.5, 1e-6), true);
      assert.equal(nclose(turned.ports.westLeftMark!.xyz[2], -0.05, 1e-6), true);
      // Uncommanded sibling eastRightMark stays unchanged.
      assert.deepEqual(turned.ports.eastRightMark, rest.ports.eastRightMark);
    } finally {
      reader.close();
    }

    const dupResult = compiler.parts.prepare("dup-keys", {
      ports: [],
      controls: ["turn"],
    });
    assert.ok(!dupResult.success);
    assert.ok(dupResult.errors.some((error) =>
      error.domain === "compiler" && error.sources.some(({ file, line, column }) =>
        file === duplicateSource.file && line === duplicateSource.line && column === duplicateSource.column)),
    JSON.stringify(dupResult.errors));

    const cycleResult = compiler.parts.prepare("cyclic", {
      ports: [],
      controls: [],
    });
    assert.equal(cycleResult.success, false);

    const jawResult = compiler.parts.prepare("jaw-mount", {
      ports: [],
      controls: [],
    });
    assert.equal(jawResult.success, false);
  } finally {
    compiler.close();
  }
});

test("compiles a third-party production indicator panel through public SDK roots (AC10)", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const publicPort = (x: number, y: number, z: number): IAutoMoviePartPort => ({
      frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] },
      accepts: "both",
    });
    const publicBlock = (
      width: number,
      height: number,
      depth: number,
      ports: Readonly<Record<string, IAutoMoviePartPort>>,
    ): IAutoMoviePart =>
      AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width, height, depth },
          weight: { type: "density", kgPerM3: 500 },
        },
        ports,
      });

    const plate: IAutoMoviePart = publicBlock(0.16, 0.02, 0.16, {
      foot: publicPort(0, -0.01, 0),
      seat: publicPort(0, 0.01, 0),
    });
    const pin: IAutoMoviePart = publicBlock(0.02, 0.04, 0.02, {
      foot: publicPort(0, -0.02, 0),
      tip: publicPort(0, 0.02, 0),
    });
    const stand: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
      base: "plate",
      uses: { plate: AutoMovieArchetypePart.use(plate), pin: AutoMovieArchetypePart.use(pin) },
      joins: {
        stem: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("plate", "seat"),
          AutoMovieArchetypePart.ref("pin", "foot"),
        ),
      },
      ports: {
        foot: AutoMovieArchetypePart.ref("plate", "foot"),
        axle: AutoMovieArchetypePart.ref("pin", "tip"),
      },
    });
    const buildIndicator = (face: IAutoMoviePart): IAutoMoviePartAssembly =>
      AutoMovieArchetypePart.assemble({
        base: "stand",
        uses: { stand: AutoMovieArchetypePart.use(stand), face: AutoMovieArchetypePart.use(face) },
        joins: {
          turn: AutoMovieArchetypePart.hinge(
            AutoMovieArchetypePart.ref("stand", "axle"),
            AutoMovieArchetypePart.ref("face", "hub"),
            [-120, 120],
          ),
        },
        ports: {
          base: AutoMovieArchetypePart.ref("stand", "foot"),
          mark: AutoMovieArchetypePart.ref("face", "mark"),
        },
        controls: { turn: { joint: "turn" } },
      });

    const stockFace: IAutoMoviePart = publicBlock(0.12, 0.01, 0.02, {
      hub: publicPort(0, -0.005, 0),
      mark: publicPort(0.05, 0.005, 0),
    });
    const thirdPartyFace: IAutoMoviePart = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: 0.18, height: 0.01, depth: 0.02 },
        material: "brass",
        weight: { type: "measured", kg: 0.5 },
      },
      ports: {
        hub: publicPort(0, -0.005, 0),
        mark: publicPort(0.08, 0.005, 0),
      },
    });
    const panel: IAutoMoviePart = publicBlock(0.6, 0.02, 0.24, {
      foot: publicPort(0, -0.01, 0),
      left: publicPort(-0.15, 0.01, 0),
      right: publicPort(0.15, 0.01, 0),
    });
    const composePair = (face: IAutoMoviePart, forwardBase: boolean): IAutoMoviePartAssembly => {
      const dial: IAutoMoviePartAssembly = buildIndicator(face);
      return AutoMovieArchetypePart.assemble({
        base: "panel",
        uses: {
          panel: AutoMovieArchetypePart.use(panel),
          left: AutoMovieArchetypePart.use(dial),
          right: AutoMovieArchetypePart.use(dial),
        },
        joins: {
          l: AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref("panel", "left"),
            AutoMovieArchetypePart.ref("left", "base"),
          ),
          r: AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref("panel", "right"),
            AutoMovieArchetypePart.ref("right", "base"),
          ),
        },
        controls: {
          lhs: AutoMovieArchetypePart.ref("left", "turn"),
          rhs: AutoMovieArchetypePart.ref("right", "turn"),
        },
        ports: {
          ...(forwardBase ? { base: AutoMovieArchetypePart.ref("panel", "foot") } : {}),
          leftMark: AutoMovieArchetypePart.ref("left", "mark"),
          rightMark: AutoMovieArchetypePart.ref("right", "mark"),
        },
      });
    };

    const stockModel: IAutoMoviePartModel = AutoMovieArchetypePart.model(
      "instrument",
      AutoMovieArchetypePart.use(composePair(stockFace, true)),
    );
    const customModel: IAutoMoviePartModel = AutoMovieArchetypePart.model(
      "custom-instrument",
      AutoMovieArchetypePart.use(composePair(thirdPartyFace, true)),
    );
    const missingInwardBase: IAutoMoviePartModel = AutoMovieArchetypePart.model(
      "broken-nested",
      AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.assemble({
          base: "frame",
          uses: {
            frame: AutoMovieArchetypePart.use(
              AutoMovieArchetypePart.frame({ mount: publicPort(0, 0, 0) }),
            ),
            unit: AutoMovieArchetypePart.use(composePair(stockFace, false)),
          },
          joins: {
            attach: AutoMovieArchetypePart.fixed(
              AutoMovieArchetypePart.ref("frame", "mount"),
              AutoMovieArchetypePart.ref("unit", "base"),
            ),
          },
        }),
      ),
    );

    requireArchetypeFixture(
      compiler.parts.replace([stockModel, customModel, missingInwardBase]),
    );

    // Stock instrument: 1.44 + 2*(0.256 + 0.008 + 0.012) = 1.992 kg.
    const stockProps = requireArchetypeFixture(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "instrument" },
        { type: "properties" },
      ),
    );
    assert.ok(stockProps !== null);
    assert.equal(nclose(stockProps.mass, 1.992, 1e-9), true);

    // Third-party face replaces 0.012 kg face with 0.5 kg face twice => 1.992 + 2*(0.5 - 0.012) = 2.968 kg.
    const customProps = requireArchetypeFixture(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "custom-instrument" },
        { type: "properties" },
      ),
    );
    assert.ok(customProps !== null);
    assert.equal(nclose(customProps.mass, 2.968, 1e-9), true);

    const request = {
      ports: ["leftMark", "rightMark"],
      controls: ["lhs", "rhs"],
    };
    const stockReader = requireArchetypeFixture(
      compiler.parts.prepare("instrument", request),
    );
    const customReader = requireArchetypeFixture(
      compiler.parts.prepare("custom-instrument", request),
    );
    try {
      const rest = requireArchetypeFixture(stockReader.pose({}));
      assert.equal(nclose(rest.ports.leftMark!.xyz[0], -0.1, 1e-9), true);
      assert.equal(nclose(rest.ports.leftMark!.xyz[1], 0.08, 1e-9), true);
      assert.equal(nclose(rest.ports.leftMark!.xyz[2], 0, 1e-9), true);
      assert.equal(nclose(rest.ports.rightMark!.xyz[0], 0.2, 1e-9), true);

      const quarterTurn = requireArchetypeFixture(
        stockReader.pose({ lhs: 90 }),
      );
      assert.equal(nclose(quarterTurn.ports.leftMark!.xyz[0], -0.15, 1e-9), true);
      assert.equal(nclose(quarterTurn.ports.leftMark!.xyz[1], 0.08, 1e-9), true);
      assert.equal(nclose(quarterTurn.ports.leftMark!.xyz[2], -0.05, 1e-9), true);
      assert.equal(nclose(quarterTurn.ports.rightMark!.xyz[0], 0.2, 1e-9), true);

      const customTurn = requireArchetypeFixture(
        customReader.pose({ lhs: 90 }),
      );
      assert.equal(nclose(customTurn.ports.leftMark!.xyz[0], -0.15, 1e-9), true);
      assert.equal(nclose(customTurn.ports.leftMark!.xyz[2], -0.08, 1e-9), true);
      assert.equal(nclose(customTurn.ports.rightMark!.xyz[0], 0.23, 1e-9), true);
    } finally {
      stockReader.close();
      customReader.close();
    }

    // Missing inward base port produces a scoped diagnostic finding.
    const missingBase = compiler.parts.prepare("broken-nested", {
      ports: [],
      controls: [],
    });
    assert.equal(missingBase.success, false);
    assert.ok(missingBase.errors.length > 0);
  } finally {
    compiler.close();
  }
});

type BoundLoft = IAutoMovieModelDeclaration.IBind<IAutoMovieConstructionLoft, string>;
type BoundBoundary = IAutoMovieModelDeclaration.IBind<IAutoMoviePartBoundary, string>;

/** Build a four-knot section outline around origin with optional crease mark on +u. */
function ringOutline(
  radius: IAutoMovieModelDeclaration.IExpression<string>,
  crease = false,
): BoundLoft["loops"][number]["sections"][number]["outline"] {
  const neg: IAutoMovieModelDeclaration.IExpression<string> = {
    operator: "*",
    left: -1,
    right: radius,
  };
  return [
    { point: [radius, 0], ...(crease ? { corner: true, mark: "spine" } : { mark: "east" }) },
    { point: [0, radius], mark: "north" },
    { point: [neg, 0], mark: "west" },
    { point: [0, neg], mark: "south" },
  ];
}

/** Build a coaxial cylinder or tapered loft bound to symbolic draw dimensions. */
function cylinderLoft(
  name: string,
  bottomRadius: IAutoMovieModelDeclaration.IExpression<string>,
  topRadius: IAutoMovieModelDeclaration.IExpression<string>,
  height: number,
  options?: {
    readonly crease?: boolean;
    readonly boreRadius?: number;
    readonly guideOffset?: number;
  },
): BoundLoft {
  const outerLoop: BoundLoft["loops"][number] = {
    name: "outer",
    sections: [
      { station: 0, outline: ringOutline(bottomRadius, options?.crease) },
      { station: height, outline: ringOutline(topRadius, options?.crease) },
    ],
    ...(options?.guideOffset !== undefined
      ? {
          guides: [
            {
              mark: options.crease ? "spine" : "east",
              points: [{ station: height / 2, point: [options.guideOffset, 0] }],
            },
          ],
        }
      : {}),
  };
  const holeLoops: BoundLoft["loops"][number][] =
    options?.boreRadius !== undefined
      ? [
          {
            name: "bore",
            hole: true,
            sections: [
              { station: 0, outline: ringOutline(options.boreRadius) },
              { station: height, outline: ringOutline(options.boreRadius) },
            ],
          },
        ]
      : [];
  return {
    type: "loft",
    name,
    axis: { type: "level", origin: null },
    loops: [outerLoop, ...holeLoops],
  };
}

/** Wrap a loft drawing and matching visual boundary on a cylindrical leaf solid. */
function loftedLeaf(
  profile: BoundLoft,
  boundary: Omit<BoundBoundary, "feature" | "profile">,
): IAutoMoviePartLeaf {
  return autoMovieArchetypePart.AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: { dimension: "radius" }, inner: 0 },
          { y: 0.1, outer: { dimension: "radius" }, inner: 0 },
        ],
      },
      material: boundary.material,
      weight: { type: "density", kgPerM3: 1000 },
    },
    ports: {
      bottom: port(0, 0, 0, "base"),
      top: port(0, 0.1, 0, "support"),
    },
    drawing: profile,
    boundaries: {
      join: {
        feature: "drawing",
        profile,
        ...boundary,
      },
      ...(profile.loops.some((loop) => loop.hole)
        ? {
            bore: {
              feature: "drawing",
              profile,
              loop: "bore",
              end: boundary.end,
              strip: boundary.strip,
              cap: boundary.cap,
              material: boundary.material,
              uv: boundary.uv,
            },
          }
        : {}),
    },
  });
}

test("retains both boundary targets and continuity tolerances", () => {
  const session = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(autoMovieArchetypePart.AutoMovieArchetypePart.model("seam-fixture", root)));
  const r = { dimension: "radius" } as const;
  const r45: IAutoMovieModelDeclaration.IExpression<string> = {
    operator: "+",
    left: r,
    right: 0.1,
  };

  // Coaxial straight cylinders vs 45-degree taper meeting the same ring at zero strip.
  const straightLower = loftedLeaf(cylinderLoft("lower", r, r, 0.1), {
    loop: "outer",
    end: "last",
    strip: 0,
    cap: "remove",
    material: "steel",
    uv: "continuous",
  });
  const straightUpper = loftedLeaf(cylinderLoft("upper", r, r, 0.1), {
    loop: "outer",
    end: "first",
    strip: 0,
    cap: "remove",
    material: "steel",
    uv: "continuous",
  });
  const taperedUpper = loftedLeaf(cylinderLoft("taper45", r, r45, 0.1), {
    loop: "outer",
    end: "first",
    strip: 0,
    cap: "remove",
    material: "steel",
    uv: "continuous",
  });
  const g1Strict: IAutoMoviePartSeamPolicy = { continuity: "G1", distance: 0, angle: 1 };
  const g0Zero: IAutoMoviePartSeamPolicy = { continuity: "G0", distance: 0 };

  const joined = (
    upper: IAutoMoviePartLeaf,
    policy: IAutoMoviePartSeamPolicy | null,
    options?: {
      readonly aTarget?: [string, string];
      readonly bTarget?: [string, string];
      readonly lowerDetail?: "low" | "high";
      readonly upperDetail?: "low" | "high";
    },
  ): IAutoMoviePartAssembly => {
    const [aUse, aName] = options?.aTarget ?? ["lower", "join"];
    const [bUse, bName] = options?.bTarget ?? ["upper", "join"];
    return autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "lower",
      uses: {
        lower: autoMovieArchetypePart.AutoMovieArchetypePart.use(straightLower, { detail: options?.lowerDetail ?? "high" }),
        upper: autoMovieArchetypePart.AutoMovieArchetypePart.use(upper, { detail: options?.upperDetail ?? "high" }),
      },
      joins: {
        mate: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("lower", "top"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("upper", "bottom")),
      },
      ports: {
        base: autoMovieArchetypePart.AutoMovieArchetypePart.ref("lower", "bottom"),
        tip: autoMovieArchetypePart.AutoMovieArchetypePart.ref("upper", "top"),
      },
      boundaries: {
        lowerRim: autoMovieArchetypePart.AutoMovieArchetypePart.ref("lower", "join"),
        upperRim: autoMovieArchetypePart.AutoMovieArchetypePart.ref("upper", "join"),
      },
      ...(policy !== null ? { seams: [autoMovieArchetypePart.AutoMovieArchetypePart.seam(autoMovieArchetypePart.AutoMovieArchetypePart.ref(aUse, aName), autoMovieArchetypePart.AutoMovieArchetypePart.ref(bUse, bName), policy)] } : {}),
    });
  };

  // Handle with deliberate marked crease, through bore hole, guide curve and explicit branch patch.
  const handleLower = loftedLeaf(
    cylinderLoft("handle-lower", r, r, 0.1, { crease: true, boreRadius: 0.01, guideOffset: 0.045 }),
    { loop: "outer", end: "last", strip: 0.005, cap: "remove", material: "wood", uv: "split" },
  );
  const handleUpper = loftedLeaf(
    cylinderLoft("handle-upper", r, r, 0.1, { crease: true, boreRadius: 0.01, guideOffset: 0.045 }),
    { loop: "outer", end: "first", strip: 0.005, cap: "remove", material: "wood", uv: "split" },
  );
  const branchPatch = loftedLeaf(cylinderLoft("branch-patch", r, r, 0.04), {
    loop: "outer",
    end: "first",
    strip: 0.01,
    cap: "keep",
    material: "brass",
    uv: "split",
  });
  const creasedHandle = (withSeam: boolean): IAutoMoviePartAssembly =>
    autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "lower",
      uses: {
        lower: autoMovieArchetypePart.AutoMovieArchetypePart.use(handleLower, { detail: "high" }),
        upper: autoMovieArchetypePart.AutoMovieArchetypePart.use(handleUpper, { detail: "high" }),
        patch: autoMovieArchetypePart.AutoMovieArchetypePart.use(branchPatch, { detail: "high" }),
      },
      joins: {
        shaft: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("lower", "top"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("upper", "bottom")),
        collar: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("upper", "top"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("patch", "bottom")),
      },
      boundaries: { branch: autoMovieArchetypePart.AutoMovieArchetypePart.ref("patch", "join") },
      ...(withSeam
        ? {
            seams: [
              autoMovieArchetypePart.AutoMovieArchetypePart.seam(autoMovieArchetypePart.AutoMovieArchetypePart.ref("lower", "join"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("upper", "join"), g0Zero),
              autoMovieArchetypePart.AutoMovieArchetypePart.seam(autoMovieArchetypePart.AutoMovieArchetypePart.ref("lower", "bore"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("upper", "bore"), g0Zero),
            ],
          }
        : {}),
    });

  // Imported asset exposing a mapped visual boundary on a named link and feature.
  const concreteProfile: IAutoMovieConstructionLoft = {
    type: "loft",
    name: "imported-rim",
    axis: { type: "level", origin: null },
    loops: [
      {
        name: "outer",
        sections: [
          {
            station: 0,
            outline: [
              { point: [0.05, 0], mark: "east" },
              { point: [0, 0.05], mark: "north" },
              { point: [-0.05, 0], mark: "west" },
              { point: [0, -0.05], mark: "south" },
            ],
          },
          {
            station: 0.1,
            outline: [
              { point: [0.05, 0], mark: "east" },
              { point: [0, 0.05], mark: "north" },
              { point: [-0.05, 0], mark: "west" },
              { point: [0, -0.05], mark: "south" },
            ],
          },
        ],
      },
    ],
  };
  const importedSource: IAutoMovieSuppliedModel = {
    type: "supplied-model",
    id: "imported-flange",
    source: {
      type: "asset",
      model: {
        name: "imported-flange",
        origin: "imported",
        parts: [],
        body: null,
        materials: [],
        asset: null,
      },
    },
  };
  const importedFlange = (feature: string): IAutoMoviePartImport =>
    autoMovieArchetypePart.AutoMovieArchetypePart.supplied({
      source: importedSource,
      ports: { base: { ...port(0, 0, 0, "base"), link: "flange" } },
      boundaries: {
        rim: {
          link: "flange",
          feature,
          profile: concreteProfile,
          loop: "outer",
          end: "first",
          strip: 0,
          cap: "remove",
          material: "steel",
          uv: "continuous",
        },
      },
    });

  try {
    requireArchetypeFixture(
      session.add(autoMovieArchetypePart.AutoMovieArchetypePart.model("seam-fixture", autoMovieArchetypePart.AutoMovieArchetypePart.use(joined(straightUpper, g1Strict)))),
    );
    assert.equal(changes(autoMovieArchetypePart.AutoMovieArchetypePart.use(joined(straightUpper, g1Strict))), false);

    // Every change to boundary target, continuity, tolerances, cap/strip/uv, detail, taper, or import feature is distinct.
    for (const next of [
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(joined(straightUpper, { continuity: "G1", distance: 0.001, angle: 1 })),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(joined(straightUpper, { continuity: "G1", distance: 0.001, angle: 2 })),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(joined(straightUpper, g0Zero)),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(joined(straightUpper, null)),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(joined(straightUpper, g1Strict, { aTarget: ["upper", "join"], bTarget: ["lower", "join"] })),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(joined(straightUpper, g1Strict, { lowerDetail: "low", upperDetail: "high" })),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(joined(straightUpper, g1Strict, { lowerDetail: "low", upperDetail: "low" })),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(joined(taperedUpper, g1Strict)),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(joined(taperedUpper, g0Zero)),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(creasedHandle(true)),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(creasedHandle(false)),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(importedFlange("mesh-rim")),
      () => autoMovieArchetypePart.AutoMovieArchetypePart.use(importedFlange("mesh-collar")),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }

    // Changing visual appearance with a protruding high-detail loft cannot alter physical dimensions, mass or sites.
    const protrudingLoft: IAutoMovieConstructionLoft = {
      type: "loft",
      name: "protruding-shell",
      axis: { type: "level", origin: null },
      loops: [
        {
          name: "outer",
          sections: [
            {
              station: -0.1,
              outline: [
                { point: [0.08, 0] },
                { point: [0, 0.08] },
                { point: [-0.08, 0] },
                { point: [0, -0.08] },
              ],
            },
            {
              station: 0.25,
              outline: [
                { point: [0.08, 0] },
                { point: [0, 0.08] },
                { point: [-0.08, 0] },
                { point: [0, -0.08] },
              ],
            },
          ],
        },
      ],
    };
    const visualLeaf: IAutoMoviePartLeaf = autoMovieArchetypePart.AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: 0.1, height: 0.2, depth: 0.3 },
        material: "wood",
        weight: { type: "measured", kg: 3 },
      },
      ports: { top: port(0, 0.1, 0, "support") },
      drawing: protrudingLoft,
      boundaries: {
        cap: {
          feature: "drawing",
          profile: protrudingLoft,
          loop: "outer",
          end: "last",
          strip: 0,
          cap: "keep",
          material: "wood",
          uv: "split",
        },
      },
    });
    const basePhysical: IAutoMovieModelDeclaration = {
      type: "model",
      id: "physical-invariance",
      name: "physical-invariance",
      draw: { family: "invariance", seed: 1, units: {} },
      parts: [{ id: "core", shape: visualLeaf.element.shape, color: "#808080" }],
      connections: [{ parent: { part: null }, child: { part: "core" } }],
      sites: [{ id: "top", at: { part: "core", align: { y: "max" } } }],
      physics: { mass: 3, material: "wood" },
    };
    const plainCompiled = requireArchetypeFixture(session.model.compile(basePhysical));
    const drawnCompiled = requireArchetypeFixture(
      session.model.compile({
        ...basePhysical,
        id: "physical-invariance-drawn",
        drawings: [{ part: "core", form: protrudingLoft }],
      }),
    );
    assert.ok(plainCompiled.model.properties !== null && drawnCompiled.model.properties !== null);
    assert.ok(Math.abs(plainCompiled.model.properties.mass - 3) <= 1e-12);
    assert.ok(Math.abs(drawnCompiled.model.properties.mass - plainCompiled.model.properties.mass) <= 1e-12);
    const plainTop = plainCompiled.model.affordances.find((place) => place.id === "top");
    const drawnTop = drawnCompiled.model.affordances.find((place) => place.id === "top");
    assert.ok(plainTop !== undefined && drawnTop !== undefined);
    assert.ok(Math.abs(plainTop.frame.translation.y - 0.1) <= 1e-12);
    assert.ok(Math.abs(drawnTop.frame.translation.y - plainTop.frame.translation.y) <= 1e-12);
  } finally {
    session.close();
  }
});

test("realizes coaxial cylinder G1 seam at zero strip and rejects 45-degree taper G1 seam", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const draw: IAutoMovieModelDraw<"radius"> = {
      family: "seam-cylinders",
      seed: 1,
      units: { radius: "m" },
      fixed: { radius: 0.05 },
    };
    const r = { dimension: "radius" } as const;
    const r45: IAutoMovieModelDeclaration.IExpression<string> = {
      operator: "+",
      left: r,
      right: 0.1,
    };
    const straightLower = loftedLeaf(cylinderLoft("lower", r, r, 0.1), {
      loop: "outer",
      end: "last",
      strip: 0,
      cap: "remove",
      material: "steel",
      uv: "continuous",
    });
    const straightUpper = loftedLeaf(cylinderLoft("upper", r, r, 0.1), {
      loop: "outer",
      end: "first",
      strip: 0,
      cap: "remove",
      material: "steel",
      uv: "continuous",
    });
    const taperedUpper = loftedLeaf(cylinderLoft("taper45", r, r45, 0.1), {
      loop: "outer",
      end: "first",
      strip: 0,
      cap: "remove",
      material: "steel",
      uv: "continuous",
    });
    const g1Strict: IAutoMoviePartSeamPolicy = {
      continuity: "G1",
      distance: 0,
      angle: 1,
    };
    const buildJoined = (
      id: string,
      upper: IAutoMoviePartLeaf,
      lowerDetail: "low" | "high",
      upperDetail: "low" | "high",
    ): IAutoMoviePartModel =>
      autoMovieArchetypePart.AutoMovieArchetypePart.model(
        id,
        autoMovieArchetypePart.AutoMovieArchetypePart.use(
          autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
            base: "lower",
            uses: {
              lower: autoMovieArchetypePart.AutoMovieArchetypePart.use(straightLower, { detail: lowerDetail }),
              upper: autoMovieArchetypePart.AutoMovieArchetypePart.use(upper, { detail: upperDetail }),
            },
            joins: {
              stack: autoMovieArchetypePart.AutoMovieArchetypePart.fixed(autoMovieArchetypePart.AutoMovieArchetypePart.ref("lower", "top"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("upper", "bottom")),
            },
            ports: {
              bottom: autoMovieArchetypePart.AutoMovieArchetypePart.ref("lower", "bottom"),
              top: autoMovieArchetypePart.AutoMovieArchetypePart.ref("upper", "top"),
            },
            seams: [
              autoMovieArchetypePart.AutoMovieArchetypePart.seam(autoMovieArchetypePart.AutoMovieArchetypePart.ref("lower", "join"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("upper", "join"), g1Strict),
            ],
          }),
          { draw },
        ),
      );

    requireArchetypeFixture(
      compiler.parts.replace([
        buildJoined("coaxial-low", straightUpper, "low", "low"),
        buildJoined("coaxial-high", straightUpper, "high", "high"),
        buildJoined("coaxial-mixed", straightUpper, "high", "low"),
        buildJoined("taper-high", taperedUpper, "high", "high"),
      ]),
    );

    // Coaxial straight cylinders realize G1 seam cleanly at zero strip with identical physical mass/ports across detail modes.
    const highAppearance = requireArchetypeFixture(
      compiler.parts.appearance("coaxial-high"),
    );
    const lowAppearance = requireArchetypeFixture(
      compiler.parts.appearance("coaxial-low"),
    );
    assert.ok(highAppearance.parts.length >= 2);
    assert.ok(lowAppearance.parts.length >= 2);

    const lowProps = requireArchetypeFixture(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "coaxial-low" },
        { type: "properties" },
      ),
    );
    const highProps = requireArchetypeFixture(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "coaxial-high" },
        { type: "properties" },
      ),
    );
    assert.ok(lowProps !== null && highProps !== null);
    assert.equal(nclose(lowProps.mass, highProps.mass, 1e-12), true);

    // 45-degree taper meeting cylinder at zero strip fails strict 1-degree G1 policy while retaining base drawings.
    const taperResult = compiler.parts.appearance("taper-high");
    assert.equal(taperResult.success, false);
    assert.ok(taperResult.errors.length > 0);
    assert.ok(taperResult.value !== null && taperResult.value.parts.length >= 2);

    // Mixed detail (high + low) reports unsatisfied seam request while keeping separate drawings.
    const mixedResult = compiler.parts.appearance("coaxial-mixed");
    assert.equal(mixedResult.success, false);
    assert.ok(mixedResult.errors.length > 0);
    assert.ok(mixedResult.value !== null && mixedResult.value.parts.length >= 2);
  } finally {
    compiler.close();
  }
});

test("repeat preserves an existing course for conflict diagnosis even with empty copies", () => {
  const post = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.04, height: 0.2, depth: 0.04 },
      material: "wood", weight: { type: "measured", kg: 0.5 },
    },
    ports: { base: port(0, -0.1, 0) },
  });
  const line = AutoMovieArchetypePart.use(post, {
    course: {
      shape: { type: "line", along: "x", align: "center" },
      count: 2, spacing: 0.4, keys: ["west", "east"],
    },
  });
  const rack = (posts: IAutoMoviePartUse) => AutoMovieArchetypePart.assemble({
    base: "rail",
    uses: { rail: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ root: port(0, 0, 0) })), posts },
    joins: {},
  });
  const compiler = new AutoMovieCompiler();
  try {
    for (const copies of [[], [{ key: "third" }]]) {
      const both = AutoMovieArchetypePart.repeat(line, copies);
      assert.deepEqual(both.course, line.course);
      assert.deepEqual(both.copies, copies);
      const root = AutoMovieArchetypePart.use(rack(both));
      const model = AutoMovieArchetypePart.model("rack", root);
      assert.deepEqual(model, { type: "part-model", id: "rack", root });
      const result = compiler.model.compile(model);
      assert.ok(!result.success);
      assert.ok(result.errors.some((error) =>
        error.domain === "compiler" && error.kind === "conflict" &&
        error.segments.slice(-3).join(".") === "uses.posts.course" && error.value === "posts"),
      JSON.stringify(result.errors));
    }
  } finally {
    compiler.close();
  }
  assert.equal(line.copies, undefined);
  readPart(rack(line), (row) => assert.equal(row.weigh().mass, 1));
});

test("sets separate nonzero homes for a pivot and a carriage carrying the same arm", () => {
  const rail = autoMovieArchetypePart.AutoMovieArchetypePart.frame({ pivot: port(0, 0, 0), track: port(1, 0, 0) });
  const arm = autoMovieArchetypePart.AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.04, height: 0.04, depth: 0.4 },
      material: "wood", weight: { type: "measured", kg: 0.75 },
    },
    ports: { base: port(0, 0, -0.2), tip: port(0, 0, 0.2) },
  });
  const original = autoMovieArchetypePart.AutoMovieArchetypePart.repeat(autoMovieArchetypePart.AutoMovieArchetypePart.use(arm), [{ key: "old" }]);
  for (const copies of [[{ key: "swing" }, { key: "slide" }], [{ key: "slide" }, { key: "swing" }]]) {
    const pair = autoMovieArchetypePart.AutoMovieArchetypePart.assemble({
      base: "rail",
      uses: { rail: autoMovieArchetypePart.AutoMovieArchetypePart.use(rail), arms: autoMovieArchetypePart.AutoMovieArchetypePart.repeat(original, copies) },
      joins: {
        turn: AutoMovieArchetypePart.hinge(autoMovieArchetypePart.AutoMovieArchetypePart.ref("rail", "pivot"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("arms", "base", "swing"), [0, 180], { home: 90 }),
        lift: AutoMovieArchetypePart.slide(autoMovieArchetypePart.AutoMovieArchetypePart.ref("rail", "track"), autoMovieArchetypePart.AutoMovieArchetypePart.ref("arms", "base", "slide"), [0, 0.5], { home: 0.2 }),
      },
      ports: { left: autoMovieArchetypePart.AutoMovieArchetypePart.ref("arms", "tip", "swing"), right: autoMovieArchetypePart.AutoMovieArchetypePart.ref("arms", "tip", "slide") },
      controls: { turn: { joint: "turn" }, lift: { joint: "lift" } },
    });
    assert.deepEqual(pair.joins.turn, {
      type: "hinge", from: { use: "rail", name: "pivot" }, to: { use: "arms", name: "base", key: "swing" },
      range: [0, 180], home: 90,
    });
    assert.deepEqual(pair.joins.lift, {
      type: "slide", from: { use: "rail", name: "track" }, to: { use: "arms", name: "base", key: "slide" },
      range: [0, 0.5], home: 0.2,
    });
    readPart(pair, (body) => {
      assert.equal(body.weigh().mass, 1.5);
      body.stands("left", [0, 0, 0.4]);
      body.stands("right", [1, 0, 0.4]);
      body.shifts("left", { turn: 0 }, [-0.4, 0, -0.4]);
      body.shifts("left", { turn: 180 }, [0.4, 0, -0.4]);
      body.shifts("right", { lift: 0 }, [0, -0.2, 0]);
      body.shifts("right", { lift: 0.5 }, [0, 0.3, 0]);
      body.refuses({ turn: -1 }, { turn: 181 }, { lift: -0.01 }, { lift: 0.51 });
    });
  }
  assert.deepEqual(original.copies, [{ key: "old" }]);
});
