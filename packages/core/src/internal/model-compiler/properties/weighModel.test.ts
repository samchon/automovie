import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelElement,
  IAutoMovieModelPhysics,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelBody } from "../IModelBody";
import type { IModelCompilation } from "../IModelCompilation";
import type { IModelContext } from "../IModelContext";
import type { IModelWeight } from "../IModelWeight";
import { ModelFormCache } from "../ModelFormCache";
import { createModelContext } from "../createModelContext";
import type { ModelOwnShape } from "../ModelOwnShape";
import { formModelShape } from "../formModelShape";
import { weighModel } from "./weighModel";

/** A part and the place of its frame in the model. */
type Placed = [
  element: IAutoMovieModelElement,
  position: IAutoMovieVector3,
  rotation?: IAutoMovieQuaternion,
];

const CUBE: ModelOwnShape = { type: "box", width: 1, height: 1, depth: 1 };
const QUARTER: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: Math.SQRT1_2,
  w: Math.SQRT1_2,
};

function at(x: number, y: number = 0, z: number = 0): IAutoMovieVector3 {
  return { x, y, z };
}

function place(
  parts: readonly Placed[],
  physics: Omit<IAutoMovieModelPhysics, "material"> | null,
): IModelContext {
  const context: IModelContext = createModelContext(
    {
      name: "weighed",
      dimensions: {
        family: "weighed",
        values: {},
        options: {},
        provenance: { bands: {}, models: {}, figures: {}, units: {} },
      } as never,
      parts: parts.map(([element]) => element),
      physics: physics === null ? null : { material: "steel", ...physics },
    },
    new ModelFormCache(),
  );
  for (const [element, position, rotation] of parts) {
    const member = context.members.get(element.id)!;
    const frame: IAutoMovieRigidTransform = {
      position,
      rotation: rotation ?? { x: 0, y: 0, z: 0, w: 1 },
    };
    member.frame = frame;
    if (element.shape.type !== "assembly")
      member.form = formModelShape(element.shape as ModelOwnShape);
  }
  return context;
}

function weigh(
  parts: readonly Placed[],
  physics: Omit<IAutoMovieModelPhysics, "material">,
): IModelWeight {
  const context: IModelContext = place(parts, physics);
  const weight: IModelWeight | null = weighModel(context);
  assert.deepEqual(context.errors, []);
  return weight!;
}

/** The named entries found wrong. */
function refuse(
  parts: readonly Placed[],
  physics: Omit<IAutoMovieModelPhysics, "material">,
): string[] {
  const context: IModelContext = place(parts, physics);
  assert.equal(weighModel(context), null);
  return context.errors.map(({ axis }): string => axis);
}

function cube(
  id: string,
  stated: Partial<IAutoMovieModelElement> = {},
): IAutoMovieModelElement {
  return { id, shape: CUBE, ...stated };
}

function closeProperties(
  actual: IAutoMovieCompiledModel.IMassProperties,
  expected: IAutoMovieCompiledModel.IMassProperties,
): void {
  assert.ok(nclose(actual.mass, expected.mass, 1e-12));
  assert.ok(vclose(actual.centerOfMass, expected.centerOfMass, 1e-12));
  for (const key of ["xx", "yy", "zz", "xy", "xz", "yz"] as const)
    assert.ok(nclose(actual.inertia[key], expected.inertia[key], 1e-12), key);
}

