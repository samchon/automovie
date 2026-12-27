import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerReference,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSource,
  IAutoMoviePartAssembly,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartImport,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartPort,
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
  // 1. 0.1 x 0.2 x 0.3 m box of density 500 kg/m^3 -> analytic volume 0.006 m^3 -> 3 kg.
  const densityKgPerM3 = 500;
  const blockLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.2, depth: 0.3 },
      material: "wood",
      weight: { type: "density", kgPerM3: densityKgPerM3 },
    },
    ports: {
      base: {
        ...port(0, -0.1, 0, "base"),
        fit: { spec: "iso-pilot", radius: 0.01, clearance: [0, 0.0005] },
      },
      top: port(0, 0.1, 0, "support"),
    },
  });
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
  const compiledBox = requireArchetypeFixture(compiler.model.compile(box));
  const extent = requireArchetypeFixture(
    compiler.model.product(compiledBox, { type: "restExtent" }),
  );
  const volume =
    (extent.max.x - extent.min.x) *
    (extent.max.y - extent.min.y) *
    (extent.max.z - extent.min.z);
  assert.ok(Math.abs(volume * densityKgPerM3 - 3) <= 1e-9);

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
