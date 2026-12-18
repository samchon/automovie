import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModel,
  IAutoMovieModelBend,
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { compileModelDeclaration } from "../compileModelDeclaration";
import { prepareCompiledModel } from "../pose/prepareCompiledModel";

const BEND: IAutoMovieModelBend = {
  id: "bend",
  part: "pole",
  length: 1.6,
  about: { x: 1, y: 0, z: 0 },
  shortest: 0.6,
  longest: 0.5,
  halvings: 5,
};
const POLE: IAutoMovieModelDeclaration = {
  name: "pole",
  dimensions: {
    family: "pole",
    values: {},
    choices: {},
    bands: {},
    figures: {},
    units: {},
  },
  parts: [
    {
      id: "pole",
      shape: {
        type: "strut",
        radius: 0.02,
        from: { part: null },
        to: { part: null, offset: { y: 2 } },
      },
    },
  ],
  bends: [BEND],
  sites: [
    {
      id: "tip",
      kind: "surface",
      materialPart: "pole",
      at: { part: "pole", align: { y: "min" } },
    },
    {
      id: "low",
      kind: "handle",
      materialPart: "pole",
      at: { part: "pole", align: { y: "min" }, offset: { y: 1 } },
    },
    { id: "top", kind: "handle", at: { part: "pole", align: { y: "max" } } },
  ],
  physics: { material: "composite", mass: 2 },
};

function compile(
  changes: Partial<IAutoMovieModelDeclaration> = {},
): IAutoMovieCompiledModel {
  const result = compileModelDeclaration({ ...POLE, ...changes });
  if (!result.success) assert.fail(JSON.stringify(result.errors, null, 2));
  return result.value.model;
}

function bend(changes: Partial<IAutoMovieModelBend>): IAutoMovieCompiledModel {
  return compile({ bends: [{ ...BEND, ...changes }] });
}

function refuse(changes: Partial<IAutoMovieModelDeclaration>): string[] {
  const result = compileModelDeclaration({ ...POLE, ...changes });
  assert.equal(result.success, false);
  return result.success ? [] : result.errors.map(({ axis }) => axis);
}

function hinges(model: IAutoMovieCompiledModel): IAutoMovieAffordance[] {
  return model.affordances.filter(({ kind }) => kind === "hinge");
}

function find(
  affordances: readonly IAutoMovieAffordance[],
  id: string,
): IAutoMovieAffordance {
  return affordances.find((one) => one.id === id)!;
}

