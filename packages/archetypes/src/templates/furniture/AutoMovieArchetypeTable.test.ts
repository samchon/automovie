import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieCompilerFinding, IAutoMovieError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../internal/test/archetypes/IPartFixture";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFinish } from "../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeTable } from "./AutoMovieArchetypeTable";

const INCH = 0.0254;
const EDGES = ["back", "face", "left", "perchEdge", "right", "stack", "top"];
const GRIPS = ["frontLeftGrip", "frontRightGrip", "rearLeftGrip", "rearRightGrip"];

test("stands a dining table on its legs with every edge and grip", (): void =>
  readPart(AutoMovieArchetypeTable.part(), (table) => {
    const height = 29 * INCH;
    table.spans([-0.6, 0, -0.4], [0.6, height, 0.4]);
    assert.ok(Math.abs(table.weigh().mass - 34) <= 1e-9);
    assert.deepEqual(table.sites(), [...EDGES, ...GRIPS].sort());
    for (const face of ["top", "stack"]) table.stands(face, [0, height, 0], [0, 1, 0]);
    table.stands("face", [0, height, 0.4]);
    table.stands("back", [0, height, -0.4]);
    table.stands("left", [0.6, height, 0]);
    table.stands("right", [-0.6, height, 0]);
    table.stands("perchEdge", [0, height, 0.4], [0, 1, 0]);
    for (const [grip, x, z] of [
      ["frontLeftGrip", 1, 1],
      ["frontRightGrip", -1, 1],
      ["rearLeftGrip", 1, -1],
      ["rearRightGrip", -1, -1],
    ] as const)
      table.stands(grip, [0.57 * x, height - 0.02, 0.25 * z], [0, -1, 0]);
  }));

test("stands every named table on the floor at its height and mass", (): void => {
  const fixture: IPartFixture = openPartFixture(
    Object.fromEntries(AutoMovieArchetypeTable.KINDS.map((kind) => [kind, AutoMovieArchetypeTable.part({ kind })])),
  );
  try {
    for (const [kind, height, mass] of [
      ["dining", 29 * INCH, 34],
      ["desk", 0.74, 30],
      ["counter", 0.914, 65],
      ["coffee", 0.45, 18],
      ["bar", 1.067, 79],
      ["serviceCounter", 36 * INCH, 90],
      ["workbench", 0.92, 50],
      ["pupilDesk", 25 * INCH, 33 * 0.45359237],
      ["altar", 40 * INCH, 145],
    ] as const) {
      const { min, max } = fixture.extent(kind);
      assert.ok(Math.abs(min.y) <= 1e-9, `${kind} stands at ${min.y}`);
      assert.ok(Math.abs(max.y - height) <= 1e-9, `${kind} tops at ${max.y}`);
      assert.ok(Math.abs(fixture.weigh(kind).mass - mass) <= 1e-6, kind);
      const fitted: boolean = ["counter", "bar", "serviceCounter"].includes(kind);
      assert.deepEqual([...fixture.sites(kind)].sort(), [...EDGES, ...(fitted ? [] : GRIPS)].sort());
    }
  } finally {
    fixture.close();
  }
});

test("rejects a size from another table catalogue", () => {
  for (const [kind, size] of [["dining", "length30"], ["serviceCounter", "height19"]] as const) {
    assert.throws(
      () => readPart(AutoMovieArchetypeTable.part({ kind, size: size as never }), (table) => void table.weigh()),
      (error: unknown) => error instanceof Error && Array.isArray(error.cause) &&
        error.cause.some((finding) =>
          finding.reason === "Unknown option on size" && finding.value === size),
    );
  }
});

test("takes the listed length of a counter and the listed height of a pupil desk", (): void => {
  readPart(AutoMovieArchetypeTable.part({ kind: "serviceCounter", size: "length50" }), (counter) =>
    counter.spans([-25 * INCH, 0, -15 * INCH], [25 * INCH, 36 * INCH, 15 * INCH]),
  );
  readPart(AutoMovieArchetypeTable.part({ kind: "pupilDesk", size: "height19" }), (desk) =>
    desk.spans([-12 * INCH, 0, -9 * INCH], [12 * INCH, 19 * INCH, 9 * INCH]),
  );
});

test("lifts an altar by the ledges past its pedestals", (): void =>
  readPart(AutoMovieArchetypeTable.part({ kind: "altar" }), (altar) => {
    altar.stands(
      "frontLeftGrip",
      [36 * INCH - 0.1, 40 * INCH - 0.02, 15 * INCH - 0.03],
      [0, -1, 0],
    );
    altar.stands("rearRightGrip", [0.1 - 36 * INCH, 40 * INCH - 0.02, 0.03 - 15 * INCH]);
  }));

test("builds a table without a name from its parts", (): void =>
  readPart(
    AutoMovieArchetypeTable.part({
      form: { name: "refectory table", support: "pedestals" },
      height: 0.75,
      length: 2.4,
      mass: 80,
    }),
    (table) => {
      table.spans([-1.2, 0, -15 * INCH], [1.2, 0.75, 15 * INCH]);
      assert.ok(Math.abs(table.weigh().mass - 80) <= 1e-9);
      table.stands("frontLeftGrip", [1.1, 0.73, 15 * INCH - 0.03]);
    },
  ));

