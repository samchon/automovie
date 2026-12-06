import type {
  IAutoMovieAffordance,
  IAutoMovieBuiltEnvironment,
  IAutoMovieModel,
  IAutoMovieNode,
  IAutoMoviePropArticulation,
  IAutoMoviePropBox,
  IAutoMoviePropPlacement,
  IAutoMoviePropRelation,
  IAutoMoviePropSpec,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import type { BuildingTarget } from "./BuildingTarget";
import type { Environments } from "./Environments";
import type { IRegistryRecord } from "./IRegistryRecord";
import { gateArticulation } from "./gateArticulation";
import { gateImportedAppearance } from "./gateImportedAppearance";
import { validateBuildingTarget } from "./validateBuildingTarget";
import { validatePlacement } from "./validatePlacement";
import { validatePropAffordanceTarget } from "./validatePropAffordanceTarget";

const IDENTITY: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};
const BOX: IAutoMoviePropBox = {
  min: { x: 0, y: 0, z: 0 },
  max: { x: 1, y: 1, z: 1 },
};

describe("validateBuildingTarget", () => {
  it("resolves targets against the list owned by their kind", () => {
    const env: IAutoMovieBuiltEnvironment = environment("studio");
    const environments: Environments = new Map([[env.id, [record(env)]]]);
    const targets: [BuildingTarget, BuildingTarget, string, string][] = [
      [
        space("studio"),
        { kind: "space", environment: "studio", space: "lintel" },
        "logical space",
        "lintel",
      ],
      [
        element("studio"),
        { kind: "element", environment: "studio", element: "room" },
        "building element",
        "room",
      ],
      [
        { kind: "boundary", environment: "studio", boundary: "wall" },
        { kind: "boundary", environment: "studio", boundary: "door" },
        "boundary",
        "door",
      ],
      [
        opening("studio"),
        { kind: "opening", environment: "studio", opening: "floor" },
        "opening",
        "floor",
      ],
      [
        { kind: "surface", environment: "studio", surface: "floor" },
        { kind: "surface", environment: "studio", surface: "wall" },
        "support surface",
        "wall",
      ],
    ];
    for (const [present, absent, label, id] of targets) {
      const valid = new AutoMovieEngineViolationCollector();
      validateBuildingTarget(present, "$relation", environments, valid);
      assert.deepEqual(valid.items, []);

      const wrong = new AutoMovieEngineViolationCollector();
      validateBuildingTarget(absent, "$relation", environments, wrong);
      assert.equal(wrong.items.length, 1);
      const finding = wrong.items[0]!;
      assert.equal(finding.kind, "type");
      assert.equal(finding.path, `$relation.target.${present.kind}`);
      assert.equal(finding.value, id);
      assert.equal(finding.expected, `${label} "${id}" does not resolve`);
    }
  });

  it("requires a unique environment before reading its target lists", () => {
    const env: IAutoMovieBuiltEnvironment = environment("studio");
    const out = new AutoMovieEngineViolationCollector();
    validateBuildingTarget(space("absent"), "$missing", new Map(), out);
    validateBuildingTarget(
      space("studio"),
      "$ambiguous",
      new Map([[env.id, [record(env), record(environment(env.id), 1)]]]),
      out,
    );
    assert.deepEqual(out.items.map(({ path, expected }) => [path, expected]), [
      ["$missing.target.environment", 'built environment "absent" does not resolve'],
      ["$ambiguous.target.environment", 'built environment "studio" is ambiguous'],
    ]);
  });
});

describe("validatePropAffordanceTarget", () => {
  it("reports the first unresolved dependency of the cited affordance", () => {
    const target = { kind: "prop-affordance", prop: "host", affordance: "anchor" } as const;
    const relation: IAutoMoviePropRelation = { kind: "attached", target };
    const host = record(prop("host"));
    const cases: [string, IRegistryRecord<IAutoMoviePropSpec>[], string, string][] = [
      ["host", [], "prop", "a prop cannot rest on, plug into, or hang from itself"],
      ["guest", [], "prop", 'prop "host" does not resolve'],
      ["guest", [host, host], "prop", 'prop "host" is ambiguous'],
      ["guest", [host], "affordance", 'affordance "anchor" does not resolve on prop "host"'],
    ];
    for (const [node, matches, field, expected] of cases) {
      const out = new AutoMovieEngineViolationCollector();
      validatePropAffordanceTarget({ relation, target, path: "$relation", node, matches }, out);
      assert.deepEqual(out.items.map(({ path, expected }) => [path, expected]), [
        [`$relation.target.${field}`, expected],
      ]);
    }
  });

  it("requires the kind authored for each contact relation", () => {
    const target = { kind: "prop-affordance", prop: "host", affordance: "anchor" } as const;
    const choices: [
      relation: IAutoMoviePropRelation["kind"],
      expected: IAutoMovieAffordance["kind"],
      wrong: IAutoMovieAffordance["kind"],
    ][] = [
      ["on-support", "stack-top", "hook"],
      ["attached", "socket", "stack-top"],
      ["suspended", "hook", "socket"],
    ];
    for (const [kind, expected, other] of choices) {
      const out = new AutoMovieEngineViolationCollector();
      validatePropAffordanceTarget(
        {
          relation: { kind, target },
          target,
          path: "$relation",
          node: "guest",
          matches: [hostAffordance(expected)],
        },
        out,
      );
      assert.deepEqual(out.items, []);
      validatePropAffordanceTarget(
        {
          relation: { kind, target },
          target,
          path: "$relation",
          node: "guest",
          matches: [hostAffordance(other)],
        },
        out,
      );
      assert.deepEqual(
        out.items.map(({ path, expected: message, value }) => [path, message, value]),
        [[
          "$relation.target.affordance",
          `relation "${kind}" needs a "${expected}" affordance, but "anchor" is a "${other}"`,
          other,
        ]],
      );
    }
  });
});

