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
import { gapOf, measurePartGaps } from "../../../../internal/test/part-changes/measurePartGaps";
import { readPartFindings } from "../../../../internal/test/part-changes/readPartFindings";
import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFrame } from "../../../../templates/mechanisms/AutoMovieArchetypeFrame";

const IDENTITY = [0, 0, 0, 1] as const;
const ORIGIN = { xyz: [0, 0, 0], xyzw: IDENTITY } as const;
const SOCKET = { xyz: [0.3, 0.2, 0.1], xyzw: IDENTITY } as const;
const SPARE = { xyz: [0.7, 0.2, 0.1], xyzw: IDENTITY } as const;
const FACE = { xyz: [0, 0.05, 0], xyzw: IDENTITY } as const;
const MOUNT = { frame: ORIGIN, accepts: "both" } as const;

function filling(kg: number, width: number = 0.1): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height: 0.1, depth: 0.1 },
      material: "wood",
      color: "#997733",
      roughness: 0.5,
      weight: { type: "measured", kg },
    },
    ports: { root: MOUNT },
    sites: { face: { frame: FACE, surface: { type: "point" } } },
  });
}

type SlotPart = IAutoMoviePart | ReturnType<typeof AutoMovieArchetypePart.use>;

interface ISlottedOptions {
  readonly withUnit?: boolean;
  readonly withSibling?: boolean;
  readonly demand?: { mount: string; maxSize?: { x?: number; y?: number; z?: number } };
  readonly publish?: boolean;
}

function slotted(part?: SlotPart, options: ISlottedOptions = {}): IAutoMoviePartAssembly {
  const { withUnit = true, withSibling = true, demand = { mount: "root" }, publish = true } = options;
  return AutoMovieArchetypeFrame.part({
    base: "base",
    body: AutoMovieArchetypePart.frame({
      socket: { frame: SOCKET, accepts: "both" },
      spare: { frame: SPARE, accepts: "both" },
    }),
    members: {
      ...(withUnit && part !== undefined
        ? {
            unit: {
              part,
              demand,
              at: AutoMovieArchetypePart.ref("base", "socket"),
              ...(publish ? { publish: { ports: { mount: "root" }, sites: { touch: "face" } } } : {}),
            },
          }
        : {}),
      ...(withSibling
        ? {
            sibling: {
              part: filling(0.25, 0.2),
              demand: { mount: "root" },
              at: AutoMovieArchetypePart.ref("base", "spare"),
              publish: { sites: { sibling: "face" } },
            },
          }
        : {}),
    },
  });
}

test("offset socket and supplied sites place inline, use and registered references identically", () => {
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
      assert.equal(product.weight?.mass, 1);
      assert.ok(Math.abs((product.bounds?.size.x ?? 0) - 0.55) <= 8 * Number.EPSILON * 0.55);
      assert.ok(Math.abs((product.bounds?.size.y ?? 0) - 0.1) <= 8 * Number.EPSILON * 0.1);
      assert.ok(Math.abs((product.bounds?.size.z ?? 0) - 0.1) <= 8 * Number.EPSILON * 0.1);
      assert.deepEqual(product.ports?.mount?.xyz, [SOCKET.xyz[0], SOCKET.xyz[1], SOCKET.xyz[2]]);
      assert.deepEqual(product.ports?.mount?.xyzw, [...IDENTITY]);
      const touch = product.sites?.find(({ id }) => id === "touch");
      assert.ok(touch !== undefined);
      assert.deepEqual(touch.frame.translation, { x: SOCKET.xyz[0], y: SOCKET.xyz[1] + FACE.xyz[1], z: SOCKET.xyz[2] });
      const sibling = product.sites?.find(({ id }) => id === "sibling");
      assert.ok(sibling !== undefined);
      assert.deepEqual(sibling.frame.translation, { x: SPARE.xyz[0], y: SPARE.xyz[1] + FACE.xyz[1], z: SPARE.xyz[2] });
    }
    assert.deepEqual(used.solids, inline.solids);
    assert.deepEqual(reference.solids, inline.solids);
    assert.deepEqual(used.weight, inline.weight);
    assert.deepEqual(reference.weight, inline.weight);
    assert.deepEqual(used.sites, inline.sites);
    assert.deepEqual(reference.sites, inline.sites);
    // Contact points alone do not establish the gap; measure the actual rest separation.
    assert.ok(inline.solids !== null);
    const keys = Object.keys(inline.solids);
    const unitKey = keys.find((key) => key === "unit" || key.endsWith("/unit") || key.endsWith(":unit"));
    const siblingKey = keys.find((key) => key === "sibling" || key.endsWith("/sibling") || key.endsWith(":sibling"));
    assert.ok(unitKey !== undefined && siblingKey !== undefined, JSON.stringify(keys));
    const gap = measurePartGaps(inline.solids, [[unitKey, siblingKey]]);
    assert.equal(gap.success, true, JSON.stringify(gap.reasons));
    const measured = gapOf(gap.gaps, unitKey, siblingKey);
    assert.ok(measured !== null);
    assert.ok(Math.abs(measured - 0.25) <= 8 * Number.EPSILON * 0.25, `gap ${measured}`);
  } finally {
    compiler.close();
  }
});

