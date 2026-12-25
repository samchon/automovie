import { LIDDED_CASE_MODELS } from "../../../internal/container-geometry/LIDDED_CASE_MODELS";
import { AutoMovieCompiler } from "@automovie/compiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledModelCavity,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, it } from "vitest";

import { AutoMovieArchetypeLiddedCase } from "./AutoMovieArchetypeLiddedCase";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function compile(params: Omit<AutoMovieArchetypeLiddedCase.IParams, "location">) {
  return compiler.model.compile(AutoMovieArchetypeLiddedCase.create({
    ...params,
  }));
}

function create(params: Parameters<typeof compile>[0] = { model: "thon60" }) {
  const publication = requireArchetypeFixture(compile(params));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["cavity", "pose", "sweep"], sites: ["inside"],
  }));
  return { ...publication.model, reader };
}

function room(
  model: ReturnType<typeof create>,
  load: IAutoMovieCompiledModelCavity.ILoad,
  transfer: IAutoMovieVector3 | null = null,
  lid = 0,
) {
  return model.reader.read({ type: "cavity", id: "inside", load, transfer, state: { lid: [lid] } });
}

/** A block standing on the floor of the room, or at a point. */
function block(
  size: IAutoMovieVector3,
  position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
): IAutoMovieCompiledModelCavity.ILoad {
  return {
    id: "book",
    pose: { position, rotation: IDENTITY },
    shapes: [
      {
        id: "book",
        material: "paper",
        kind: "box",
        halfExtents: { x: size.x / 2, y: size.y / 2, z: size.z / 2 },
        transform: {
          position: { x: 0, y: size.y / 2, z: 0 },
          rotation: IDENTITY,
        },
      },
    ],
  };
}