test("binds the length of a table to a size of its use", (): void => {
  const source = { type: "estimate", reason: "a hall of the test" } as const;
  const long = AutoMovieArchetypePart.use(AutoMovieArchetypeTable.part({ length: { dimension: "span" } }), {
    draw: {
      family: "hall",
      units: { span: "m" },
      bands: { span: AutoMovieArchetypeDraw.value("m", 1.6, source) },
    },
  });
  readPart(long, (table) => {
    table.stands("left", [0.8, 29 * INCH, 0]);
    table.stands("frontLeftGrip", [0.77, 29 * INCH - 0.02, 0.25]);
  });
});

test("refuses a table whose length is bound to an angle", () => {
  const source = { type: "estimate", reason: "angle of a folding panel" } as const;
  const wrong = AutoMovieArchetypePart.use(AutoMovieArchetypeTable.part({ length: { dimension: "span" } }), {
    draw: {
      family: "hall",
      units: { span: "degrees" },
      bands: { span: AutoMovieArchetypeDraw.value("degrees", 1.6, source) },
    },
  });
  refusePart(wrong, /unit m, received degrees/);
});

test("refuses a pedestal narrower than its two boards", (): void =>
  refusePart(AutoMovieArchetypeTable.part({ kind: "altar", pedestalWidth: 0.04 }), /positive/));

test("exposes table fit constraints and omits the catalogue choice for specimen", (): void => {
  const custom = AutoMovieArchetypeTable.part({ kind: "pupilDesk", size: "specimen", height: 0.6, mass: 11 });
  assert.equal(custom.draw?.constraints?.length, 3);
  assert.equal(custom.uses.body!.draw, undefined);
  refusePart(
    AutoMovieArchetypeTable.part({ kind: "dining", depth: 0.28 }),
    /The front and the rear grips of a side lie between its legs\./,
  );
  refusePart(
    AutoMovieArchetypeTable.part({ kind: "bar", knee: 0.92 }),
    /The base is hollow behind the knee room\./,
  );
  refusePart(
    AutoMovieArchetypeTable.part({ kind: "dining", knee: 0.3 }),
    /Only an option that is not chosen has this measurement\./,
  );
  const mismatchedPupil = AutoMovieArchetypeTable.part({ kind: "pupilDesk", size: "height29", height: 0.6 });
  assert.equal(mismatchedPupil.draw?.choices?.size?.value, "height29");
  assert.equal(mismatchedPupil.draw?.fixed?.height, 0.6);
});