describe("weighModel", () => {
  it("weighs one of a pair at half the pair's mass", () => {
    const pair: IModelWeight = weigh([[cube("handle"), at(0)]], {
      mass: 0.3,
      pieces: 2,
    });
    const one: IModelWeight = weigh([[cube("handle"), at(0)]], { mass: 0.15 });
    closeProperties(pair.properties, one.properties);
  });

  it("refuses no whole number of pieces and pieces of no stated mass", () => {
    for (const physics of [
      { mass: 1, pieces: 0 },
      { mass: 1, pieces: 1.5 },
      { density: 1, pieces: 2 },
    ])
      assert.deepEqual(
        place([[cube("a"), at(0)]], physics).errors.map(({ axis }) => axis),
        ["mass"],
      );
  });

  it("weighs three stacked cubes as the one cuboid they fill", () => {
    // Parry's test mass_properties_compound.
    const stacked: IModelWeight = weigh(
      [
        [cube("low"), at(0, -1)],
        [cube("middle"), at(0)],
        [cube("high"), at(0, 1)],
      ],
      { density: 1 },
    );
    const whole: IModelWeight = weigh(
      [
        [
          { id: "whole", shape: { type: "box", width: 1, height: 3, depth: 1 } },
          at(0),
        ],
      ],
      { density: 1 },
    );
    closeProperties(stacked.properties, whole.properties);
    assert.equal(stacked.own, 3);
  });

  it("turns a part's inertia with the part", () => {
    const shape: ModelOwnShape = { type: "box", width: 1, height: 2, depth: 4 };
    const turned: ModelOwnShape = { type: "box", width: 2, height: 1, depth: 4 };
    closeProperties(
      weigh([[{ id: "a", shape }, at(1, 2, 3), QUARTER]], { mass: 5 })
        .properties,
      weigh([[{ id: "a", shape: turned }, at(1, 2, 3)]], { mass: 5 })
        .properties,
    );
  });

  it("divides a part's mass over its cells by volume", () => {
    const step: IAutoMovieModelElement = {
      id: "step",
      shape: {
        type: "extrusion",
        outer: [
          { x: 0, y: 0 },
          { x: 3, y: 0 },
          { x: 3, y: 1 },
          { x: 1, y: 1 },
          { x: 1, y: 2 },
          { x: 0, y: 2 },
        ],
        depth: 1,
      },
    };
    const { masses, properties } = weigh([[step, at(0)]], { mass: 8 });
    const cells: number[] = Object.values(masses);
    assert.ok(cells.length > 1);
    assert.ok(nclose(cells.reduce((sum, mass) => sum + mass, 0), 8, 1e-12));
    // A 3 by 1 slab under a 1 by 1 block.
    assert.ok(nclose(properties.centerOfMass.x, (3 * 1.5 + 0.5) / 4, 1e-12));
    assert.ok(nclose(properties.centerOfMass.y, (3 * 0.5 + 1.5) / 4, 1e-12));
  });

  it("keeps stated masses and divides the rest by volume and density", () => {
    const { masses } = weigh(
      [
        [cube("stated", { mass: 2 }), at(0)],
        [cube("light"), at(1)],
        [cube("dense", { density: 3 }), at(2)],
        [cube("ghost", { density: 0 }), at(3)],
      ],
      { mass: 10 },
    );
    assert.deepEqual(masses, { stated: 2, light: 2, dense: 6, ghost: 0 });
  });

  it("leaves a weightless part out of the mass but lists it", () => {
    const { bodies, properties } = weigh(
      [
        [cube("real"), at(0)],
        [cube("ghost", { density: 0 }), at(3)],
      ],
      { mass: 1 },
    );
    assert.deepEqual(
      bodies.map(({ id }) => id),
      ["real"],
    );
    assert.ok(vclose(properties.centerOfMass, at(0), 1e-12));
  });

  it("refuses a share beside a part that states neither share nor mass", () => {
    assert.deepEqual(
      refuse(
        [
          [cube("head", { share: 0.25 }), at(0)],
          [cube("a"), at(1)],
        ],
        { mass: 8 },
      ),
      ["mass"],
    );
  });

  it("divides a whole model by shares that cover it", () => {
    const { masses } = weigh(
      [
        [cube("stated", { mass: 1 }), at(0)],
        [cube("a", { share: 0.75 }), at(1)],
        [cube("b", { share: 0.25 }), at(2)],
      ],
      { mass: 5 },
    );
    assert.deepEqual(masses, { stated: 1, a: 3, b: 1 });
  });

  it("divides a share stated for several parts by their volume and density", () => {
    const { masses } = weigh(
      [
        [cube("trunk"), at(0)],
        [cube("rump", { density: 3 }), at(1)],
        [cube("head", { share: 0.2 }), at(2)],
      ],
      { mass: 10, shares: [{ parts: ["trunk", "rump"], share: 0.8 }] },
    );
    assert.ok(nclose(masses.trunk!, 2, 1e-12));
    assert.ok(nclose(masses.rump!, 6, 1e-12));
    assert.ok(nclose(masses.head!, 2, 1e-12));
  });

  it("refuses a group whose parts cannot take its share", () => {
    const parts: Placed[] = [
      [cube("a"), at(0)],
      [cube("b"), at(1)],
      [cube("own", { share: 0.5 }), at(2)],
      [cube("stated", { mass: 1 }), at(3)],
      [cube("ghost", { density: 0 }), at(4)],
    ];
    const groups: NonNullable<IAutoMovieModelPhysics["shares"]>[] = [
      [{ parts: ["nobody"], share: 0.5 }],
      [{ parts: ["a", "own"], share: 0.5 }],
      [{ parts: ["a", "stated"], share: 0.5 }],
      [{ parts: ["ghost"], share: 0.5 }],
      [{ parts: ["a", "b"], share: -1 }],
      [{ parts: ["a", "b"], share: 0.5, mass: 1 }],
      [{ parts: ["a", "b"] }],
      [
        { parts: ["a", "b"], share: 0.25 },
        { parts: ["b"], share: 0.25 },
      ],
    ];
    for (const shares of groups)
      assert.deepEqual(refuse(parts, { mass: 8, shares }), ["mass"]);
    assert.deepEqual(
      refuse([[cube("a"), at(0)]], {
        density: 8,
        shares: [{ parts: ["a"], share: 1 }],
      }),
      ["mass"],
    );
  });

  it("accepts stated masses whose sum differs from the total by rounding", () => {
    const { properties } = weigh(
      [
        [cube("a", { mass: 0.1 }), at(0)],
        [cube("b", { mass: 0.2 }), at(1)],
      ],
      { mass: 0.3 },
    );
    assert.equal(properties.mass, 0.3);
  });

  it("puts the centre of mass on the measured plane of balance", () => {
    const { masses, properties } = weigh(
      [
        [cube("blade"), at(4)],
        [cube("guard", { share: 1 }), at(0)],
        [cube("pommel", { share: 3 }), at(-1)],
        [cube("sleeve", { mass: 0.5 }), at(0.2)],
      ],
      {
        mass: 6,
        balance: {
          at: {
            part: null,
            offset: { x: 1 },
            facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
          },
          against: ["guard", "pommel"],
        },
      },
    );
    assert.ok(nclose(properties.centerOfMass.x, 1, 1e-12));
    assert.ok(nclose(masses.pommel! / masses.guard!, 3, 1e-12));
    assert.equal(masses.sleeve, 0.5);
    assert.ok(
      nclose(
        Object.values(masses).reduce((sum, mass) => sum + mass, 0),
        6,
        1e-12,
      ),
    );
  });

  it("refuses a plane of balance outside the two groups", () => {
    assert.deepEqual(
      refuse(
        [
          [cube("a"), at(0)],
          [cube("b"), at(1)],
        ],
        {
          mass: 1,
          balance: {
            at: {
              part: null,
              offset: { x: 2 },
              facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
            },
            against: ["a"],
          },
        },
      ),
      ["mass"],
    );
  });

  it("adds up the masses of parts and groups when no total is stated", () => {
    const { own, masses } = weigh(
      [
        [cube("shaft"), at(0)],
        [cube("sleeve", { density: 3 }), at(1)],
        [cube("disc", { mass: 5 }), at(2)],
      ],
      { shares: [{ parts: ["shaft", "sleeve"], mass: 20 }] },
    );
    assert.equal(own, 25);
    assert.deepEqual(masses, { shaft: 5, sleeve: 15, disc: 5 });
    assert.deepEqual(
      refuse(
        [
          [cube("disc", { mass: 5 }), at(0)],
          [cube("shaft"), at(1)],
        ],
        {},
      ),
      ["mass"],
    );
  });

  it("weighs a model by the metre of one part or the area of another", () => {
    const beam: ModelOwnShape = { type: "box", width: 0.1, height: 0.2, depth: 3 };
    const rail: Placed = [cube("rail"), at(5)];
    assert.ok(
      nclose(
        weigh([[{ id: "beam", shape: beam }, at(0)], rail], {
          massPer: { metre: 12, part: "beam", along: "z" },
        }).own,
        36,
        1e-12,
      ),
    );
    const deck: ModelOwnShape = { type: "cylinder", radius: 1.5, height: 0.05 };
    assert.ok(
      nclose(
        weigh([[{ id: "deck", shape: deck }, at(0)], rail], {
          massPer: { squareMetre: 60, part: "deck", across: "y" },
        }).own,
        60 * Math.PI * 1.5 ** 2,
        1e-9,
      ),
    );
  });

  it("weighs a branch as its trunk's wood and leaves the rest to the crown", () => {
    const branch: IAutoMovieModelElement = {
      id: "branch",
      shape: { type: "box", width: 0.5, height: 1, depth: 1 },
      density: { as: "trunk" },
    };
    const tree = (trunk: Partial<IAutoMovieModelElement>) =>
      weigh(
        [
          [cube("trunk", trunk), at(0)],
          [branch, at(1)],
          [cube("crown", trunk.share === undefined ? {} : { share: 1 }), at(2)],
        ],
        { mass: 10 },
      ).masses;
    assert.deepEqual(tree({ mass: 4 }), { trunk: 4, branch: 2, crown: 4 });
    assert.deepEqual(tree({ density: 2 }), { trunk: 5, branch: 2.5, crown: 2.5 });
    assert.deepEqual(tree({ share: 2 }), { trunk: 5, branch: 2.5, crown: 2.5 });
  });

  it("refuses a likeness to no solid part, or to another likeness", () => {
    for (const as of ["nobody", "b", "a"])
      assert.deepEqual(
        refuse(
          [
            [cube("a", { density: { as } }), at(0)],
            [cube("b", { density: { as: "c" } }), at(1)],
            [cube("c"), at(2)],
          ],
          { mass: 1 },
        ),
        ["mass"],
      );
  });

  it("adds a nested model's own bodies to the stated mass", () => {
    const inner: IModelContext = place([[cube("core"), at(0, 0, 2)]], {
      mass: 4,
    });
    const weight: IModelWeight = weighModel(inner)!;
    const context: IModelContext = place(
      [
        [cube("base"), at(0)],
        [
          {
            id: "top",
            shape: { type: "assembly", model: inner.declaration },
          } as IAutoMovieModelElement,
          at(0, 5),
        ],
      ],
      { mass: 1 },
    );
    const bodies: readonly IModelBody[] = weight.bodies;
    context.members.get("top")!.form = {
      solids: [],
      drawn: null,
      surface: null,
      nested: {
        context: inner,
        bodies,
        model: {
          masses: weight.masses,
          parts: [{ id: "core" }],
        },
      } as unknown as IModelCompilation,
    };
    const whole: IModelWeight = weighModel(context)!;
    assert.equal(whole.own, 1);
    assert.equal(whole.properties.mass, 5);
    assert.deepEqual(whole.masses, { base: 1, "top/core": 4 });
    assert.ok(vclose(whole.properties.centerOfMass, at(0, 4, 1.6), 1e-12));
  });

  it("weighs no drawn-only model", () => {
    const context: IModelContext = place([[cube("a"), at(0)]], null);
    assert.equal(weighModel(context), null);
    assert.deepEqual(context.errors, []);
  });

  it("refuses every part with a weight it cannot have", () => {
    assert.deepEqual(
      refuse(
        [
          [cube("negative", { mass: -1 }), at(0)],
          [cube("unknown", { density: NaN }), at(1)],
          [cube("twice", { mass: 1, share: 0.5 }), at(2)],
          [cube("good"), at(3)],
        ],
        { mass: 1 },
      ),
      ["negative", "unknown", "twice"],
    );
  });

  it("refuses a total its parts contradict", () => {
    const totals: [number[], Omit<IAutoMovieModelPhysics, "material">][] = [
      [[3], { mass: 2 }],
      [[1], { mass: 2 }],
      [[1], { mass: 1, density: 1 }],
      [[1], { mass: 1, massPer: { metre: 1, part: "part0", along: "x" } }],
      [[1], { massPer: { metre: -1, part: "part0", along: "x" } }],
      [[1], { massPer: { metre: 1, part: "nobody", along: "x" } }],
      [[0], { mass: 0 }],
      [[1], { density: 0 }],
      [[1], { mass: Infinity }],
    ];
    for (const [masses, physics] of totals)
      assert.deepEqual(
        refuse(
          masses.map(
            (mass, i): Placed => [cube(`part${i}`, { mass }), at(i)],
          ),
          physics,
        ),
        ["mass"],
      );
    assert.deepEqual(
      refuse(
        [
          [cube("stated", { mass: 2 }), at(0)],
          [cube("rest"), at(1)],
        ],
        { mass: 2 },
      ),
      ["mass"],
    );
  });
});
