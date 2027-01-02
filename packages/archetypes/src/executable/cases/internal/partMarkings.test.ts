import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { portSites } from "../../../internal/test/parts/portSites";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFloorHazardPatch } from "../../../templates/architecture/AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTarget } from "../../../templates/sport/field/AutoMovieArchetypeTarget";
import { AutoMovieArchetypeCar } from "../../../templates/vehicles/AutoMovieArchetypeCar";

const INK = "#13579b";

/** The visible regions painted with the author's color. */
function painted(fixture: IPartFixture, id: string) {
  const scene = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
  const ids = new Set(scene.materials.filter((m) =>
    m.opacity !== 0 && m.baseColor.hex?.toLowerCase() === INK,
  ).map((m) => m.id));
  return scene.parts.filter((p) => p.material !== null && ids.has(p.material));
}

function both(part: IAutoMoviePartAssembly) {
  return { low: AutoMovieArchetypePart.use(part, { detail: "low" }), high: AutoMovieArchetypePart.use(part, { detail: "high" }) };
}

test("prints the stated warning across both outside faces of a folding sign", () => {
  const warning = AutoMovieArchetypeFloorHazardPatch.SIGN_BUILD.warning;
  const narrow = (points: typeof warning.outline) => points.map(({ x, y }) => ({ x: x / 2, y }));
  const params = { kind: "wetFloorSign", width: 0.3, colors: { warning: INK } } as const;
  const fixture = openPartFixture({
    ...both(AutoMovieArchetypeFloorHazardPatch.part(params)),
    narrow: AutoMovieArchetypeFloorHazardPatch.part({
      ...params,
      build: { warning: { outline: narrow(warning.outline), hole: narrow(warning.hole) } },
    }),
  });
  try {
    for (const id of ["low", "high", "narrow"]) {
      const marks = painted(fixture, id);
      for (const side of [-1, 1]) {
        const panel = marks.filter((part) => {
          const { min, max } = AutoMovieGeometryModel.restExtent([part]);
          return side > 0 ? min.z > 0 : max.z < 0;
        });
        assert.ok(panel.length > 0, `${id} warning on side ${side}`);
        const { min, max } = AutoMovieGeometryModel.restExtent(panel);
        assert.ok(Math.abs(max.x - min.x - (id === "narrow" ? 0.105 : 0.21)) < 1e-7);
      }
    }
  } finally {
    fixture.close();
  }
});

test("recolours both sign faces without assembling the panels or rebuilding solids", () => {
  const work: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" && (name === "partModel.compile" ||
        name === "partModel.assembleUseStructure" || name === "partModel.forms"))
        work.push(name);
    },
  });
  const ref = { target: "part-model", id: "sign" } as const;
  const read = (session: AutoMovieCompiler, warning: string, width: number) => {
    const part = AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign", width, colors: { warning } });
    requireArchetypeFixture(session.parts.replace([AutoMovieArchetypePart.model(ref.id, AutoMovieArchetypePart.use(part))]));
    return {
      picture: session.parts.appearance(ref.id),
      scene: session.model.product(ref, { type: "scene" }),
      mass: session.model.product(ref, { type: "properties" }),
    };
  };
  const original = read(compiler, INK, 0.3);
  assert.ok(original.picture.success && original.scene.success && original.mass.success);
  assert.ok(work.includes("partModel.compile"));
  assert.ok(work.includes("partModel.forms"));
  for (const warning of ["#c44332", INK]) {
    work.length = 0;
    const edited = read(compiler, warning, 0.3);
    assert.deepEqual(work, []);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(edited, read(fresh, warning, 0.3));
    assert.ok(edited.scene.success && edited.mass.success);
    assert.deepEqual(edited.mass, original.mass);
    assert.deepEqual(edited.scene.value, edited.picture.value);
    const picture = requireArchetypeFixture(edited.picture);
    const ids = new Set(picture.materials.filter((m) => m.baseColor.hex === warning).map((m) => m.id));
    const marks = picture.parts.filter((p) => p.material !== null && ids.has(p.material));
    for (const side of [-1, 1])
      assert.ok(marks.some((mark) => {
        const { min, max } = AutoMovieGeometryModel.restExtent([mark]);
        return side > 0 ? min.z > 0 : max.z < 0;
      }), warning + " on side " + side);
    if (warning === INK) assert.deepEqual(edited, original);
  }
  work.length = 0;
  const wider = read(compiler, INK, 0.4);
  assert.ok(wider.picture.success && wider.scene.success && wider.mass.success);
  assert.ok(work.includes("partModel.compile"));
  assert.notDeepEqual(wider.picture.value, original.picture.value);
});

test("places the authored wire numbers clockwise on the dartboard surround", () => {
  const numbers = AutoMovieArchetypeTarget.FORMS.dartboard.numbers!;
  const board = (order: readonly number[] | null) => AutoMovieArchetypeTarget.part({
    kind: "dartboard",
    colors: { numbers: INK },
    form: { numbers: order === null ? null : { ...numbers, order } },
  });
  const fixture = openPartFixture({ ...both(board([1, 2, 3, 4])), blank: board(null) });
  try {
    assert.equal(painted(fixture, "blank").length, 0);
    for (const id of ["low", "high"]) {
      const [, middle, surface] = fixture.port(id, "face").at;
      const digits = painted(fixture, id);
      assert.ok(digits.length > 0, id);
      for (const [index, [x, y]] of ([[0, 1], [1, 0], [0, -1], [-1, 0]] as const).entries()) {
        const cells = digits.filter((p) => p.id.includes(`digit${index + 1}`));
        assert.ok(cells.length > 0, `${id} digit ${index + 1}`);
        const { min, max } = AutoMovieGeometryModel.restExtent(cells);
        assert.ok(x * (max.x + min.x) / 2 + y * ((max.y + min.y) / 2 - middle) > 0.17);
        assert.ok(min.z >= surface - 1e-7 && max.z > surface);
      }
    }
  } finally {
    fixture.close();
  }
});

test("keeps the cockpit belt anchors fixed and presses only the selected release", () => {
  const cockpit = { transmission: "manual", start: "button", parkingBrake: "lever" } as const;
  const fixture = openPartFixture(both(portSites(AutoMovieArchetypeCar.part({ kind: "sedan", cockpit, colors: { buckleButtons: INK } }))));
  try {
    for (const id of ["low", "high"]) {
      assert.equal(painted(fixture, id).length, 4, id);
      const pressed = { driverSeatbeltRelease: 0.002, driverSeatBack: 10 };
      for (const seat of ["driver", "passenger", "rearLeft", "rearRight"]) {
        const belt = `site:${seat}Seatbelt`;
        for (const point of ["LowerAnchor", "Anchor", "Tongue", "Buckle"])
          assert.deepEqual(fixture.port(id, belt + point, pressed), fixture.port(id, belt + point));
        const release = belt + "Release";
        const drop = fixture.port(id, release).at[1] - fixture.port(id, release, pressed).at[1];
        assert.ok(Math.abs(drop - (seat === "driver" ? 0.002 : 0)) < 1e-10, release);
      }
    }
  } finally {
    fixture.close();
  }
});

test("swings both van doors away from the load floor", () => {
  readObjects({ van: AutoMovieArchetypeCar.part({ kind: "van" }) }, ({ site }) => {
    for (const side of ["Left", "Right"]) {
      const door = `cargo${side}Door`;
      const grip = door + "Grip";
      const open = site("van", grip, { [door + "Release"]: 1, [door]: 45 });
      assert.ok(open.at[2] < site("van", grip).at[2], side);
    }
  });
});