describe("validatePlacement", () => {
  it("addresses duplicate relations, exclusive placements and duplicate clearance ids", () => {
    const room: IAutoMoviePropRelation = { kind: "in-space", target: space("studio") };
    const door: IAutoMoviePropRelation = { kind: "fill-opening", target: opening("studio") };
    const out = placementFindings({
      relations: [
        room,
        door,
        room,
        door,
        {
          kind: "in-space",
          target: { kind: "space", environment: "studio", space: "booth" },
        },
        {
          kind: "fill-opening",
          target: { kind: "opening", environment: "studio", opening: "window" },
        },
      ],
      footprint: BOX,
      clearance: [{ id: "aisle", ...BOX }, { id: "aisle", ...BOX }],
    });
    const placement = "$input.props[4].placement";
    assert.deepEqual(paths(out), [
      `${placement}.relations[2]`,
      `${placement}.relations[2].kind`,
      `${placement}.relations[3]`,
      `${placement}.relations[3].kind`,
      `${placement}.relations[4].kind`,
      `${placement}.relations[5].kind`,
      `${placement}.clearance[1].id`,
    ]);
    assert.equal(out.items[6]!.value, "aisle");
  });

  it("rejects foreign environment citations and stops incompatible target lookup", () => {
    const host: IRegistryRecord<IAutoMoviePropSpec> = hostAffordance("stack-top");
    host.value.placement = {
      relations: [{ kind: "in-space", target: space("annex") }],
      footprint: null,
      clearance: [],
    };
    const occupied: IAutoMoviePropRelation = { kind: "in-space", target: space("studio") };
    const attached: IAutoMoviePropRelation = { kind: "attached", target: element("studio") };
    assert.deepEqual(paths(placementFindings({
      relations: [occupied, attached], footprint: null, clearance: [],
    })), []);
    const out = placementFindings({
      relations: [
        occupied,
        { kind: "attached", target: element("annex") },
        { kind: "on-support", target: { kind: "prop-affordance", prop: "host", affordance: "anchor" } },
        { kind: "attached", target: opening("absent") },
      ],
      footprint: null,
      clearance: [],
    }, [host]);
    const relation = "$input.props[4].placement.relations";
    assert.deepEqual(out.items.map(({ path, value }) => [path, value]), [
      [`${relation}[1].target.environment`, "annex"],
      [`${relation}[2].target.prop`, "host"],
      [`${relation}[3].target.kind`, "opening"],
    ]);
  });
});

