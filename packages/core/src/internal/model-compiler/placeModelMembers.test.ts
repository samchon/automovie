import { nclose, qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelContext } from "./IModelContext";
import { ModelFormCache } from "./ModelFormCache";
import { createModelContext } from "./createModelContext";
import { placeModelMembers } from "./placeModelMembers";

const TOP: IAutoMovieModelElement = {
  id: "top",
  shape: { type: "box", width: 1.2, height: 0.04, depth: 0.8 },
};
const LEG: IAutoMovieModelElement = {
  id: "leg",
  shape: { type: "cylinder", radius: 0.03, height: 0.7 },
};

function declare(
  parts: readonly IAutoMovieModelElement[],
  connections: readonly IAutoMovieModelConnection[],
): IAutoMovieModelDeclaration {
  return {
    name: "table",
    dimensions: {
      family: "table",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts,
    connections,
    physics: null,
  };
}

function place(
  parts: readonly IAutoMovieModelElement[],
  connections: readonly IAutoMovieModelConnection[],
): IModelContext {
  const context: IModelContext = createModelContext(
    declare(parts, connections),
    new ModelFormCache(),
  );
  placeModelMembers(context);
  return context;
}

/** A point of a part, in the model. */
function read(
  context: IModelContext,
  id: string,
  local: Partial<IAutoMovieVector3>,
): IAutoMovieVector3 {
  assert.deepEqual(context.errors, []);
  return prepareCompose(context.members.get(id)!.frame!)({
    position: { x: 0, y: 0, z: 0, ...local },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  }).position;
}

describe("placeModelMembers", () => {
  it("brings the child's anchor onto the parent's", () => {
    const context: IModelContext = place(
      [LEG, TOP],
      [
        {
          parent: { part: null, offset: { y: 0.74 } },
          child: { part: "top", align: { y: "max" } },
        },
        {
          parent: {
            part: "top",
            align: { x: "min", y: "min", z: "max" },
            offset: { x: 0.05, z: -0.05 },
          },
          child: { part: "leg", align: { y: "max" } },
        },
      ],
    );
    assert.ok(
      vclose(read(context, "leg", { y: 0.35 }), { x: -0.55, y: 0.7, z: 0.35 }),
    );
    assert.ok(
      vclose(read(context, "leg", { y: -0.35 }), { x: -0.55, y: 0, z: 0.35 }),
    );
  });

  it("shifts, turns, then reaches along the turned axes", () => {
    const context: IModelContext = place(
      [LEG],
      [
        {
          parent: {
            part: null,
            offset: { x: 1 },
            turn: { y: 90 },
            reach: { x: 0.5 },
          },
          child: { part: "leg" },
        },
      ],
    );
    // A quarter turn about +Y takes +X to -Z.
    assert.ok(vclose(read(context, "leg", {}), { x: 1, y: 0, z: -0.5 }));
  });

  it("turns a placed part with the child's own anchor", () => {
    const anchor = { offset: { x: 0.1, y: 0.2 }, turn: { x: 20, y: 50, z: 70 } };
    const context: IModelContext = place(
      [LEG],
      [
        {
          parent: { part: null, ...anchor },
          child: { part: "leg", ...anchor },
        },
      ],
    );
    const { position, rotation } = context.members.get("leg")!.frame!;
    assert.ok(vclose(position, { x: 0, y: 0, z: 0 }));
    assert.ok(qclose(rotation, { x: 0, y: 0, z: 0, w: 1 }));
  });

  it("ends a strut on both its anchors", () => {
    const from: IAutoMovieVector3 = { x: -0.2, y: 0, z: 0.1 };
    const to: IAutoMovieVector3 = { x: 0.3, y: 0.9, z: -0.4 };
    const context: IModelContext = place(
      [
        {
          id: "rail",
          shape: {
            type: "strut",
            radius: 0.02,
            from: { part: null, offset: from },
            to: { part: null, offset: to },
          },
        },
      ],
      [],
    );
    const half: number = Math.hypot(0.5, 0.9, 0.5) / 2;
    assert.ok(vclose(read(context, "rail", { y: -half }), from));
    assert.ok(vclose(read(context, "rail", { y: half }), to));
    const geometry = context.members.get("rail")!.form!.solids[0]!.geometry;
    assert.ok(geometry.type === "primitive");
    assert.ok(geometry.shape.type === "cylinder");
    assert.ok(nclose(geometry.shape.height, 2 * half));
  });

  it("draws back a leaning strut until its rim meets the floor", () => {
    for (const rim of ["from", "to"] as const) {
      const foot: IAutoMovieModelAnchor = { part: null, offset: { x: 0.5 } };
      const top: IAutoMovieModelAnchor = { part: null, offset: { y: 1 } };
      const [from, to] = rim === "from" ? [foot, top] : [top, foot];
      const context: IModelContext = place(
        [{ id: "leg", shape: { type: "strut", radius: 0.05, from, to, rim } }],
        [],
      );
      const { run } = context.members.get("leg")!.form!;
      const end: number = (rim === "from" ? -1 : 1) * (run! / 2);
      const lows: number[] = [-0.05, 0.05].map(
        (x) => read(context, "leg", { x, y: end }).y,
      );
      assert.ok(nclose(Math.min(...lows), 0));
      assert.ok(vclose(read(context, "leg", { y: -end }), { x: 0, y: 1, z: 0 }));
    }
  });

  it("winds what a rope's other parts leave of it, once they are laid", () => {
    const radius: number = 0.3;
    const turns = (reach: number): number => {
      const context: IModelContext = place(
        [
          {
            id: "coil",
            shape: {
              type: "torus",
              radius,
              tube: 0.005,
              winds: { length: 4 * Math.PI * radius + 1, after: ["spoke"] },
            },
          },
          {
            id: "one",
            shape: { type: "torus", radius, tube: 0.005 },
          },
          {
            id: "spoke",
            shape: {
              type: "strut",
              radius: 0.005,
              from: { part: null },
              to: { part: null, offset: { x: reach } },
            },
          },
        ],
        [],
      );
      assert.deepEqual(context.errors, []);
      const [coil, one] = ["coil", "one"].map(
        (id) => context.members.get(id)!.form!.solids.length,
      );
      return coil! / one!;
    };
    assert.equal(turns(1), 2);
    assert.equal(turns(1 + 2 * Math.PI * radius), 1);
  });

  it("stretches a wedge to points on parts that are placed later", () => {
    const wedge: IAutoMovieModelElement = {
      id: "wedge",
      shape: {
        type: "convex",
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0.1, y: 0, z: 0 },
          { x: 0, y: 0, z: 0.1 },
          { part: "leg", align: { y: "max" } },
        ],
      },
    };
    const connect = (
      child: Omit<IAutoMovieModelAnchor, "part">,
    ): IAutoMovieModelConnection[] => [
      {
        parent: { part: null, offset: { x: 1 }, turn: { y: 90 } },
        child: { part: "wedge", ...child },
      },
      { parent: { part: null, offset: { z: 2 } }, child: { part: "leg" } },
    ];
    const context: IModelContext = place(
      [wedge, LEG],
      connect({ offset: { y: 0.05 } }),
    );
    assert.deepEqual(context.errors, []);
    const { points } = context.members.get("wedge")!.form!.solids[0]!.cell!;
    const tips: IAutoMovieVector3[] = points.map((point) =>
      read(context, "wedge", point),
    );
    assert.ok(tips.some((tip) => vclose(tip, { x: 0, y: 0.35, z: 2 })));
    // Its own lowest point is not known before its place, nor is its own frame.
    assert.deepEqual(
      place([wedge, LEG], connect({ align: { y: "min" } })).errors.map(
        ({ axis }) => axis,
      ),
      ["wedge"],
    );
    const circle: IAutoMovieModelElement = {
      ...wedge,
      shape: { type: "convex", points: [{ part: "wedge" }] },
    };
    assert.deepEqual(
      place([circle], []).errors.map(({ value }) => value),
      [["wedge", "wedge"]],
    );
  });

  it("draws an extrusion without solids, and no other shape", () => {
    const plate: IAutoMovieModelElement = {
      id: "plate",
      shape: {
        type: "extrusion",
        outer: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 0, y: 1 },
        ],
        depth: 0.1,
      },
    };
    const { members, errors } = place(
      [plate, { ...plate, id: "face", drawn: true }],
      [],
    );
    assert.deepEqual(errors, []);
    assert.ok(members.get("plate")!.form!.solids.length > 0);
    assert.deepEqual(members.get("face")!.form!.solids, []);
    assert.deepEqual(
      place([{ ...LEG, drawn: true }], []).errors.map(({ axis }) => axis),
      ["leg"],
    );
  });

  it("places an assembly by one of its own parts", () => {
    const table: IAutoMovieModelDeclaration = declare(
      [TOP, LEG],
      [
        {
          parent: { part: "top", align: { x: "max", y: "min" } },
          child: { part: "leg", align: { y: "max" } },
        },
      ],
    );
    const context: IModelContext = place(
      [{ id: "desk", shape: { type: "assembly", model: table } }],
      [
        {
          parent: { part: null },
          child: { part: "desk/leg", align: { y: "min" } },
        },
      ],
    );
    assert.ok(
      vclose(read(context, "desk", { x: 0.6, y: -0.02 }), {
        x: 0,
        y: 0.7,
        z: 0,
      }),
    );
  });

  it("forms equal shapes once", () => {
    const context: IModelContext = place(
      [LEG, { ...LEG, id: "other" }, TOP],
      [],
    );
    assert.equal(
      context.members.get("leg")!.form,
      context.members.get("other")!.form,
    );
    assert.equal(context.forms.size, 2);
  });

  it("refuses parts that place one another", () => {
    const { errors } = place(
      [TOP, LEG],
      [
        { parent: { part: "top" }, child: { part: "leg" } },
        { parent: { part: "leg" }, child: { part: "top" } },
      ],
    );
    assert.equal(errors.length, 1);
    assert.deepEqual(
      new Set(errors[0]!.value as string[]),
      new Set(["leg", "top"]),
    );
  });

  it("refuses a part it was not given, and a part placed on itself", () => {
    for (const parent of ["bottom", "leg"])
      assert.deepEqual(
        place(
          [LEG],
          [{ parent: { part: parent }, child: { part: "leg" } }],
        ).errors.map(({ axis }) => axis),
        ["leg"],
      );
  });

  /** A bent leg of two bars whose lower one slopes forward. */
  function legs(
    stands: IAutoMovieModelAnchor.IStand,
  ): readonly IAutoMovieModelElement[] {
    const hip: IAutoMovieModelAnchor = { part: null, offset: { z: 0.2 }, stands };
    const knee: IAutoMovieModelAnchor = { part: "thigh", align: { y: "max" } };
    return [
      {
        id: "thigh",
        shape: {
          type: "strut",
          radius: 0.04,
          from: hip,
          to: { ...hip, turn: { x: 10 }, reach: { y: -0.5 } },
        },
      },
      {
        id: "shank",
        shape: {
          type: "strut",
          radius: 0.03,
          from: knee,
          to: { ...knee, axes: "model", turn: { x: -20 }, reach: { y: -0.4 } },
        },
      },
    ];
  }

  it("hangs a leg at the height that puts its sole on the floor", () => {
    const context: IModelContext = place(
      legs({ part: "shank", align: { y: "max", z: "max" } }),
      [],
    );
    const radian: number = Math.PI / 180;
    const sole: IAutoMovieVector3 = read(context, "shank", { y: 0.2, z: 0.03 });
    const other: IAutoMovieVector3 = read(context, "shank", {
      y: 0.2,
      z: -0.03,
    });
    assert.ok(Math.abs(Math.min(sole.y, other.y)) < 1e-12);
    const hip: IAutoMovieVector3 = read(context, "thigh", { y: -0.25 });
    assert.ok(
      nclose(
        hip.y,
        0.5 * Math.cos(10 * radian) +
          0.4 * Math.cos(20 * radian) +
          0.03 * Math.sin(20 * radian),
      ),
    );
    assert.ok(nclose(hip.z, 0.2));
  });

  it("refuses a standing part that does not hang from the anchor", () => {
    const shelf: IAutoMovieModelElement = { ...TOP, id: "shelf" };
    assert.deepEqual(
      place([...legs({ part: "shelf" }), shelf], []).errors.map(
        ({ axis }) => axis,
      ),
      ["thigh"],
    );
  });

  it("refuses a standing part that another place holds up", () => {
    const [thigh] = legs({ part: "brace", align: { y: "center" } });
    const brace: IAutoMovieModelElement = {
      id: "brace",
      shape: {
        type: "strut",
        radius: 0.01,
        from: { part: "thigh", align: { y: "max" } },
        to: { part: null, offset: { z: 1 } },
      },
    };
    assert.deepEqual(
      place([thigh!, brace], []).errors.map(({ axis }) => axis),
      ["thigh"],
    );
  });

  it("stands a whole model on its lowest point", () => {
    const context: IModelContext = createModelContext(
      {
        ...declare(
          [LEG, TOP],
          [
            {
              parent: { part: "top", align: { y: "min" } },
              child: { part: "leg", align: { y: "max" } },
            },
          ],
        ),
        stands: true,
      },
      new ModelFormCache(),
    );
    placeModelMembers(context);
    assert.ok(nclose(read(context, "leg", { y: -0.35 }).y, 0));
    assert.ok(nclose(read(context, "top", {}).y, 0.72));
  });

  it("keeps a part on the model's frame when nothing places it", () => {
    const frame: IAutoMovieRigidTransform = place([LEG], []).members.get("leg")!
      .frame!;
    assert.deepEqual(frame, {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
  });
});