test("slot names map roles, replacement preserves siblings and omission removes dependents", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const mapped = readPartProducts(compiler, slotted(
      AutoMovieArchetypePart.use(filling(0.5), {
        slot: { names: { ports: { socket: "root" }, sites: { touch: "face" } } },
      }),
      { demand: { mount: "socket" } },
    ));
    assert.deepEqual(mapped.errors, []);
    assert.deepEqual(mapped.ports?.mount?.xyz, [SOCKET.xyz[0], SOCKET.xyz[1], SOCKET.xyz[2]]);
    assert.ok(mapped.sites?.some(({ id }) => id === "touch"));

    const original = readPartProducts(compiler, slotted(filling(0.5, 0.1)));
    const replaced = readPartProducts(compiler, slotted(filling(0.5, 0.2)));
    assert.deepEqual(original.errors, []);
    assert.deepEqual(replaced.errors, []);
    const solidOf = (product: typeof original, name: string) => {
      const key = Object.keys(product.solids ?? {}).find((entry) =>
        entry === name || entry.endsWith(`/${name}`) || entry.endsWith(`:${name}`));
      return key === undefined ? undefined : product.solids?.[key];
    };
    const massOf = (product: typeof original, name: string) => {
      const key = Object.keys(product.masses ?? {}).find((entry) =>
        entry === name || entry.endsWith(`/${name}`) || entry.endsWith(`:${name}`));
      return key === undefined ? undefined : product.masses?.[key];
    };
    assert.ok(solidOf(original, "sibling") !== undefined);
    assert.ok(solidOf(original, "unit") !== undefined);
    assert.deepEqual(solidOf(replaced, "sibling"), solidOf(original, "sibling"));
    assert.deepEqual(massOf(replaced, "sibling"), massOf(original, "sibling"));
    assert.deepEqual(replaced.ports, original.ports);
    assert.deepEqual(replaced.sites, original.sites);
    assert.equal(replaced.weight?.mass, original.weight?.mass);
    assert.notDeepEqual(solidOf(replaced, "unit"), solidOf(original, "unit"));

    const withoutSibling = readPartProducts(compiler, slotted(filling(0.5, 0.1), { withSibling: false }));
    assert.deepEqual(withoutSibling.errors, []);
    assert.equal(withoutSibling.weight?.mass, 0.5);
    assert.equal(solidOf(withoutSibling, "sibling"), undefined);
    assert.equal(withoutSibling.sites?.some(({ id }) => id === "sibling"), false);

    const withoutUnit = readPartProducts(compiler, slotted(undefined, { withUnit: false, publish: false }));
    assert.deepEqual(withoutUnit.errors, []);
    assert.equal(withoutUnit.weight?.mass, 0.25);
    assert.equal(withoutUnit.ports?.mount, undefined);
    assert.equal(withoutUnit.sites?.some(({ id }) => id === "touch"), false);
    assert.ok(solidOf(withoutUnit, "sibling") !== undefined);
  } finally {
    compiler.close();
  }
});