describe("gateArticulation", () => {
  it("admits a model-owned moving part and a mapped semantic channel", () => {
    const out = new AutoMovieEngineViolationCollector();
    const art = articulation([node("root"), node("pivot", "root", "leaf")]);
    gateArticulation(art, model("door"), out);
    assert.deepEqual(out.items, []);
  });

  it("addresses an empty joint list separately from missing or repeated identities", () => {
    const empty = new AutoMovieEngineViolationCollector();
    const noJoints: IAutoMoviePropArticulation = articulation([]);
    noJoints.profile.limits = [];
    noJoints.binding.boneMap = {};
    gateArticulation(noJoints, model("door"), empty);
    assert.deepEqual(paths(empty), ["$input.articulation.nodes"]);

    const out = new AutoMovieEngineViolationCollector();
    const art = articulation([
      node("pivot", null, "leaf"),
      node("second", "absent", "leaf"),
      node("third", null, "foreign"),
      node("pivot"),
    ]);
    gateArticulation(art, model("door"), out);
    assert.deepEqual(out.items.map(({ path, value }) => [path, value]), [
      ["$input.articulation.nodes[1].mesh", "leaf"],
      ["$input.articulation.nodes[2].mesh", "foreign"],
      ["$input.articulation.nodes[3].id", "pivot"],
      ["$input.articulation.nodes[1].parent", "absent"],
    ]);
  });

  it("reports where a parent chain first repeats, including tails entering the cycle", () => {
    const out = new AutoMovieEngineViolationCollector();
    const art = articulation([
      node("tail", "right"), node("left", "right"), node("right", "left"),
      node("tip", "tail"), node("pivot"), node("ordinary", "pivot"),
    ]);
    gateArticulation(art, model("door"), out);
    assert.deepEqual(out.items.map(({ path, value }) => [path, value]), [
      ["$input.articulation.nodes[0].parent", "right"],
      ["$input.articulation.nodes[1].parent", "left"],
      ["$input.articulation.nodes[2].parent", "right"],
      ["$input.articulation.nodes[3].parent", "right"],
    ]);
  });

  it("separates a wrong profile, an unknown mapped node and an omitted semantic key", () => {
    const out = new AutoMovieEngineViolationCollector();
    const art = articulation([node("pivot")]);
    art.binding = { profile: "foreign-profile", boneMap: { extra: "unknown-node" } };
    gateArticulation(art, model("door"), out);
    assert.deepEqual(out.items.map(({ path, value }) => [path, value]), [
      ["$input.articulation.binding.profile", "foreign-profile"],
      ['$input.articulation.binding.boneMap["extra"]', "unknown-node"],
      ["$input.articulation.binding.boneMap", "hinge"],
    ]);
  });
});

describe("gateImportedAppearance", () => {
  it("admits an authored static ledger with a matching hero", () => {
    const out = new AutoMovieEngineViolationCollector();
    gateImportedAppearance(importedChair(), "chair-reference", out);
    assert.deepEqual(out.items, []);
  });

  it("addresses missing imported metadata before judging its ledger", () => {
    const out = new AutoMovieEngineViolationCollector();
    gateImportedAppearance(model("chair"), "chair-reference", out);
    assert.deepEqual(paths(out), ["$input.model.origin", "$input.model.asset", "$input.model.imported"]);
  });

  it("reports repeated asset paths, blank paths and malformed digests at the sealed entry", () => {
    const chair = importedChair();
    chair.imported!.assets.push(
      { path: "mesh/chair.glb", digest: digest("b") },
      { path: " ", digest: digest("C") },
    );
    const out = new AutoMovieEngineViolationCollector();
    gateImportedAppearance(chair, "chair-reference", out);
    assert.deepEqual(paths(out), [
      "$input.model.imported.assets[1].path",
      "$input.model.imported.assets[2].path",
      "$input.model.imported.assets[2].digest",
    ]);
    assert.equal(out.items[0]!.value, "mesh/chair.glb");
  });

  it("distinguishes unsealed, disagreed and malformed level bytes", () => {
    const out = new AutoMovieEngineViolationCollector();
    const chair = importedChair();
    const hero = chair.imported!.lod[0]!;
    chair.imported!.lod.push(
      { ...hero, level: "near", asset: "mesh/unsealed.glb" },
      { ...hero, level: "far", digest: digest("b") },
      { ...hero, level: "far", digest: "sha256:short" },
    );
    gateImportedAppearance(chair, "chair-reference", out);
    assert.deepEqual(out.items.map(({ path, value }) => [path, value]), [
      ["$input.model.imported.lod[1].asset", "mesh/unsealed.glb"],
      ["$input.model.imported.lod[2].digest", digest("b")],
      ["$input.model.imported.lod[3].level", "far"],
      ["$input.model.imported.lod[3].digest", "sha256:short"],
    ]);
  });

  it("requires rigid appearance metadata on both the closure and its levels", () => {
    const out = new AutoMovieEngineViolationCollector();
    const chair = importedChair();
    const bone = { bone: "hips" as const, node: 0, weighted: true };
    chair.imported!.profile = "gltf-humanoid-v1";
    chair.imported!.humanoidBones.push(bone);
    chair.imported!.lod[0]!.humanoidBones.push(bone);
    gateImportedAppearance(chair, "chair-reference", out);
    assert.deepEqual(paths(out), [
      "$input.model.imported.profile",
      "$input.model.imported.humanoidBones",
      "$input.model.imported.lod[0].profile",
      "$input.model.imported.lod[0].humanoidBones",
    ]);
  });

  it("distinguishes a missing hero from a hero bound to a different asset", () => {
    const chair = importedChair();
    const missing = new AutoMovieEngineViolationCollector();
    chair.imported!.lod[0]!.level = "near";
    gateImportedAppearance(chair, "chair-reference", missing);
    assert.deepEqual(missing.items.map(({ path, value }) => [path, value]), [
      ["$input.model.imported.lod", ["near"]],
    ]);

    const mismatched = new AutoMovieEngineViolationCollector();
    chair.imported!.lod[0]!.level = "hero";
    chair.asset = "mesh/another.glb";
    gateImportedAppearance(chair, "chair-reference", mismatched);
    assert.deepEqual(mismatched.items.map(({ path, value }) => [path, value]), [
      ["$input.model.imported.lod", "mesh/chair.glb"],
    ]);
  });
});

