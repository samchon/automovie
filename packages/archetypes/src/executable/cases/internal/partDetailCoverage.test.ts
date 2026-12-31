import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieModel,
  IAutoMovieModelPlace,
  IAutoMoviePart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeLoadMount } from "../../../models/animals/equid/AutoMovieArchetypeLoadMount";
import { AutoMovieArchetypePart } from "../../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeWateringCan } from "../../../models/props/container/AutoMovieArchetypeWateringCan";
import { AutoMovieArchetypeBasketballHoop } from "../../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import type { IPartDetailCheck } from "./IPartDetailCheck";
import { checkPartDetailCoverage } from "./checkPartDetailCoverage";
import { collectCommittedPartFamilies } from "./collectCommittedPartFamilies";
import { comparePartPhysics } from "./comparePartPhysics";
import { drawsJoinedBodies } from "./drawsJoinedBodies";
import { partSurfaceDigest } from "./partSurfaceDigest";
import { readArchetypeMigration } from "./readArchetypeMigration";

const OWNERS = ["AC31", "AC32", "AC33", "AC34", "AC35", "AC36", "AC37", "AC38", "AC39"] as const;

/** Choices of a group, unless one family alone has more. */
const GROUP: number = 30;

const BASE_PORT = {
  frame: { xyz: [0, 0, 0] as const, xyzw: [0, 0, 0, 1] as const },
  accepts: "base" as const,
};

function plainBox(): IAutoMoviePart {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.1, depth: 0.1 },
      weight: { type: "density", kgPerM3: 500 },
    },
    ports: { base: BASE_PORT },
  });
}

function detailedBox(): IAutoMoviePart {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.1, depth: 0.2 },
      weight: { type: "density", kgPerM3: 500 },
    },
    ports: { base: BASE_PORT },
    // It reaches every side of the box.
    drawing: {
      type: "revolve",
      profile: [
        { x: 0.08, y: -0.05 },
        { x: 0.1, y: 0 },
        { x: 0.08, y: 0.05 },
      ],
    },
  });
}

function invalidHighDrawingBox(): IAutoMoviePart {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.1, depth: 0.1 },
      weight: { type: "density", kgPerM3: 500 },
    },
    ports: { base: BASE_PORT },
    // Single-point revolve profile fails high appearance compilation while retaining the low base box.
    drawing: {
      type: "revolve",
      profile: [{ x: 0.05, y: 0 }],
    },
  });
}

function meshModel(
  positions: readonly number[],
  indices: readonly number[],
  r: number,
  g: number,
  b: number,
): IAutoMovieModel {
  return {
    id: "mesh",
    name: "mesh",
    origin: "generated",
    body: null,
    asset: null,
    materials: [
      {
        id: "mat",
        name: "mat",
        baseColor: { r, g, b, a: 1, hex: null },
        metallic: 0,
        roughness: 0.5,
        emissive: null,
        opacity: 1,
        baseColorTexture: null,
      },
    ],
    parts: [
      {
        id: "body",
        name: "body",
        material: "mat",
        attachedBone: null,
        transform: null,
        geometry: {
          type: "mesh",
          mesh: {
            positions: new Float32Array(positions),
            normals: null,
            uvs: null,
            indices: new Uint32Array(indices),
            skin: null,
          },
        },
      },
    ],
    affordances: [],
    lights: [],
  };
}

