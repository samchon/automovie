import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPhysics,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelContext } from "../IModelContext";
import type { IModelMatter } from "../IModelMatter";
import { ModelFormCache } from "../ModelFormCache";
import { createModelContext } from "../createModelContext";
import { describeModelMatter } from "./describeModelMatter";

function declare(
  physics: IAutoMovieModelPhysics | null,
  fragments: IAutoMovieModelDeclaration["fragments"] = [
    { id: "half", parts: ["a"] },
  ],
): IModelContext {
  return createModelContext(
    {
      name: "thing",
      dimensions: {
        family: "thing",
        values: {},
        choices: {},
        bands: {},
        figures: {},
        units: {},
      },
      parts: [{ id: "a", shape: { type: "sphere", radius: 1 } }],
      fragments,
      physics,
    },
    new ModelFormCache(),
  );
}

function admit(physics: IAutoMovieModelPhysics | null): IModelMatter {
  const context: IModelContext = declare(physics);
  const matter: IModelMatter = describeModelMatter(context);
  assert.deepEqual(context.errors, []);
  return matter;
}

/** The named entries found wrong. */
function refuse(
  physics: Partial<IAutoMovieModelPhysics>,
  fragments?: IAutoMovieModelDeclaration["fragments"],
): string[] {
  const context: IModelContext = declare(
    { mass: 1, material: "rubber", ...physics },
    fragments,
  );
  describeModelMatter(context);
  return context.errors.map(({ axis }): string => axis);
}

describe("describeModelMatter", () => {
  it("reads the published coefficients of the two surfaces", () => {
    // OpenStax, College Physics 2e, Table 5.1.
    const onConcrete: IModelMatter = admit({
      mass: 1,
      material: "steel",
      rests: "rubber",
    });
    assert.equal(onConcrete.friction, 1);
    assert.equal(onConcrete.kineticFriction, 0.7);
    const onSteel: IModelMatter = admit({
      mass: 1,
      material: "wood",
      rests: "wood",
      ground: "steel",
    });
    assert.equal(onSteel.friction, 0.5);
    assert.equal(onSteel.kineticFriction, 0.3);
  });

  it("leaves what nobody measured unknown", () => {
    const matter: IModelMatter = admit({ mass: 1, material: "composite" });
    assert.equal(matter.friction, null);
    assert.equal(matter.restitution, null);
    assert.equal(matter.drag, null);
    assert.equal(matter.contact, null);
    assert.ok(!("acoustic" in matter));
    assert.equal(admit(null).material, null);
  });

  it("sounds as its material unless it states a class", () => {
    assert.equal(admit({ mass: 1, material: "steel" }).acoustic, "metal");
    assert.equal(
      admit({ mass: 1, material: "composite", acoustic: "wood" }).acoustic,
      "wood",
    );
  });

  it("refuses a pair of materials without a measurement", () => {
    assert.deepEqual(refuse({ rests: "wax", ground: "teflon" }), ["rests"]);
  });

  it("admits the ends of every measured range", () => {
    for (const outcome of [
      { embed: 0, rolling: 0, gyration: 2 / 3, passLoss: 0, glance: 0 },
      { embed: 2, rolling: 1, gyration: 0.4, passLoss: 1, glance: 90 },
    ])
      for (const restitution of [0, 1])
        admit({ mass: 1, material: "rubber", restitution, outcome });
  });

  it("refuses every value no body can have, all at once", () => {
    assert.deepEqual(
      refuse({
        restitution: 1.1,
        drag: { coefficient: 0, area: -1 },
        outcome: {
          embed: -0.1,
          rolling: -0.1,
          gyration: 0.7,
          passLoss: 1.1,
          fracture: 0,
          glance: 91,
        },
      }),
      [
        "restitution",
        "drag.coefficient",
        "drag.area",
        "outcome.embed",
        "outcome.rolling",
        "outcome.gyration",
        "outcome.passLoss",
        "outcome.fracture",
        "outcome.glance",
      ],
    );
    assert.deepEqual(refuse({ restitution: -0.1, outcome: { rolling: 1.1 } }), [
      "restitution",
      "outcome.rolling",
    ]);
    assert.deepEqual(refuse({ restitution: NaN }), ["restitution"]);
  });

  it("refuses a breaking energy without pieces to break into", () => {
    assert.deepEqual(refuse({ outcome: { fracture: 3 } }, []), [
      "outcome.fracture",
    ]);
    assert.deepEqual(refuse({ outcome: { fracture: 3 } }), []);
  });
});