test("reports leg overhang, leg overlap and pedestal collision at the exact pairs", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const inspect = (params: Parameters<typeof AutoMovieArchetypeTable.part>[0]) => {
      requireArchetypeFixture(compiler.parts.replace([
        AutoMovieArchetypePart.model("thing", AutoMovieArchetypePart.use(AutoMovieArchetypeTable.part(params))),
      ]));
      const compiled = compiler.model.compile({ target: "part-model", id: "thing" });
      const compileErrors: readonly IAutoMovieError[] = compiled.success ? [] : compiled.errors;
      const compileWarnings = compiled.warnings ?? [];
      const relations = compiler.model.product(
        { target: "part-model", id: "thing" },
        { type: "relations" },
      );
      const relationErrors: readonly IAutoMovieError[] = relations.success ? [] : relations.errors;
      const relationWarnings = relations.warnings ?? [];
      return { compileErrors, compileWarnings, relationErrors, relationWarnings };
    };
    const shape = (errors: readonly IAutoMovieError[]) => errors.map((error) => {
      assert.equal(error.domain, "compiler", error.domain);
      const compiler = error as IAutoMovieCompilerFinding;
      return { domain: compiler.domain, producer: compiler.producer, kind: compiler.kind, severity: compiler.severity, path: compiler.path };
    });
    const overhang = inspect({ kind: "dining", leg: 0.12, mass: 34 });
    assert.deepEqual(overhang.compileErrors, []);
    assert.deepEqual(overhang.compileWarnings, []);
    assert.deepEqual(overhang.relationWarnings, []);
    assert.equal(overhang.relationErrors.length, 4);
    assert.deepEqual(
      overhang.relationErrors.map(({ reason }) => reason),
      [
        "leg-frontLeft reaches 0.01 m over the edge of a face of top at rest, so 0.01 m is missing.",
        "leg-frontRight reaches 0.01 m over the edge of a face of top at rest, so 0.01 m is missing.",
        "leg-rearLeft reaches 0.01 m over the edge of a face of top at rest, so 0.01 m is missing.",
        "leg-rearRight reaches 0.01 m over the edge of a face of top at rest, so 0.01 m is missing.",
      ],
    );
    assert.deepEqual(shape(overhang.relationErrors), Array.from({ length: 4 }, () => ({
      domain: "compiler", producer: "model.relation", kind: "range", severity: "error", path: "$.root.part.relations[0]",
    })));
    for (const { value } of overhang.relationErrors)
      assert.ok(Math.abs(Number(value) - 0.01) < 1e-12, String(value));
    const overlap = inspect({ kind: "dining", length: 0.12, mass: 34 });
    assert.deepEqual(overlap.compileErrors, []);
    assert.deepEqual(overlap.compileWarnings, []);
    assert.deepEqual(overlap.relationWarnings, []);
    assert.equal(overlap.relationErrors.length, 2);
    assert.deepEqual(
      overlap.relationErrors.map(({ reason }) => reason),
      [
        "leg-frontLeft enters 0.0296307 m into leg-frontRight at rest, so 0.0296307 m is missing.",
        "leg-rearLeft enters 0.0296307 m into leg-rearRight at rest, so 0.0296307 m is missing.",
      ],
    );
    assert.deepEqual(shape(overlap.relationErrors), Array.from({ length: 2 }, () => ({
      domain: "compiler", producer: "model.relation", kind: "range", severity: "error", path: "$.root.part.relations[1]",
    })));
    // Independent overlap: 2*0.025 m radii minus 0.02 m axis spacing is 0.03 m; the
    // solver's inscribed twenty-sided core reduces each radius by cos(pi/20).
    const coreOverlap = 0.03 * AutoMovieGeometryMath.cos(Math.PI / 20);
    for (const { value } of overlap.relationErrors)
      assert.ok(Math.abs(Number(value) - coreOverlap) < 1e-12, String(value));
    const pedestals = inspect({ kind: "altar", pedestalWidth: 1, mass: 145 });
    assert.deepEqual(pedestals.compileErrors, []);
    assert.deepEqual(pedestals.compileWarnings, []);
    assert.deepEqual(pedestals.relationWarnings, []);
    assert.deepEqual(
      pedestals.relationErrors.map(({ reason }) => reason),
      [
        "pedestal-leftRight enters 0.025 m into pedestal-rightBack at rest, so 0.025 m is missing.",
        "pedestal-leftRight enters 0.025 m into pedestal-rightFront at rest, so 0.025 m is missing.",
        "pedestal-leftRight enters 0.025 m into pedestal-rightBottom at rest, so 0.025 m is missing.",
        "pedestal-leftRight enters 0.025 m into pedestal-rightRoof at rest, so 0.025 m is missing.",
        "pedestal-leftBack enters 0.025 m into pedestal-rightLeft at rest, so 0.025 m is missing.",
        "pedestal-leftBack enters 0.025 m into pedestal-rightBack at rest, so 0.025 m is missing.",
        "pedestal-leftFront enters 0.025 m into pedestal-rightLeft at rest, so 0.025 m is missing.",
        "pedestal-leftFront enters 0.025 m into pedestal-rightFront at rest, so 0.025 m is missing.",
        "pedestal-leftBottom enters 0.025 m into pedestal-rightLeft at rest, so 0.025 m is missing.",
        "pedestal-leftBottom enters 0.025 m into pedestal-rightBottom at rest, so 0.025 m is missing.",
        "pedestal-leftRoof enters 0.025 m into pedestal-rightLeft at rest, so 0.025 m is missing.",
        "pedestal-leftRoof enters 0.025 m into pedestal-rightRoof at rest, so 0.025 m is missing.",
      ],
    );
    assert.deepEqual(shape(pedestals.relationErrors), Array.from({ length: 12 }, () => ({
      domain: "compiler", producer: "model.relation", kind: "range", severity: "error", path: "$.root.part.relations[0]",
    })));
    for (const { value } of pedestals.relationErrors)
      assert.ok(Math.abs(Number(value) - 0.025) < 1e-12, String(value));
    const validDining = inspect({ kind: "dining", mass: 34 });
    assert.deepEqual(validDining, { compileErrors: [], compileWarnings: [], relationErrors: [], relationWarnings: [] });
    const validAltar = inspect({ kind: "altar", mass: 145 });
    assert.deepEqual(validAltar, { compileErrors: [], compileWarnings: [], relationErrors: [], relationWarnings: [] });
  } finally {
    compiler.close();
  }
});

test("replaces leg drawings by canonical key and per-leg key", () => {
  const shared = AutoMovieArchetypeFinish.eased({ edge: 0.002 });
  const own = AutoMovieArchetypeFinish.eased({ edge: 0.003 });
  const part = AutoMovieArchetypeTable.part({ kind: "dining", mass: 34, drawings: { leg: shared, "leg-frontLeft": own } });
  const drawingOf = (id: string) => {
    const leaf = part.uses[id]?.part;
    assert.ok(leaf && "drawing" in leaf);
    return leaf.drawing;
  };
  assert.equal(drawingOf("leg-frontLeft"), own);
  for (const id of ["leg-frontRight", "leg-rearLeft", "leg-rearRight"]) assert.equal(drawingOf(id), shared);
});