describe("part low-vs-high detail inventory coverage", (): void => {
  test("only the counted leaf with a paired drawing may share a drawn edge", () => {
    const form = {
      type: "revolve",
      profile: [{ x: 0.04, y: -0.05 }, { x: 0.04, y: 0.05 }],
    } as const;
    const part = AutoMovieArchetypePart.assemble({
      base: "stand",
      uses: {
        stand: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
          base: BASE_PORT,
          mount0: { frame: BASE_PORT.frame, accepts: "support" },
          mount1: { frame: { ...BASE_PORT.frame, xyz: [0.3, 0, 0] }, accepts: "support" },
        })),
      },
      ports: { base: AutoMovieArchetypePart.ref("stand", "base") },
      joins: {},
      groups: [{
        index: "pad",
        count: { name: "pads", value: 2, least: 1, reason: "The stand holds a pad." },
        each: {
          uses: { "pad{pad}": AutoMovieArchetypePart.use(plainBox()) },
          joins: { "mount{pad}": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("stand", "mount{pad}"), AutoMovieArchetypePart.ref("pad{pad}", "base")) },
        },
        atFirst: {
          childDrawings: {
            "pad{pad}": {
              type: "group",
              bodies: [{ form, offset: { x: -0.05 } }, { form, offset: { x: 0.05 } }],
            },
          },
        },
        atLast: { childDrawings: { "pad{pad}": form } },
      }],
    });
    const fixture = openPartFixture({ stand: AutoMovieArchetypePart.use(part, { detail: "high" }) });
    try {
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("stand"));
      assert.ok(appearance);
      const expand = AutoMovieGeometryModel.createPartGroupReader();
      assert.equal(appearance.parts.length, 2);
      const joined = Object.fromEntries(appearance.parts.map(({ id, geometry }) => {
        assert.equal(geometry.type, "mesh", id);
        return [id.split(":")[0], drawsJoinedBodies(part, id, expand)];
      }));
      assert.deepEqual(joined, { pad0: true, pad1: false });
    } finally {
      fixture.close();
    }
  });

  for (const count of [8, 16]) {
    test(`isolates a refused registration among ${count} declarations`, () => {
      let builds = 0;
      const report = checkPartDetailCoverage(Array.from({ length: count }, (_, index) => ({
        key: `case${index}`,
        owner: "AC36" as const,
        target: "AC36:Box",
        build: () => {
          builds++;
          const part = detailedBox();
          // A Date cannot be a field of a registered plain declaration.
          return index === 3 ? { ...part, stamp: new Date(0) } : part;
        },
      })));
      assert.equal(builds, count);
      assert.deepEqual(report.findings.map(({ kind, key }) => ({ kind, key })), [
        { kind: "compile-error", key: "case3" },
      ]);
      assert.equal(report.differing, count - 1);
    });

    test(`checks ${count} ordinary declarations without throwing brand getters`, () => {
      const getters = ([ [Map, "size"], [Set, "size"], [ArrayBuffer, "byteLength"] ] as const)
        .map(([{ prototype }, name]) => Object.getOwnPropertyDescriptor(prototype, name)!.get!);
      let refused = 0;
      try {
        for (const getter of getters)
          Object.defineProperty(getter, "call", {
            configurable: true,
            value(value: unknown) {
              try {
                return Reflect.apply(getter, value, []);
              } catch (error) {
                refused++;
                throw error;
              }
            },
          });
        const report = checkPartDetailCoverage(Array.from({ length: count }, (_, index) => ({
          key: `case${index}`,
          owner: "AC36" as const,
          target: "AC36:Box",
          build: detailedBox,
        })));
        assert.deepEqual(report.findings, []);
        assert.equal(report.differing, count);
        assert.equal(refused, 0);
        assert.throws(() => getters[0]!.call({}), TypeError);
        assert.equal(refused, 1);
      } finally {
        for (const getter of getters) Reflect.deleteProperty(getter, "call");
      }
    });
  }

  test("names the case of every public choice", () => {
    const { inventory } = readArchetypeMigration();
    const named = new Map<string, Set<string>>();
    for (const { key, choice = "default" } of collectCommittedPartFamilies()) {
      const names = named.get(key) ?? new Set();
      named.set(key, names);
      assert.ok(!names.has(choice), `${key} names ${choice} twice`);
      names.add(choice);
    }
    const missing = inventory.flatMap(({ module, exportName, method, variants }) => {
      const key = `${module}#${exportName}.${method}`;
      const names = named.get(key);
      if (names === undefined) return [];
      const stated = new Set([...names].flatMap((name) => name.split(/ (?=\w+=)/)));
      return variants
        // A matter changes the weight and the color alone.
        .filter((variant) => variant !== "default" && !variant.startsWith("matter="))
        .filter((variant) => !stated.has(variant))
        .map((variant) => `${exportName}.${method} ${variant}`);
    });
    // The parameters of these parts have no such input. Only `create` reads it.
    assert.deepEqual(missing.sort(), [
      "AutoMovieArchetypeBow.part sizes=published",
      "AutoMovieArchetypeBow.part sizes=specimen",
      "AutoMovieArchetypeCannon.part sizes=published",
      "AutoMovieArchetypeCannon.part sizes=specimen",
      "AutoMovieArchetypeHolster.part flap=true",
      "AutoMovieArchetypeHolster.part sizes=published",
      "AutoMovieArchetypeHolster.part sizes=specimen",
      "AutoMovieArchetypeLongGun.part sizes=published",
      "AutoMovieArchetypeLongGun.part sizes=specimen",
      "AutoMovieArchetypeMagazine.part model=published",
      "AutoMovieArchetypeMagazine.part model=specimen",
      "AutoMovieArchetypePracticeBaton.part model=specimen",
      "AutoMovieArchetypeStageCasing.part model=specimen",
      "AutoMovieArchetypeStageCasing.part model=springfield",
      "AutoMovieArchetypeWeaponRack.part model=specimen",
      "AutoMovieArchetypeWeaponRack.part sizes=published",
      "AutoMovieArchetypeWeaponRack.part sizes=specimen",
    ]);
    const chair = named.get(
      "models/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.part",
    );
    assert.ok(chair?.has("kind=selfPropelled") && chair.has("kind=transport"), [...(chair ?? [])].join(", "));
  });

  test("draws the loaded mount with its two independent loads", () => {
    const subject = collectCommittedPartFamilies().find((s) => s.target === "AC34:LoadMount.create");
    assert.ok(subject);
    const report = checkPartDetailCoverage([subject]);
    assert.deepEqual(report.findings, []);
    assert.equal(report.differing, 1);
    const fixture = openPartFixture({ paired: subject.build() });
    try {
      assert.equal(fixture.weigh("paired").mass, 30);
      assertTriple(fixture.port("paired", "leftOuter").at, [0.48, 0, 0], "left pack");
      assertTriple(fixture.port("paired", "rightOuter").at, [-0.48, 0, 0], "right pack");
    } finally {
      fixture.close();
    }
  });

  test("leaves both sockets and the pad on a bare mount without inventing matter", () => {
    const bare = AutoMovieArchetypeLoadMount.part({ halfSpan: 0.2, padLength: 0.3 });
    const fixture = openPartFixture({
      low: AutoMovieArchetypePart.use(bare, { detail: "low" }),
      high: AutoMovieArchetypePart.use(bare, { detail: "high" }),
    });
    try {
      for (const id of ["low", "high"]) {
        const ref = { type: "reference", target: "part-model", id } as const;
        assert.deepEqual(fixture.sites(id), ["pad"]);
        assertTriple(fixture.port(id, "leftMount").at, [0.2, 0, 0], "left socket");
        assertTriple(fixture.port(id, "rightMount").at, [-0.2, 0, 0], "right socket");
        const { model, parts } = fixture.compiler;
        assert.equal(requireArchetypeFixture(model.product(ref, { type: "properties" })), null);
        assert.deepEqual(Object.keys(requireArchetypeFixture(model.product(ref, { type: "solids" }))), []);
        const appearance = parts.appearance(id);
        assert.ok(!appearance.success);
        assert.deepEqual(appearance.errors.map((error) => error.kind), ["missing"]);
        assert.match(appearance.errors[0]!.reason, /No part of the model .* is drawn/);
      }
    } finally {
      fixture.close();
    }
  });

  test("renders the full thickness band of the basketball backboard", () => {
    const report = checkPartDetailCoverage([0.0118, 0.01265, 0.0135].map((thickness) => ({
      key: `backboard-${thickness}`,
      owner: "AC35" as const,
      target: "AC35:BasketballHoop",
      build: () => AutoMovieArchetypeBasketballHoop.part({ thickness }),
    })));
    assert.deepEqual(report.findings, []);
    assert.equal(report.differing, 3);
  });

  test("points each rim grip away from the centre and along its own tangent", () => {
    const fixture = openPartFixture({ hoop: AutoMovieArchetypeBasketballHoop.part({ hold: 30 }) });
    try {
      for (const [name, sign] of [["leftRimGrip", 1], ["rightRimGrip", -1], ["rimGrip", 0]] as const) {
        const { out, along } = fixture.port("hoop", name);
        const cosine = sign === 0 ? 1 : Math.sqrt(3) / 2;
        assertTriple(out, [sign / 2, 0, cosine], name);
        assertTriple(along, [cosine, 0, -sign / 2], name);
      }
    } finally {
      fixture.close();
    }
  });

  test("preserves the watering can's fill opening on thin covers", () => {
    const report = checkPartDetailCoverage([0.002, 0.003, 0.004].map((wallThickness) => ({
      key: `watering-can-${wallThickness}`,
      owner: "AC36" as const,
      target: "AC36:WateringCan",
      build: () => AutoMovieArchetypeWateringCan.part({ wallThickness }),
    })));
    assert.deepEqual(report.findings, []);
    assert.equal(report.differing, 3);
    // Read the cover alone so the body, rose and handles cannot hide a filled bore.
    const cover = AutoMovieArchetypeWateringCan.part({ wallThickness: 0.003 }).uses["cover"]!;
    const fixture = openPartFixture({ cover: { ...cover, detail: "high" } });
    try {
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("cover"));
      assert.ok(appearance !== null);
      let bore = Infinity;
      let rim = 0;
      for (const { geometry } of appearance.parts) {
        assert.ok(geometry.type === "mesh");
        const { positions } = geometry.mesh;
        for (let i = 0; i < positions.length; i += 3) {
          const radius = Math.hypot(positions[i]!, positions[i + 2]!);
          bore = Math.min(bore, radius);
          rim = Math.max(rim, radius);
        }
      }
      assert.ok(Math.abs(bore - 0.045) <= 1e-6, `fill radius ${bore}`);
      assert.ok(Math.abs(rim - 0.097) <= 1e-6, `cover radius ${rim}`);
    } finally {
      fixture.close();
    }
  });

  test("rejects equal low and high detail surfaces unless justified in inventory", (): void => {
    const report: IPartDetailCheck.IReport = checkPartDetailCoverage([
      {
        key: "models/test/PlainUnjustified.ts#PlainUnjustified.part",
        owner: "AC36",
        target: "AC36:PlainUnjustified",
        build: plainBox,
      },
      {
        key: "models/test/PlainJustified.ts#PlainJustified.part",
        owner: "AC36",
        target: "AC36:PlainJustified",
        sameDetailReason: "Simple rectangular block has no finer geometric detail.",
        build: plainBox,
      },
      {
        key: "models/test/DetailedPart.ts#DetailedPart.part",
        owner: "AC36",
        target: "AC36:DetailedPart",
        build: detailedBox,
      },
      {
        key: "models/test/StaleReason.ts#StaleReason.part",
        owner: "AC36",
        target: "AC36:StaleReason",
        sameDetailReason: "Stale excuse even though high drawing exists.",
        build: detailedBox,
      },
    ]);

    assert.equal(report.checked, 4);
    assert.equal(report.differing, 2);
    assert.equal(report.justifiedEqual, 1);
    assert.equal(report.unjustifiedEqual, 1);
    assert.deepEqual(
      report.findings.map(({ kind, key }) => ({ kind, key })),
      [
        {
          kind: "equal-detail",
          key: "models/test/PlainUnjustified.ts#PlainUnjustified.part",
        },
        {
          kind: "stale-same-detail-reason",
          key: "models/test/StaleReason.ts#StaleReason.part",
        },
      ],
    );
  });

  test("rejects invalid high fallback, material-only edits, rotated sites, unsampled vertex edits and throwing variants", (): void => {
    // 1. Invalid high drawing that retains fallback base geometry must fail as compile-error.
    const invalidReport: IPartDetailCheck.IReport = checkPartDetailCoverage([
      {
        key: "models/test/InvalidHigh.ts#InvalidHigh.part",
        owner: "AC36",
        target: "AC36:InvalidHigh",
        build: invalidHighDrawingBox,
      },
      {
        key: "models/test/BrokenVariant.ts#BrokenVariant.part",
        owner: "AC36",
        target: "AC36:BrokenVariant",
        build: (): IAutoMoviePart => {
          throw new Error("Missing named variant beside valid default");
        },
      },
    ]);
    assert.deepEqual(
      invalidReport.findings.map(({ kind, key }) => ({ kind, key })),
      [
        {
          kind: "build-error",
          key: "models/test/BrokenVariant.ts#BrokenVariant.part",
        },
        {
          kind: "compile-error",
          key: "models/test/InvalidHigh.ts#InvalidHigh.part",
        },
      ],
    );

    // 2. Material/color-only change yields identical surface digest; unsampled vertex or index flip differs.
    const basePositions: number[] = Array.from({ length: 300 }, (_, i) => i * 0.001);
    const baseIndices: number[] = [0, 1, 2, 2, 3, 4];
    const baseDigest = partSurfaceDigest(meshModel(basePositions, baseIndices, 1, 1, 1));
    const recoloredDigest = partSurfaceDigest(meshModel(basePositions, baseIndices, 1, 0, 0));
    assert.equal(baseDigest.digest, recoloredDigest.digest);

    const movedUnsampled: number[] = [...basePositions];
    movedUnsampled[145] = movedUnsampled[145]! + 0.01;
    const movedDigest = partSurfaceDigest(meshModel(movedUnsampled, baseIndices, 1, 1, 1));
    assert.notEqual(baseDigest.digest, movedDigest.digest);

    const reindexedDigest = partSurfaceDigest(
      meshModel(basePositions, [0, 2, 1, 2, 3, 4], 1, 1, 1),
    );
    assert.notEqual(baseDigest.digest, reindexedDigest.digest);

    // 3. Rotated site at fixed xyz, changed inertia, and changed collider are all rejected.
    const site = (rx: number, rw: number): IAutoMovieModelPlace => ({
      id: "grip",
      frame: {
        translation: { x: 0, y: 0.5, z: 0 },
        rotation: { x: rx, y: 0, z: 0, w: rw },
        scale: { x: 1, y: 1, z: 1 },
      },
      extent: null,
      surface: { type: "point" },
    });
    const physicsFindings = comparePartPhysics({
      key: "models/test/PhysicsDrift.ts#PhysicsDrift.part",
      owner: "AC36",
      target: "AC36:PhysicsDrift",
      lowProps: {
        mass: 2,
        centerOfMass: { x: 0, y: 0, z: 0 },
        inertia: { xx: 1, yy: 1, zz: 1, xy: 0, xz: 0, yz: 0 },
      },
      highProps: {
        mass: 2,
        centerOfMass: { x: 0, y: 0, z: 0 },
        inertia: { xx: 2, yy: 1, zz: 1, xy: 0, xz: 0, yz: 0 },
      },
      lowJoints: [],
      highJoints: [],
      lowSites: [site(0, 1)],
      highSites: [site(Math.SQRT1_2, Math.SQRT1_2)],
      lowSolids: {
        body: [
          {
            id: "s1",
            kind: "sphere",
            material: "steel",
            radius: 0.1,
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        ],
      },
      highSolids: {
        body: [
          {
            id: "s1",
            kind: "sphere",
            material: "steel",
            radius: 0.12,
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        ],
      },
    });
    assert.deepEqual(
      physicsFindings.map(({ kind }) => kind),
      ["mass-mismatch", "sites-mismatch", "solids-mismatch"],
    );
  });

  test("verifies create-named composable assembly builders and extra part exports", (): void => {
    const keys: ReadonlySet<string> = new Set([
      "models/gym/AutoMovieArchetypeSleeve.ts#AutoMovieArchetypeSleeve.create",
      "models/props/tool/AutoMovieArchetypeShear.ts#AutoMovieArchetypeShear.create",
      "models/weapons/AutoMovieArchetypeStageCarriage.ts#AutoMovieArchetypeStageCarriage.create",
      "models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partHub",
      "models/vehicles/rail/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.partPlatform",
    ]);
    const subjects: readonly IPartDetailCheck.ISubject[] =
      collectCommittedPartFamilies().filter((s) => keys.has(s.key));
    assert.deepEqual(new Set(subjects.map(({ key }) => key)), keys);
    const report: IPartDetailCheck.IReport = checkPartDetailCoverage(subjects);
    assert.deepEqual(report.findings, []);
  });

  // All choices of a family stay in one group, because they are compared with each other.
  const families = new Map<string, IPartDetailCheck.ISubject[]>();
  for (const subject of collectCommittedPartFamilies()) {
    const choices = families.get(subject.key) ?? [];
    families.set(subject.key, choices);
    choices.push(subject);
  }
  test.each(OWNERS.flatMap((owner) => {
    const own = [...families.values()].filter(([first]) => first!.owner === owner);
    const groups: IPartDetailCheck.ISubject[][] = [[]];
    for (const choices of own) {
      if (groups.at(-1)!.length > 0 && groups.at(-1)!.length + choices.length > GROUP) groups.push([]);
      groups.at(-1)!.push(...choices);
    }
    return groups.map((subjects, index) => [owner, index + 1, subjects] as const);
  }))(
    "verifies low and high detail surfaces and physical invariance for %s part families, group %i",
    (owner, _index, subjects): void => {
      assert.ok(subjects.length > 0, `Expected committed part families for ${owner}`);

      const report: IPartDetailCheck.IReport = checkPartDetailCoverage(subjects);
      assert.deepEqual(
        report.findings.map(({ key, choice, kind, detail }) =>
          `${key.slice(key.indexOf("#") + 1)} [${choice}] ${kind}: ${detail}`),
        [],
        `${owner}: checked=${report.checked} differing=${report.differing} justifiedEqual=${report.justifiedEqual} unjustifiedEqual=${report.unjustifiedEqual} findings=${report.findings.length}`,
      );
    },
  );
});