describe("AutoMovieArchetypeLiddedCase", () => {
  it("leaves the room its maker states between its boards", () => {
    const outside = { width: 0.614, height: 0.414, depth: 0.414 };
    const model = create({ model: "thon60" });
    const { width, depth, height, frame } = model.affordances.find((site) => site.id === "inside")!;
    assert.ok(nclose(width!, 0.6, 1e-12));
    assert.ok(nclose(depth!, 0.4, 1e-12));
    assert.ok(nclose(height!, 0.4, 1e-12));
    assert.ok(vclose(frame.translation, { x: 0, y: 0.007, z: 0 }, 1e-12));

    // Thicker boards at the same outside size shut out what fitted.
    const wide = block({ x: 0.598, y: 0.1, z: 0.2 });
    assert.ok(room(model, wide).success);
    const less = room(create({ model: "specimen", ...outside, wall: 0.01, mass: 14 }), wide);
    assert.ok(!less.success);
    assert.deepEqual(less.errors.map(({ segments }) => segments.at(-1)), ["width"]);
  });

  it("opens about its back edge with everything the lid bears", () => {
    const model = create();
    const opened = model.reader.read({ type: "pose", state: { lid: [90] } });
    assert.ok(opened.success);
    const edge: IAutoMovieVector3 = model.affordances.find((site) => site.id === "lid")!.frame.translation;
    for (const id of ["lidGrip", "top", "label"] as const) {
      const { x, y, z } = model.affordances.find((site) => site.id === id)!.frame.translation;
      assert.ok(
        vclose(
          opened.value.affordances.find((site) => site.id === id)!.frame.translation,
          { x, y: edge.y + (z - edge.z), z: edge.z - (y - edge.y) },
          1e-12,
        ),
        id,
      );
    }
    for (const id of ["inside", "leftGrip", "rightGrip"] as const)
      assert.deepEqual(
        opened.value.affordances.find((site) => site.id === id)!.frame,
        model.affordances.find((site) => site.id === id)!.frame,
      );
    requireDrawnFaults(model.reader.read({ type: "pose", state: { lid: [120] } }));
  });

  it("gives up its load only with the lid up, and shuts over what fits", () => {
    const model = create();
    const book: IAutoMovieVector3 = { x: 0.2, y: 0.05, z: 0.15 };
    const up: IAutoMovieVector3 = { x: 0, y: 0.6, z: 0 };
    assert.ok(!room(model, block(book), up).success);
    assert.ok(room(model, block(book), up, 95).success);

    const floor = model.affordances.find(({ id }) => id === "inside")!.frame.translation;
    const shut = (size: IAutoMovieVector3) => requireArchetypeFixture(model.reader.read({
      type: "sweep",
      start: { lid: [95] },
      end: { lid: [0] },
      obstacles: [{
        id: "book", kind: "box", material: "paper",
        halfExtents: { x: size.x / 2, y: size.y / 2, z: size.z / 2 },
        transform: {
          position: { ...floor, y: floor.y + size.y / 2 },
          rotation: IDENTITY,
        },
      }],
    }));
    const clear = shut(book);
    assert.equal(clear.phase, null);
    assert.equal(clear.part, null);
    const tall = shut({ x: 0.2, y: 0.5, z: 0.15 });
    assert.equal(tall.part, "lid");
    assert.ok(tall.phase !== null && tall.phase >= 0 && tall.phase < 1);
  });

  it("keeps the second maker's board gauge, clear span and mass together", () => {
    const model = create({ model: "flyht120" });
    const cavity = model.affordances.find(({ id }) => id === "inside")!;
    assert.ok(nclose(cavity.width!, LIDDED_CASE_MODELS.flyht120.width - 2 * LIDDED_CASE_MODELS.flyht120.wall, 1e-12));
    assert.ok(nclose(cavity.depth!, LIDDED_CASE_MODELS.flyht120.depth - 2 * LIDDED_CASE_MODELS.flyht120.wall, 1e-12));
    assert.ok(nclose(cavity.frame.translation.y, LIDDED_CASE_MODELS.flyht120.wall, 1e-12));
    assert.ok(nclose(model.properties!.mass, LIDDED_CASE_MODELS.flyht120.mass, 1e-12));
  });

  it("takes a case of an author's own size and reports boards that leave no room", () => {
    const own = { model: "specimen", width: 0.4, height: 0.25, depth: 0.3, mass: 4 } as const;
    const cavity = create({ ...own, wall: 0.012 }).affordances.find(({ id }) => id === "inside")!;
    assert.ok(nclose(cavity.width!, 0.376, 1e-12));
    assert.ok(nclose(cavity.height!, 0.226, 1e-12));
    assert.ok(nclose(cavity.depth!, 0.276, 1e-12));
    requireDrawnFaults(compile({ ...own, wall: 0.13 }));
    requireDrawnFaults(compile({ ...own, wall: 0 }));
  });

  it("turns each latch down off its keeper", () => {
    const model = create();
    const at = (state: Record<string, number[]>, id: string) => {
      const pose = requireArchetypeFixture(model.reader.read({ type: "pose", state }));
      return pose.affordances.find((site) => site.id === id)!.frame.translation;
    };
    for (const [latch, tab] of [["leftLatch", "leftLatchGrip"], ["rightLatch", "rightLatchGrip"]] as const) {
      const shut = at({}, tab);
      assert.ok(nclose(shut.y, 0.414, 1e-12), `${tab} at the lid's top`);
      const open = at({ [latch]: [120] }, tab);
      // The lid's front edge is 0.207 ahead of the middle.
      assert.ok(open.y < 0.36 && open.z > 0.25, `${tab} down and ahead`);
    }
  });

  it("opens to a custom build opening angle", () => {
    const model = create({ model: "thon60", build: { opening: 105 } });
    const lid = model.affordances.find(({ id }) => id === "lid");
    assert.equal(lid?.travel, 105);
    assert.ok(model.reader.read({ type: "pose", state: { lid: [105] } }).success);
  });
});
