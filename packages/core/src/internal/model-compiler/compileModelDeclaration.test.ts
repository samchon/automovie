import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModel,
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import { compileModelDeclaration } from "./compileModelDeclaration";

const FRAME: IAutoMovieModelElement = {
  id: "frame",
  shape: { type: "box", width: 0.1, height: 2, depth: 0.1 },
  color: "#804020",
};
const LEAF: IAutoMovieModelElement = {
  id: "leaf",
  shape: { type: "box", width: 0.9, height: 2, depth: 0.04 },
};
const KNOB: IAutoMovieModelElement = {
  id: "knob",
  shape: { type: "sphere", radius: 0.03 },
  density: 4,
};
const HINGE: IAutoMovieModelJoint = {
  id: "hinge",
  kind: "hinge",
  at: { part: "leaf", align: { x: "min" } },
  carries: ["leaf", "knob"],
  rides: null,
  travel: 90,
};
const LATCH: IAutoMovieModelJoint = {
  id: "latch",
  kind: "knob",
  at: { part: "leaf", align: { x: "max", z: "max" }, turn: { x: 90 } },
  carries: [],
  travel: 45,
};

/** A door whose leaf turns and carries a knob. */
const DOOR: IAutoMovieModelDeclaration = {
  name: "door",
  dimensions: {
    family: "door",
    values: {},
    choices: {},
    bands: {},
    figures: {},
    units: {},
  },
  parts: [FRAME, LEAF, KNOB],
  connections: [
    { parent: { part: null }, child: { part: "frame", align: { y: "min" } } },
    {
      parent: { part: "frame", align: { x: "max" } },
      child: { part: "leaf", align: { x: "min" } },
    },
    {
      parent: { part: "leaf", align: { z: "max" }, offset: { x: 0.4 } },
      child: { part: "knob", align: { z: "min" } },
    },
  ],
  joints: [HINGE, LATCH],
  physics: { material: "wood", mass: 20 },
};

function compile(
  changes: Partial<IAutoMovieModelDeclaration> = {},
): IAutoMovieCompiledModel {
  const result = compileModelDeclaration({ ...DOOR, ...changes });
  if (!result.success) assert.fail(JSON.stringify(result.errors, null, 2));
  return result.value.model;
}

/** The entries found wrong. */
function refuse(changes: Partial<IAutoMovieModelDeclaration>): string[] {
  const result = compileModelDeclaration({ ...DOOR, ...changes });
  assert.equal(result.success, false);
  return result.success ? [] : result.errors.map(({ axis }) => axis);
}

function affordance(
  model: IAutoMovieCompiledModel,
  id: string,
): IAutoMovieAffordance {
  const found: IAutoMovieAffordance | undefined = model.affordances.find(
    (one: IAutoMovieAffordance): boolean => one.id === id,
  );
  assert.ok(found !== undefined, id);
  return found;
}

