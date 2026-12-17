import type { IAutoMovieGeometry } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCrib } from "../../../furniture/AutoMovieArchetypeCrib";
import { AutoMovieArchetypeTable } from "../../../furniture/AutoMovieArchetypeTable";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { IArchetypeCase } from "../IArchetypeCase";
import { checkArchetypeCase } from "./checkArchetypeCase";
import { inspectArchetypeModel } from "./inspectArchetypeModel";

const create = (): AutoMovieArchetype.IAdmission<AutoMovieArchetype> =>
  AutoMovieArchetypeTable.create({ kind: "bar" }, 3);

/** The same model with some of what it publishes replaced. */
function spoil(
  changes: (model: AutoMovieArchetype) => Partial<AutoMovieArchetype>,
): string[] {
  const model: AutoMovieArchetype = requireArchetypeFixture(create());
  const replaced: Partial<AutoMovieArchetype> = changes(model);
  // A proxy, not `Object.create`: the model keeps private fields, which only
  // the model itself may read, so every other member runs on the real model.
  return inspectArchetypeModel(
    new Proxy(model, {
      get: (target: AutoMovieArchetype, key: string | symbol): unknown => {
        if (key in replaced) return replaced[key as keyof AutoMovieArchetype];
        const value: unknown = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    }),
  );
}

describe("inspectArchetypeModel", (): void => {
  it("finds nothing on a sound model", (): void => {
    assert.deepEqual(spoil(() => ({})), []);
  });

  it("reports a part left open and a mass the parts do not sum to", (): void => {
    const open: IAutoMovieGeometry = {
      type: "mesh",
      mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
        normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
        uvs: null,
        indices: [0, 1, 2],
        skin: null,
        morphs: null,
      },
    };
    let id: string = "";
    const findings: string[] = spoil((model) => {
      id = model.parts.find((part) => model.masses[part.id]! > 0)!.id;
      return {
        parts: model.parts.map((part) =>
          part.id === id ? { ...part, geometry: open } : part,
        ),
        masses: { ...model.masses, [id]: model.masses[id]! + 1 },
      };
    });
    assert.ok(findings.some((one) => one.includes(`"${id}" is not closed`)));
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
    const crib = (): AutoMovieArchetype.IAdmission<AutoMovieArchetype> =>
      AutoMovieArchetypeCrib.create({}, 2);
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
    const slats: number = requireArchetypeFixture(crib()).parts.filter((part) =>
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

  it("reports a model that accepts what it must refuse", (): void => {
    assert.equal(checkArchetypeCase({ create, refused: true }).length, 1);
    assert.deepEqual(
      checkArchetypeCase({ create, state: { nobody: 1 }, refused: true }),
      [],
    );
  });
});