test("missing and oversized fillings keep their parts with complete ordered findings", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const valid = readPartFindings(compiler, slotted(filling(0.5)), {}, { ports: ["mount"], controls: [] });
    assert.deepEqual(valid.admission, { errors: [], warnings: [], ran: true });
    assert.deepEqual(valid.compile, { errors: [], warnings: [], ran: true });
    assert.deepEqual(valid.prepare, { errors: [], warnings: [], ran: true });
    assert.deepEqual(valid.pose, { errors: [], warnings: [], ran: true });
    assert.deepEqual(valid.products.errors, []);

    const missingPart = slotted(AutoMovieArchetypePart.use(filling(0.5)), { demand: { mount: "absent" } });
    const missing = readPartProducts(compiler, missingPart);
    assert.ok(missing.errors.some(({ kind, path }) => kind === "reference" && path.includes("slot")));
    assert.equal(missing.weight?.mass, 0.75);
    assert.ok(missing.solids !== null);
    const missingFindings = readPartFindings(compiler, missingPart, {}, { ports: ["mount"], controls: [] });
    const missingErrors = [
      {
        severity: "error",
        domain: "compiler",
        producer: "model.assembly",
        kind: "reference",
        path: "$.root.joins.unit.to.name",
        segments: ["root", "joins", "unit", "to", "name"],
        value: "absent",
        reason: "Child \"unit\" exposes no port \"absent\".",
      },
      {
        severity: "error",
        domain: "compiler",
        producer: "model.assembly",
        kind: "reference",
        path: "$.root.part.uses.unit.slot.demand.mount",
        segments: ["root", "part", "uses", "unit", "slot", "demand", "mount"],
        value: "absent",
        reason: "Slot mount \"absent\" requires port \"absent\", which is not published by this filling. Published ports: root.",
      },
    ];
    assert.deepEqual(missingFindings.admission, { errors: [], warnings: [], ran: true });
    assert.deepEqual(missingFindings.compile, { errors: missingErrors, warnings: [], ran: true });
    assert.deepEqual(missingFindings.prepare, { errors: missingErrors, warnings: [], ran: true });
    assert.deepEqual(missingFindings.pose, { errors: [], warnings: [], ran: true });
    assert.deepEqual(missingFindings.products.warnings, []);
    assert.deepEqual(
      missingFindings.products.errors.filter((finding, index, list) => !list.slice(0, index).some((previous) => JSON.stringify(previous) === JSON.stringify(finding))),
      missingErrors,
      "every product request repeats the same complete ordered findings",
    );

    const oversizedPart = slotted(filling(0.5, 0.5), { demand: { mount: "root", maxSize: { x: 0.2 } } });
    const oversized = readPartProducts(compiler, oversizedPart);
    assert.ok(oversized.errors.some(({ kind, path, value }) =>
      kind === "range" && path.endsWith("maxSize.x") && value === 0.5));
    assert.ok(Math.abs((oversized.bounds?.size.x ?? 0) - 0.75) <= 8 * Number.EPSILON * 0.75);
    assert.equal(oversized.weight?.mass, 0.75);
    const oversizedFindings = readPartFindings(compiler, oversizedPart, {}, { ports: ["mount"], controls: [] });
    const oversizedErrors = [{
      severity: "error",
      domain: "compiler",
      producer: "model.assembly",
      kind: "range",
      path: "$.root.part.uses.unit.slot.demand.maxSize.x",
      segments: ["root", "part", "uses", "unit", "slot", "demand", "maxSize", "x"],
      value: 0.5,
      reason: "Filling extent along slot X is 0.5 m, exceeding slot bound 0.2 m.",
    }];
    assert.deepEqual(oversizedFindings.admission, { errors: [], warnings: [], ran: true });
    assert.deepEqual(oversizedFindings.compile, { errors: oversizedErrors, warnings: [], ran: true });
    assert.deepEqual(oversizedFindings.prepare, { errors: oversizedErrors, warnings: [], ran: true });
    assert.deepEqual(oversizedFindings.pose, { errors: [], warnings: [], ran: true });
    assert.deepEqual(oversizedFindings.products.warnings, []);
    assert.deepEqual(
      oversizedFindings.products.errors.filter((finding, index, list) => !list.slice(0, index).some((previous) => JSON.stringify(previous) === JSON.stringify(finding))),
      oversizedErrors,
    );
  } finally {
    compiler.close();
  }
});

test("a decoded supplied asset fills a template slot through supplied() at the offset socket", () => {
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
    ports: { root: { link: "root", frame: ORIGIN, accepts: "both" } },
    sites: { face: { link: "root", frame: FACE, surface: { type: "point" } } },
  });
  const model = AutoMovieArchetypePart.model("slotted", AutoMovieArchetypePart.use(slotted(imported, { withSibling: false })));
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
      assert.deepEqual(pose.ports.mount?.xyz, [SOCKET.xyz[0], SOCKET.xyz[1], SOCKET.xyz[2]]);
    } finally {
      prepared.close();
    }
  } finally {
    compiler.close();
  }
});