describe("compileModelDeclaration", () => {
  it("publishes the parts in declared order, each with a material", () => {
    const model: IAutoMovieCompiledModel = compile();
    assert.deepEqual(
      model.parts.map(({ id }) => id),
      ["frame", "leaf", "knob"],
    );
    const known: Set<string> = new Set(model.materials.map(({ id }) => id));
    for (const { material } of model.parts) assert.ok(known.has(material!));
  });

  it("divides the stated mass among the parts", () => {
    const { properties, masses } = compile();
    assert.ok(nclose(properties!.mass, 20, 1e-12));
    assert.ok(
      nclose(
        Object.values(masses).reduce((sum, mass) => sum + mass, 0),
        20,
        1e-12,
      ),
    );
  });

  it("weighs nothing for a drawn-only model", () => {
    const { properties, material } = compile({ physics: null });
    assert.equal(properties, null);
    assert.equal(material, null);
  });

  it("lets a joint ride the one that carries the part it stands on", () => {
    const model: IAutoMovieCompiledModel = compile();
    assert.equal(affordance(model, "hinge").rides, undefined);
    assert.equal(affordance(model, "latch").rides, "hinge");
    assert.deepEqual(affordance(model, "hinge").parts, ["leaf", "knob"]);
    assert.ok(
      vclose(affordance(model, "hinge").frame.translation, {
        x: 0.05,
        y: 1,
        z: 0,
      }),
    );
  });

  it("refuses a joint on its own part that states nothing it rides", () => {
    const { rides: _, ...silent } = HINGE;
    assert.ok(refuse({ joints: [silent, LATCH] }).includes("hinge"));
  });

  it("refuses a part two joints carry", () => {
    assert.deepEqual(
      refuse({ joints: [HINGE, { ...LATCH, carries: ["knob"] }] }),
      ["latch"],
    );
  });

  it("refuses joints that ride or follow one another", () => {
    assert.ok(
      refuse({
        joints: [{ ...HINGE, rides: "latch" }, LATCH],
      }).length > 0,
    );
    assert.ok(
      refuse({
        joints: [
          { ...HINGE, follows: { type: "ratio", id: "latch", ratio: 1 } },
          { ...LATCH, follows: { type: "ratio", id: "hinge", ratio: 1 } },
        ],
      }).length > 0,
    );
  });

  it("takes a stack-top's outline from the face it lies on", () => {
    const model: IAutoMovieCompiledModel = compile({
      sites: [
        {
          id: "lintel",
          kind: "stack-top",
          at: { part: "frame", align: { y: "max" } },
        },
      ],
    });
    const { extent, frame } = affordance(model, "lintel");
    assert.ok(nclose(frame.translation.y, 2));
    assert.ok(
      nclose(Math.max(...extent!.map(({ x }) => x)), 0.05) &&
        nclose(Math.min(...extent!.map(({ z }) => z)), -0.05),
    );
  });

  it("checks a second connection instead of moving the part", () => {
    const closing: IAutoMovieModelConnection = {
      parent: { part: null, offset: { x: 0.95, y: 1 } },
      child: { part: "leaf", align: { x: "max" } },
    };
    compile({ connections: [...DOOR.connections!, closing] });
    for (const parent of [
      { part: null, offset: { x: 0.951, y: 1 } },
      // Half a turn leaves every crossed axis square.
      { part: null, offset: { x: 0.95, y: 1 }, turn: { y: 180 } },
    ])
      assert.deepEqual(
        refuse({ connections: [...DOOR.connections!, { ...closing, parent }] }),
        ["leaf"],
      );
  });

  it("lays a strap and a pad round a block that is placed after them", () => {
    const belt = { x: 0, y: 0, z: 1 };
    const plane = { part: "block", facing: { out: belt } } as const;
    const model: IAutoMovieCompiledModel = compile({
      joints: [],
      parts: [
        {
          id: "girth",
          shape: {
            type: "strap",
            round: "block",
            plane,
            toward: { x: 0, y: -1, z: 0 },
            from: { part: "block", offset: { x: 0.6, y: 0.2 } },
            to: { part: "block", offset: { x: -0.6, y: 0.2 } },
            radius: 0.01,
            segments: 12,
          },
        },
        {
          id: "pad",
          shape: {
            type: "drape",
            round: "block",
            plane,
            out: { x: 0, y: 1, z: 0 },
            toward: { x: 1, y: 0, z: 0 },
            length: 0.2,
            width: 0.3,
            thickness: 0.02,
            segments: 2,
          },
        },
        {
          id: "block",
          shape: {
            type: "convex",
            points: [-0.5, 0.5].flatMap((x) =>
              [-0.5, 0.5].flatMap((y) => [-1, 1].map((z) => ({ x, y, z }))),
            ),
          },
        },
      ],
      connections: [
        {
          parent: { part: null, offset: { x: 3, y: 2 } },
          child: { part: "block" },
        },
      ],
    });
    for (const [id, count] of [
      ["girth", 12],
      ["pad", 2],
    ] as const)
      assert.equal(
        model.parts.filter((part) => part.id.startsWith(`${id}-`)).length,
        count,
      );
    // The pad starts on the block's top at its middle, half its thickness up.
    const { translation } = model.parts.find(({ id }) => id === "pad-0")!
      .transform!;
    assert.ok(vclose(translation, { x: 3.05, y: 2.51, z: 0 }, 1e-12));
  });

  it("nests a model under the assembly's id and adds its mass", () => {
    const model: IAutoMovieCompiledModel = compile({
      parts: [FRAME, { id: "door", shape: { type: "assembly", model: DOOR } }],
      connections: [
        {
          parent: { part: "frame", align: { y: "max" } },
          child: { part: "door" },
        },
      ],
      joints: [
        {
          id: "lift",
          kind: "slider",
          at: { part: "frame" },
          carries: ["door"],
          travel: 1,
        },
      ],
      physics: { material: "wood", mass: 5 },
    });
    assert.deepEqual(
      model.parts.map(({ id }) => id),
      ["frame", "door/frame", "door/leaf", "door/knob"],
    );
    assert.ok(nclose(model.properties!.mass, 25, 1e-12));
    // The nested hinge keeps its leaf; the lift moves the hinge and the rest.
    assert.equal(affordance(model, "door/hinge").rides, "lift");
    assert.equal(affordance(model, "door/latch").rides, "door/hinge");
    assert.deepEqual(affordance(model, "door/hinge").parts, [
      "door/leaf",
      "door/knob",
    ]);
    assert.deepEqual(affordance(model, "lift").parts, ["door/frame"]);
    assert.ok(
      vclose(affordance(model, "door/hinge").frame.translation, {
        x: 0.05,
        y: 2,
        z: 0,
      }),
    );
  });

  it("binds a nested skin to the nested parts where they stand", () => {
    const coat: IAutoMovieModelDeclaration = {
      ...DOOR,
      parts: [
        {
          id: "block",
          shape: {
            type: "convex",
            points: [-1, 1].flatMap((x) =>
              [-1, 1].flatMap((y) => [-1, 1].map((z) => ({ x, y, z }))),
            ),
          },
        },
        {
          id: "bone",
          shape: {
            type: "strut",
            radius: 0.01,
            from: { part: "block", align: { y: "min" } },
            to: { part: "block", align: { y: "max" } },
          },
        },
        {
          id: "coat",
          shape: {
            type: "skin",
            tubes: [{ type: "cover", parts: ["block"], bones: ["bone"] }],
          },
        },
      ],
      connections: [],
      joints: [],
    };
    const { parts } = compile({
      parts: [FRAME, { id: "beast", shape: { type: "assembly", model: coat } }],
      connections: [
        {
          parent: { part: "frame", offset: { x: 2 }, turn: { y: 30 } },
          child: { part: "beast" },
        },
      ],
      joints: [],
    });
    const { geometry } = parts.find(({ id }) => id === "beast/coat")!;
    assert.ok(geometry.type === "mesh");
    const { joints, binds } = geometry.mesh.partSkin!;
    assert.deepEqual(joints, ["beast/bone"]);
    assert.deepEqual(
      binds[0],
      parts.find(({ id }) => id === "beast/bone")!.transform,
    );
  });

  it("lays a line between its ends and turns the grip that holds it", () => {
    const model: IAutoMovieCompiledModel = compile({
      sites: [
        {
          id: "pull",
          kind: "handle",
          symmetry: "round",
          at: { part: null, offset: { x: 1, y: 3, z: 1 } },
        },
      ],
      lines: [
        {
          id: "cord",
          from: { part: "frame", align: { y: "max" } },
          to: { part: null, contact: "pull", overhang: 0.2 },
          radius: 0.004,
        },
      ],
    });
    const direction: IAutoMovieVector3 = rotateVector(
      affordance(model, "pull").frame.rotation,
      { x: 1, y: 0, z: 0 },
    );
    const third: number = 1 / Math.sqrt(3);
    assert.ok(vclose(direction, { x: third, y: third, z: third }));
    const cord = model.parts.find(({ id }) => id === "cord")!;
    assert.ok(cord.geometry.type === "primitive");
    assert.ok(cord.geometry.shape.type === "cylinder");
    assert.ok(nclose(cord.geometry.shape.height, Math.sqrt(3) + 0.2));
    assert.deepEqual(
      model.spans.map(({ id }) => id),
      ["cord"],
    );
  });

  it("spans a site between two places and hangs a part from its middle", () => {
    const model: IAutoMovieCompiledModel = compile({
      parts: [FRAME, KNOB],
      connections: [
        DOOR.connections![0]!,
        { parent: { part: null, contact: "string" }, child: { part: "knob" } },
      ],
      joints: [],
      sites: [
        {
          id: "string",
          kind: "bar",
          radius: 0.001,
          at: { part: "frame", align: { x: "max", y: "min" } },
          to: { part: null, offset: { x: 1.05, y: 0 } },
        },
      ],
    });
    const { frame, length } = affordance(model, "string");
    assert.ok(nclose(length!, 1));
    assert.ok(vclose(frame.translation, { x: 0.55, y: 0, z: 0 }));
    const knob = model.parts.find(({ id }) => id === "knob")!;
    assert.ok(vclose(knob.transform!.translation, frame.translation));
  });

  it("refuses two entries of one id and a fragment of an unknown part", () => {
    assert.deepEqual(refuse({ parts: [...DOOR.parts, KNOB] }), ["knob"]);
    assert.deepEqual(
      refuse({ fragments: [{ id: "shard", parts: ["pane"] }] }),
      ["shard"],
    );
  });

  it("leaves out a bar whose anchors meet, and its group's mass goes to the rest", () => {
    /** A shaft from the hand at 0.3 m to a collar `gap` beyond it. */
    function shaft(
      gap: number,
      changes: Partial<IAutoMovieModelDeclaration> = {},
      rim?: "from" | "to",
    ) {
      const along = (x: number): IAutoMovieModelAnchor => ({ part: null, offset: { x } });
      return compileModelDeclaration({
        ...DOOR,
        connections: [],
        joints: [],
        physics: { material: "steel", shares: [{ parts: ["grip", "end"], mass: 20 }] },
        ...changes,
        parts: [
          {
            id: "grip",
            shape: { type: "strut", radius: 0.0125, from: along(-0.3), to: along(0.3) },
          },
          {
            id: "end",
            shape: {
              type: "strut",
              radius: 0.0125,
              from: along(0.3),
              to: { part: null, offset: { x: 0.3 }, reach: { x: gap } },
              vanish: true,
              ...(rim === undefined ? {} : { rim }),
            },
          },
          ...(changes.parts ?? []),
        ],
      });
    }
    const long = shaft(0.1);
    assert.ok(long.success);
    assert.deepEqual(long.value.model.parts.map(({ id }) => id), ["grip", "end"]);
    assert.ok(nclose(long.value.model.masses.grip! + long.value.model.masses.end!, 20, 1e-12));
    const met = shaft(0);
    assert.ok(met.success);
    assert.deepEqual(met.value.model.parts.map(({ id }) => id), ["grip"]);
    assert.ok(nclose(met.value.model.masses.grip!, 20, 1e-12));
    assert.equal(met.value.model.masses.end, undefined);

    const reasons = (result: ReturnType<typeof shaft>): string[] =>
      result.success ? [] : result.errors.map(({ reason }) => reason);
    // A part placed on it, and a site on it, are refused.
    assert.match(
      reasons(
        shaft(0, {
          parts: [{ id: "cap", shape: { type: "sphere", radius: 0.02 } }],
          connections: [{ parent: { part: "end" }, child: { part: "cap" } }],
        }),
      ).join("\n"),
      /reads "end", which is left out where its anchors meet/,
    );
    assert.match(
      reasons(
        shaft(0, {
          sites: [{ id: "tip", kind: "handle", at: { part: "end" } }],
        }),
      ).join("\n"),
      /"end" is left out where its anchors meet, so nothing may name it/,
    );
    // Only a bar whose length its anchors give alone may be left out.
    assert.match(
      reasons(shaft(0.1, {}, "to")).join("\n"),
      /states a radius in metres or a section, and no length, rim, scale or clear/,
    );
  });

  it("reports the same model for the same declaration", () => {
    assert.deepEqual(compile(), compile());
  });

  it("slopes a face at a stated angle, the setback found by a line to a plane", () => {
    // A curb, and above it a block whose front face leans back at 55 degrees
    // from the ground for a height of 0.25 m: the face's top corners are where a
    // line from the curb's front edge at that angle meets the face's top.
    const [width, depth, curb, face] = [1, 0.6, 0.08, 0.25];
    const corner = (x: "min" | "max", z: "min" | "max") =>
      ({ part: "curb", align: { x, y: "max", z } }) as const;
    const top = (x: "min" | "max"): IAutoMovieModelAnchor => ({
      part: "curb",
      cast: {
        from: corner(x, "max"),
        toward: { to: { ...corner(x, "max"), turn: { x: 55 - 90 }, reach: { y: 1 } } },
        stop: { plane: { part: "curb", align: { y: "max" }, offset: { y: face } } },
      },
    });
    const result = compileModelDeclaration({
      name: "barrier",
      dimensions: DOOR.dimensions,
      parts: [
        { id: "curb", shape: { type: "box", width, height: curb, depth } },
        {
          id: "lower",
          shape: {
            type: "convex",
            points: [
              corner("min", "min"),
              corner("max", "min"),
              corner("min", "max"),
              corner("max", "max"),
              { ...corner("min", "min"), offset: { y: face } },
              { ...corner("max", "min"), offset: { y: face } },
              top("min"),
              top("max"),
            ],
          },
        },
      ],
      connections: [
        { parent: { part: null }, child: { part: "curb", align: { y: "min" } } },
        { parent: { part: null }, child: { part: "lower" } },
      ],
      physics: null,
    });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const cell = result.value.model.cells.get("lower")!;
    const front: number = Math.max(...cell.points.map(({ z }) => z));
    const high = cell.points.filter(({ y }) => nclose(y, curb + face));
    assert.equal(high.length, 4);
    // The top's front lies face / tan(55 degrees) behind the curb's front.
    assert.ok(nclose(Math.max(...high.map(({ z }) => z)), front - face / Math.tan((55 * Math.PI) / 180)));
  });

  it("gives every part of one shape its own data", () => {
    const twin: IAutoMovieModelElement = { ...FRAME, id: "twin" };
    const changes: Partial<IAutoMovieModelDeclaration> = {
      parts: [...DOOR.parts, twin],
      connections: [
        ...(DOOR.connections ?? []),
        { parent: { part: "frame", align: { x: "min" } }, child: { part: "twin", align: { x: "max" } } },
      ],
    };
    const model: IAutoMovieCompiledModel = compile(changes);
    const of = (id: string) => model.parts.find((part) => part.id === id)!.geometry;
    const [frame, other] = [of("frame"), of("twin")];
    assert.deepEqual(frame, other);
    assert.notEqual(frame, other);
    const before: string = JSON.stringify(other);
    (frame as { shape: { width: number } }).shape.width = -1;
    assert.equal(JSON.stringify(other), before);
    assert.deepEqual(compile(changes).parts.find((part) => part.id === "frame")!.geometry, other);

    // Cells of one convex shape too.
    const corner: IAutoMovieModelElement = {
      id: "corner",
      shape: {
        type: "convex",
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 0, y: 0, z: 1 },
        ],
      },
    };
    const result = compileModelDeclaration({
      name: "corners",
      dimensions: DOOR.dimensions,
      parts: [corner, { ...corner, id: "copy" }],
      connections: [],
      physics: null,
    });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const { cells } = result.value.model;
    const [one, two] = [cells.get("corner")!, cells.get("copy")!];
    assert.deepEqual(one, two);
    assert.notEqual(one, two);
    for (const [id, cell] of [["corner", one], ["copy", two]] as const)
      assert.equal(cell.geometry, result.value.model.parts.find((part) => part.id === id)!.geometry);
    (one.points as IAutoMovieVector3[])[0] = { x: 9, y: 9, z: 9 };
    assert.deepEqual(two.points[0], { x: 0, y: 0, z: 0 });
  });

  it("covers three repeated thirds of a crown across its bands", () => {
    const steps: number[] = [0, 1, 2, 3, 4, 5, 6].map((k) => k / 6);
    for (const height of steps.map((t) => 1.524 + t * (6.096 - 1.524)))
      for (const width of steps.map((t) => 1.524 + t * (4.572 - 1.524))) {
        const base: number = 0.08 * height;
        const middle: number = (base + height) / 2;
        const across: number = width / 2;
        const { parts } = compile({
          parts: [
            {
              id: "third",
              opacity: 0,
              shape: {
                type: "ellipsoid",
                radii: { x: across, y: (height - base) / 2, z: across },
                latitudes: 6,
                longitudes: 6,
                arc: { from: 30, to: 150 },
              },
            },
            {
              id: "stem",
              shape: {
                type: "strut",
                radius: 0.01 * width,
                from: { part: null, reach: { z: 0.06 * across } },
                to: { part: null, reach: { y: middle, z: 0.4 * across } },
              },
            },
            {
              id: "crown",
              shape: {
                type: "skin",
                tubes: [
                  {
                    type: "cover",
                    parts: [0, 1, 2].map((k) => `third-${k}`),
                    bones: [0, 1, 2].map((k) => `stem-${k}`),
                  },
                ],
              },
            },
          ],
          repeats: [
            {
              parts: ["third", "stem"],
              at: { part: null, turn: { y: 60 } },
              course: { type: "circle" },
              count: 3,
              joints: [
                {
                  id: "stem",
                  kind: "hinge",
                  at: {
                    part: "stem",
                    align: { y: "min" },
                    axes: "model",
                    facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
                  },
                  carries: ["stem", "third"],
                  rides: null,
                  travel: 90,
                  reverse: 90,
                },
              ],
            },
          ],
          connections: [
            {
              parent: { part: null, reach: { y: middle } },
              child: { part: "third" },
            },
          ],
          joints: [],
          physics: { mass: 7, material: "wood" },
        });
        const crown: IAutoMovieCompiledModel["parts"][number] = parts.find(
          ({ id }) => id === "crown",
        )!;
        assert.ok(crown.geometry.type === "mesh", `${height} by ${width}`);
        assert.deepEqual(crown.geometry.mesh.partSkin!.joints.length, 3);
      }
  });
});