describe("bendModelBar", () => {
  it("cuts what bends in halves and leaves the rest on the last link", () => {
    const model: IAutoMovieCompiledModel = compile();
    // 1.6 m halves to 0.8 and 0.4 m, and the last link runs on to 2 m.
    const links: [string, number, number][] = [
      ["pole-0", 0.2, 0.4],
      ["pole-1", 0.6, 0.4],
      ["pole-2", 1, 0.4],
      ["pole-3", 1.6, 0.8],
    ];
    assert.deepEqual(
      model.parts.map(({ id }) => id),
      links.map(([id]) => id),
    );
    for (const [i, [id, middle, length]] of links.entries()) {
      assert.ok(nclose(model.parts[i]!.transform!.translation.y, middle, 1e-12));
      // Equal thickness, so 1 kg on each metre.
      assert.ok(nclose(model.masses[id]!, length, 1e-12));
    }
    assert.ok(nclose(model.properties!.centerOfMass.y, 1, 1e-12));
  });

  it("stops halving at the stated number of times", () => {
    assert.equal(bend({ longest: 0.01, halvings: 1 }).parts.length, 2);
    const straight: IAutoMovieCompiledModel = bend({ halvings: 0 });
    assert.deepEqual(
      straight.parts.map(({ id }) => id),
      ["pole"],
    );
    assert.equal(hinges(straight).length, 0);
    assert.equal(find(straight.affordances, "low").materialPart, "pole");
  });

  it("joins neighbours by hinges that each ride the next", () => {
    const found: IAutoMovieAffordance[] = hinges(compile());
    assert.deepEqual(
      found.map(({ id, rides, parts }) => [id, rides, parts]),
      [
        ["bend3", undefined, ["pole-2"]],
        ["bend2", "bend3", ["pole-1"]],
        ["bend1", "bend2", ["pole-0"]],
      ],
    );
    for (const [i, { frame }] of found.entries())
      assert.ok(
        vclose(
          frame.translation,
          { x: 0, y: 1.2 - 0.4 * i, z: 0 },
          1e-12,
        ),
      );
  });

  it("turns all hinges together by the curvature over the whole length", () => {
    // Halving the links halves each turn.
    const coarse: IAutoMovieAffordance = hinges(compile())[0]!;
    const fine: IAutoMovieAffordance = hinges(bend({ longest: 0.25 }))[0]!;
    assert.ok(nclose(coarse.travel!, 2 * fine.travel!, 1e-9));
    assert.equal(coarse.travel, coarse.reverse);
    // A quarter turn at each end: k = sin(45 degrees), whose chord is
    // 2 E / K - 1 = 0.4569465810 of the arc and whose curvature is 4 k K / L
    // with K = 1.8540746773 (Abramowitz and Stegun, table 17.1).
    const turned: IAutoMovieAffordance = hinges(
      bend({ shortest: 0.456946581044 }),
    )[0]!;
    assert.ok(
      nclose(
        turned.travel!,
        (4 * Math.SQRT1_2 * 1.854074677301 * 0.25 * 180) / Math.PI,
        1e-6,
      ),
    );
  });

  it("carries a site on the link it lies on", () => {
    const { affordances } = compile();
    assert.deepEqual(
      ["tip", "low", "top"].map((id) => {
        const { rides, materialPart } = find(affordances, id);
        return [rides, materialPart];
      }),
      [
        ["bend1", "pole-0"],
        ["bend3", "pole-2"],
        [undefined, undefined],
      ],
    );
  });

  it("bows the first end about the stated direction", () => {
    const pose = prepareCompiledModel(compile()).pose({ bend3: 30 });
    if (!pose.success) assert.fail(JSON.stringify(pose.errors));
    // The end hangs 1.2 m under the hinge and turns from -Y toward -Z.
    const { translation } = find(pose.value.affordances, "tip").frame;
    assert.ok(
      vclose(
        translation,
        { x: 0, y: 1.2 - 0.6 * Math.sqrt(3), z: -0.6 },
        1e-9,
      ),
    );
  });

  it("bends a part of a nested model too", () => {
    const model: IAutoMovieCompiledModel = compile({
      parts: [{ id: "held", shape: { type: "assembly", model: POLE } }],
      connections: [
        {
          parent: { part: null, offset: { x: 3 } },
          child: { part: "held" },
        },
      ],
      bends: [],
      physics: { material: "composite", mass: 0 },
      sites: [
        {
          id: "mark",
          kind: "handle",
          materialPart: "held/pole",
          at: { part: "held/pole", align: { y: "min" }, offset: { y: 0.5 } },
        },
      ],
    });
    const { rides, materialPart } = find(model.affordances, "mark");
    assert.deepEqual([rides, materialPart], ["held/bend2", "held/pole-1"]);
  });

  it("refuses a bend that its part or its numbers cannot give", () => {
    const box = {
      id: "pole",
      shape: { type: "box", width: 1, height: 1, depth: 1 },
    } as const;
    assert.deepEqual(refuse({ parts: [box] }), ["bend"]);
    assert.deepEqual(refuse({ bends: [BEND, { ...BEND, id: "again" }] }), [
      "again",
    ]);
    for (const changes of [
      { length: 0 },
      { length: NaN },
      { longest: 0 },
      { shortest: 0 },
      { shortest: 1 },
      { halvings: 1.5 },
    ])
      assert.deepEqual(refuse({ bends: [{ ...BEND, ...changes }] }), ["bend"]);
    assert.deepEqual(refuse({ bends: [{ ...BEND, length: 2.1 }] }), ["pole"]);
    const along: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    assert.ok(
      refuse({ bends: [{ ...BEND, about: along }] }).every((id) =>
        id.startsWith("bend"),
      ),
    );
  });
});
