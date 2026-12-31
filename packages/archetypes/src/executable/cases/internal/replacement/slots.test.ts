import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFrame } from "../../../../templates/mechanisms/AutoMovieArchetypeFrame";

const FRAME = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const MOUNT = { frame: FRAME, accepts: "both" } as const;

function filling(kg: number, width: number = 0.1): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height: 0.1, depth: 0.1 },
      material: "wood",
      weight: { type: "measured", kg },
    },
    ports: { root: MOUNT },
    sites: { face: { frame: FRAME, surface: { type: "point" } } },
  });
}

type SlotPart = IAutoMoviePart | ReturnType<typeof AutoMovieArchetypePart.use>;

function slotted(
  part: SlotPart,
  demand: { mount: string; maxSize?: { x?: number; y?: number; z?: number } } = { mount: "root" },
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeFrame.part({
    base: "base",
    body: AutoMovieArchetypePart.frame({ socket: MOUNT }),
    members: {
      unit: {
        part,
        demand,
        at: AutoMovieArchetypePart.ref("base", "socket"),
        publish: { ports: { mount: "root" }, sites: { touch: "face" } },
      },
    },
  });
}

test("inline, part use and registered references fill one slot with the same mass and bounds", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const inline = readPartProducts(compiler, slotted(filling(0.75)));
    const used = readPartProducts(compiler, slotted(AutoMovieArchetypePart.use(filling(0.75))));
    const registered = AutoMovieArchetypePart.model("unit", AutoMovieArchetypePart.use(filling(0.75)));
    const reference = readPartProducts(compiler, slotted(
      AutoMovieArchetypePart.use({ type: "reference", target: "part-model", id: "unit" }),
    ), {}, [registered]);
    for (const product of [inline, used, reference]) {
      assert.deepEqual(product.errors, []);
      assert.equal(product.weight?.mass, 0.75);
      assert.ok(Math.abs((product.bounds?.size.x ?? 0) - 0.1) < 1e-9);
      assert.ok(product.sites?.some(({ id }) => id === "touch"));
      assert.ok(product.ports !== null && Object.hasOwn(product.ports, "mount"));
    }
    assert.deepEqual(used.solids, inline.solids);
    assert.deepEqual(reference.solids, inline.solids);
    assert.deepEqual(used.weight, inline.weight);
    assert.deepEqual(reference.weight, inline.weight);
  } finally {
    compiler.close();
  }
});

test("slot names map roles and missing or oversized fillings keep their part with a finding", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const mapped = readPartProducts(compiler, slotted(
      AutoMovieArchetypePart.use(filling(0.5), {
        slot: { names: { ports: { socket: "root" }, sites: { touch: "face" } } },
      }),
      { mount: "socket" },
    ));
    assert.deepEqual(mapped.errors, []);
    assert.ok(mapped.sites?.some(({ id }) => id === "touch"));

    const missing = readPartProducts(compiler, slotted(
      AutoMovieArchetypePart.use(filling(0.5)),
      { mount: "absent" },
    ));
    assert.ok(missing.errors.some(({ kind, path }) => kind === "reference" && path.includes("slot")));
    assert.equal(missing.weight?.mass, 0.5);
    assert.ok((missing.solids !== null));

    const oversized = readPartProducts(compiler, slotted(filling(0.5, 0.5), { mount: "root", maxSize: { x: 0.2 } }));
    assert.ok(oversized.errors.some(({ kind, path, value }) =>
      kind === "range" && path.endsWith("maxSize.x") && value === 0.5));
    assert.ok(Math.abs((oversized.bounds?.size.x ?? 0) - 0.5) < 1e-9);
    assert.equal(oversized.weight?.mass, 0.5);
  } finally {
    compiler.close();
  }
});

test("a decoded supplied asset fills a template slot through supplied()", () => {
  const asset: IAutoMovieSuppliedModel = {
    type: "supplied-model",
    id: "asset",
    source: {
      type: "asset",
      model: {
        name: "asset",
        origin: "imported",
        images: [],
        parts: [{
          id: "shell",
          name: "shell",
          attachedBone: null,
          transform: null,
          material: "paint",
          geometry: { type: "primitive", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
        }],
        materials: [{
          id: "paint", name: "paint",
          baseColor: { r: 0.5, g: 0.5, b: 0.5, a: 1, hex: null },
          metallic: 0, roughness: 0.5, emissive: null, opacity: 1, baseColorTexture: null,
        }],
        body: null,
        asset: null,
      },
    },
  };
  const imported = AutoMovieArchetypePart.supplied({
    source: asset,
    ports: { root: { link: "root", frame: FRAME, accepts: "both" } },
    sites: { face: { link: "root", frame: FRAME, surface: { type: "point" } } },
  });
  const model = AutoMovieArchetypePart.model("slotted", AutoMovieArchetypePart.use(slotted(imported)));
  const compiler = new AutoMovieCompiler();
  try {
    requireArchetypeFixture(compiler.replace([asset, model]));
    const scene = requireArchetypeFixture(compiler.parts.appearance("slotted"));
    assert.ok(scene.parts.length > 0);
    const prepared = requireArchetypeFixture(compiler.parts.prepare("slotted", {
      ports: ["mount"],
      controls: [],
    }));
    try {
      const pose = requireArchetypeFixture(prepared.pose({}));
      assert.deepEqual(pose.ports.mount?.xyz, [0, 0, 0]);
    } finally {
      prepared.close();
    }
  } finally {
    compiler.close();
  }
});
