import type { IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeResistanceBand } from "./AutoMovieArchetypeResistanceBand";

const { loop, mini, tube } = GYM_INPUTS.resistanceBand;

function prepare(declaration: ReturnType<typeof AutoMovieArchetypeResistanceBand.create>) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const { model } = publication;
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["pose", "extent"], sites: model.affordances.map(({ id }) => id),
  }));
  const site = (id: string, state: IAutoMovieModelReader.IState = {}) => {
    const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
    const found = pose.affordances.find((candidate) => candidate.id === id);
    assert.ok(found, id);
    return found.frame.translation;
  };
  return { model, reader, site };
}

function near(actual: number, expected: number, what: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${what}: ${actual} instead of ${expected}`);
}

describe("AutoMovieArchetypeResistanceBand", (): void => {
  test("lays a loop of its own length, width and weight on the floor", (): void => {
    for (const params of [loop, mini]) {
      const { model, reader, site } = prepare(AutoMovieArchetypeResistanceBand.create({ ...params }));
      const bends = ["bend-near", "bend-far"];
      near(archetypeExtent(reader, "x", bends).size, params.width, "width");
      near(archetypeExtent(reader, "y", bends).low, 0, "on the floor");
      near(archetypeExtent(reader, "y", bends).size, params.opening + 2 * params.thickness, "two layers and the opening");
      near(site("far").z - site("near").z, params.length, "length");
      near(model.properties!.mass, params.mass, "mass");
      const rooms = model.affordances.filter(({ id }) => id.endsWith("Loop"));
      assert.equal(rooms.length, params.opening === 0 ? 0 : 2);
      for (const room of rooms) near(room.radius!, params.opening / 2, room.id);
    }
  });

  test("draws the far end of a loop out and leaves the near end and the band's width", (): void => {
    const { model, reader, site } = prepare(AutoMovieArchetypeResistanceBand.create({ ...loop }));
    const rest = [site("near"), site("far")] as const;
    assert.equal(model.affordances.find(({ id }) => id === "stretch")!.travel, loop.stretch);
    for (const drawn of [0.3, loop.stretch]) {
      const state = { stretch: [drawn] };
      assert.deepEqual(site("near", state), rest[0]);
      near(site("far", state).z, rest[1].z + drawn, `${drawn}`);
      near(archetypeExtent(reader, "x", ["bend-far"], state).size, loop.width, `${drawn} width`);
    }
  });

  test("draws either run of a loop as one flat band between its bends", (): void => {
    for (const params of [loop, mini]) {
      const { reader } = prepare(AutoMovieArchetypeResistanceBand.create({ ...params }));
      const drawn: IAutoMovieModelReader.IState[] = [
        {}, { stretch: [0.3] }, { swing: [30], aim: [60], twist: [20], stretch: [0.1] },
      ];
      for (const state of drawn) {
        const { parts } = requireArchetypeFixture(reader.read({ type: "pose", state }));
        const runs = parts.filter(({ id }) => id.startsWith("run-"));
        assert.deepEqual(runs.map(({ id }) => id).sort(), ["run-lower", "run-upper"]);
        for (const { id, geometry } of runs) {
          assert.ok(geometry.type === "primitive" && geometry.shape.type === "box", id);
          near(geometry.shape.width, params.width, `${id} width`);
          near(geometry.shape.depth, params.thickness, `${id} thickness`);
          near(geometry.shape.height, params.length + (state.stretch?.[0] ?? 0), `${id} length`);
        }
      }
    }
  });

  test("turns a drawn loop about its near end in any direction", (): void => {
    const { site } = prepare(AutoMovieArchetypeResistanceBand.create({ ...loop }));
    const centre = site("near");
    for (const [swing, aim, twist] of [[0, 90, 0], [45, 0, 0], [30, 60, 20]] as const) {
      const state = { swing: [swing], aim: [aim], twist: [twist], stretch: [0.4] };
      const far = site("far", state);
      const near0 = site("near", state);
      near(near0.y, centre.y, "near end stays");
      near(Math.hypot(far.x - near0.x, far.y - near0.y, far.z - near0.z), loop.length + 0.4, `${swing} ${aim} ${twist}`);
    }
    // Lifted a quarter turn, the far end stands over the near one.
    const up = site("far", { aim: [90] });
    near(up.y, centre.y + loop.length, "upright");
  });

  test("draws each half of a tube on its own and keeps both handles clear of it", (): void => {
    const { model, site } = prepare(AutoMovieArchetypeResistanceBand.create({ ...tube }));
    const reach = tube.length / 2 + tube.strap;
    near(site("leftGrip").x, reach, "left at rest");
    near(site("rightGrip").x, -reach, "right at rest");
    const state = { leftStretch: [0.5] };
    near(site("leftGrip", state).x, reach + 0.5, "left drawn");
    near(site("rightGrip", state).x, -reach, "right stays");
    for (const [grip, aim] of [["leftGrip", "leftAim"], ["rightGrip", "rightAim"]] as const)
      near(site(grip, { [aim]: [90] }).y - site(grip).y, reach, `${grip} lifted`);
    near(model.properties!.mass, tube.mass, "mass");
    for (const id of ["leftGrip", "rightGrip"]) {
      const grip = model.affordances.find((candidate) => candidate.id === id)!;
      near(grip.aperture!, tube.handleDiameter, `${id} aperture`);
      near(grip.length!, tube.handleLength, `${id} length`);
    }
  });

  test("reports the measured pull and leaves it out of a band that has no measurement", (): void => {
    const { pull, ...unmeasured } = loop;
    const model = (params: AutoMovieArchetypeResistanceBand.IParams) => requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeResistanceBand.create(params)),
    ).model;
    assert.equal(model({ ...loop }).dimensions.pull, pull);
    assert.equal(model({ ...unmeasured }).dimensions.pull, undefined);
  });

  test("makes a band that is thicker than it is wide", (): void => {
    const { dimensions } = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeResistanceBand.create({ ...loop, width: 0.004 })),
    ).model;
    assert.ok(dimensions.thickness! > dimensions.width!);
  });

  test("takes a stated strapDiameter on a tube and defaults to half the handle diameter", (): void => {
    const compileTube = (strapDiameter?: number) =>
      requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeResistanceBand.create({ ...tube, strapDiameter }),
        ),
      ).model;
    near(compileTube().dimensions.strapDiameter!, tube.handleDiameter / 2, "default strapDiameter");
    near(compileTube(0.012).dimensions.strapDiameter!, 0.012, "stated strapDiameter");
  });
});