function paths(out: AutoMovieEngineViolationCollector): string[] {
  return out.items.map((item) => item.path);
}

function record<Value>(value: Value, index: number = 0): IRegistryRecord<Value> {
  return { value, index };
}

function model(id: string): IAutoMovieModel {
  return {
    id,
    name: null,
    origin: "generated",
    skeleton: null,
    body: null,
    materials: [],
    asset: null,
    parts: [{
      id: "leaf", name: null,
      geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
      material: null, attachedBone: null, transform: null,
    }],
  };
}

function prop(id: string): IAutoMoviePropSpec {
  return { node: id, model: model(id), articulation: null };
}

function hostAffordance(
  kind: IAutoMovieAffordance["kind"],
): IRegistryRecord<IAutoMoviePropSpec> {
  const host: IAutoMoviePropSpec = prop("host");
  host.model.affordances = [{ id: "anchor", kind, frame: IDENTITY, extent: null }];
  return record(host);
}

function space(environment: string): BuildingTarget {
  return { kind: "space", environment, space: "room" };
}

function element(environment: string): BuildingTarget {
  return { kind: "element", environment, element: "lintel" };
}

function opening(environment: string): BuildingTarget {
  return { kind: "opening", environment, opening: "door" };
}

function environment(id: string): IAutoMovieBuiltEnvironment {
  return {
    id,
    version: 1,
    units: "meter",
    buildings: [],
    models: [],
    modelReferences: [],
    elements: [{
      id: "lintel",
      kind: "lintel",
      parent: null,
      transform: IDENTITY,
      model: null,
      space: "room",
    }],
    spaces: [
      { id: "room", kind: "room", parent: null, cells: [] },
      { id: "booth", kind: "room", parent: null, cells: [] },
    ],
    boundaries: [{ id: "wall", kind: "wall", spaces: ["room"], elements: ["lintel"] }],
    openings: [
      { id: "door", kind: "passage", boundary: "wall", fill: null },
      { id: "window", kind: "window", boundary: "wall", fill: null },
    ],
    connectors: [],
    surfaces: [{
      space: "room",
      surface: {
        id: "floor", kind: "floor", anchor: { x: 0, y: 0, z: 0 },
        polygon: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }],
      },
    }],
    walkable: ["floor"],
  };
}

function placementFindings(
  placement: IAutoMoviePropPlacement,
  hosts: IRegistryRecord<IAutoMoviePropSpec>[] = [],
): AutoMovieEngineViolationCollector {
  const studio: IAutoMovieBuiltEnvironment = environment("studio");
  const annex: IAutoMovieBuiltEnvironment = environment("annex");
  const out = new AutoMovieEngineViolationCollector();
  validatePlacement(
    record({ ...prop("guest"), placement }, 4),
    new Map([["studio", [record(studio)]], ["annex", [record(annex, 1)]]]),
    new Map([["studio", studio], ["annex", annex]]),
    new Map([["host", hosts]]),
    out,
  );
  return out;
}

function node(
  id: string,
  parent: string | null = null,
  mesh: string | null = null,
): IAutoMovieNode {
  return {
    id,
    parent,
    mesh,
    name: null,
    kind: "group",
    transform: IDENTITY,
    camera: null,
    light: null,
    skin: null,
  };
}

function articulation(nodes: IAutoMovieNode[]): IAutoMoviePropArticulation {
  return {
    nodes,
    profile: {
      id: "hinge-profile",
      name: "hinge",
      drivers: [],
      limits: [{
        channel: { kind: "node", node: "hinge", path: "translation" },
        min: [0, 0, 0],
        max: [1, 0, 0],
      }],
    },
    binding: { profile: "hinge-profile", boneMap: { hinge: "pivot" } },
  };
}

function digest(character: string): string {
  return `sha256:${character.repeat(64)}`;
}

function importedChair(): IAutoMovieModel {
  const asset: string = "mesh/chair.glb";
  const sealed: string = digest("a");
  return {
    ...model("chair"),
    origin: "imported",
    asset,
    imported: {
      profile: "gltf-static-v1",
      assets: [{ path: asset, digest: sealed }],
      humanoidBones: [],
      lod: [{ level: "hero", asset, digest: sealed, profile: "gltf-static-v1", humanoidBones: [] }],
    },
  };
}
