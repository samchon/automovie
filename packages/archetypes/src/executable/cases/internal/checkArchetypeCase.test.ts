import type { IAutoMovieMeshGeometry } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, it } from "vitest";

import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCrib } from "../../../internal/models/furniture/AutoMovieArchetypeCrib";
import { AutoMovieArchetypeTable } from "../../../templates/furniture/AutoMovieArchetypeTable";
import * as OriginalTable from "../../../internal/models/furniture/AutoMovieArchetypeTable";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import type { IArchetypeCase } from "../IArchetypeCase";
import { checkArchetypeCase } from "./checkArchetypeCase";
import { FURNITURE_INPUTS } from "./FURNITURE_INPUTS";
import { inspectArchetypeModel } from "./inspectArchetypeModel";
import { requireDrawnFaults } from "./requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());
const create = () => OriginalTable.AutoMovieArchetypeTable.create({ kind: "bar", mass: 79, length: 1.8 }, 3);
describe("inspectArchetypeModel", (): void => {
  it("finds nothing on a sound model", (): void => {
    const publication = requireArchetypeFixture(compiler.model.compile(create()));
    assert.deepEqual(inspectArchetypeModel(compiler, publication), []);
  });

  it("reports a part left open and a mass the parts do not sum to", (): void => {
    const open: IAutoMovieMeshGeometry = {
      type: "mesh",
      mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
        normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
        uvs: null,
        indices: [0, 1, 2],
        skin: null,
      },
    };
    const input = create();
    const publication = requireArchetypeFixture(compiler.model.compile(input));
    const { model } = publication;
    const id = model.parts.find((part) => model.masses[part.id]! > 0)!.id;
    assert.ok(input.parts.some((part) => part.id === id));
    const result = compiler.model.compile({
      ...input,
      parts: input.parts.map((part) => part.id === id ? { ...part, shape: open } : part),
    });
    assert.ok(requireDrawnFaults(result).some(({ reason }) => /closed|watertight|manifold|volume/i.test(reason)));
    const findings = inspectArchetypeModel(compiler, {
      ...publication,
      model: { ...model, masses: { ...model.masses, [id]: model.masses[id]! + 1 } },
    });
    assert.ok(findings.some((one) => one.startsWith("its parts weigh")));
  });
});

describe("checkArchetypeCase", (): void => {
  const height: IArchetypeCase.IBuilt["promises"][number]["read"] = {
    type: "extent",
    along: "y",
  };

  it("reports each promise the model breaks and none it keeps", (): void => {
    const findings: string[] = checkArchetypeCase({
      create,
      promises: [
        { name: "kept", read: height, least: 0 },
        { name: "low", read: height, least: 100 },
        { name: "high", read: height, most: 0.001 },
        { name: "off", read: height, equals: { read: height, times: 2 } },
        { name: "empty", read: height },
        {
          name: "lost",
          read: { type: "extent", along: "y", parts: ["nobody"] },
          least: 0,
        },
      ],
    });
    assert.deepEqual(
      findings.map((finding: string): string => finding.split(":")[0]!),
      ["low", "high", "off", "empty", "lost"],
    );
  });

  it("keeps a promise for every part of a group, so one loose part fails it", (): void => {
    const crib = () =>
      AutoMovieArchetypeCrib.create({ ...FURNITURE_INPUTS.bed.crib }, 2);
    const gap: IArchetypeCase.IBuilt["promises"][number] = {
      name: "slats close",
      each: "slat-side-a-",
      read: { type: "gap", from: ["$"], to: ["$next"] },
      most: 0.0603,
    };
    assert.deepEqual(checkArchetypeCase({ create: crib, promises: [gap] }), []);
    const found: string[] = checkArchetypeCase({
      create: crib,
      promises: [{ ...gap, most: 0 }],
    });
    const slats: number = requireArchetypeFixture(compiler.model.compile(crib())).model.parts.filter((part) =>
      part.id.startsWith("slat-side-a-"),
    ).length;
    assert.ok(slats >= 3);
    assert.equal(found.length, slats - 1, "one finding for each neighbouring pair");
    assert.ok(found[0]!.includes("[slat-side-a-1]"));
    assert.equal(
      checkArchetypeCase({
        create: crib,
        promises: [{ ...gap, each: "nothing-" }],
      }).length,
      1,
    );
  });

  it("reports a model that names no fault where the case expects one", (): void => {
    assert.deepEqual(checkArchetypeCase({ create, faults: "Any reason." }), [
      "the model names no fault",
    ]);
  });

  it("reads the promises of a faulty model too", (): void => {
    const found: string[] = checkArchetypeCase({
      create,
      state: { nobody: 1 },
      faults: true,
      promises: [
        { name: "kept", read: height, least: 0 },
        { name: "low", read: height, least: 100 },
      ],
    });
    assert.deepEqual(
      found.map((finding: string): string => finding.split(":")[0]!),
      ["low"],
    );
  });

  it("takes a fault only for the reason the case states", (): void => {
    const state = { nobody: 1 };
    assert.deepEqual(
      checkArchetypeCase({
        create,
        state,
        faults: "Invalid coordinates for nobody",
      }),
      [],
    );
    const found: string[] = checkArchetypeCase({
      create,
      state,
      faults: "The top is higher than its legs.",
    });
    assert.equal(found.length, 1);
    assert.ok(found[0]!.includes("Invalid coordinates for nobody"));
  });

  it("takes a fault only at the statement the case names", (): void => {
    const table = create();
    const [lost, sound] = ["lost-site", "sound-site"].map((id, index) => ({
      id,
      at: { part: index === 0 ? "nobody" : table.parts[0]!.id },
      width: 0.1,
      depth: 0.1,
    }));
    const astray = () => ({ ...table, sites: [...(table.sites ?? []), lost!, sound!] });
    const { reason } = requireDrawnFaults(compiler.model.compile(astray()))[0]!;
    assert.deepEqual(
      checkArchetypeCase({ create: astray, faults: { reason, at: "lost-site" } }),
      [],
    );
    const found: string[] = checkArchetypeCase({
      create: astray,
      faults: { reason, at: "sound-site" },
    });
    assert.equal(found.length, 1);
    assert.ok(found[0]!.includes("at sound-site"));
  });

  it("compiles and checks composable part-model cases", (): void => {
    const tablePart = () =>
      AutoMovieArchetypePart.model(
        "bar-table-part",
        AutoMovieArchetypePart.use(
          AutoMovieArchetypeTable.part({ kind: "bar", mass: 79, length: 1.8 }),
        ),
      );
    assert.deepEqual(
      checkArchetypeCase({
        create: tablePart,
        promises: [
          { name: "stands upright", read: height, least: 0.9, most: 1.3 },
          { name: "length", read: { type: "extent", along: "x" }, equals: 1.8, within: 1e-6 },
        ],
      }),
      [],
    );
    const broken: string[] = checkArchetypeCase({
      create: tablePart,
      promises: [{ name: "too-short", read: height, most: 0.1 }],
    });
    assert.deepEqual(
      broken.map((finding: string): string => finding.split(":")[0]!),
      ["too-short"],
    );
  });
});
