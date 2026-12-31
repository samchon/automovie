import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../internal/test/archetypes/IPartFixture";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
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
    // 3 cm in from the end and 10 cm behind a leg that stands 5 cm in, half way up a 4 cm top.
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
      // The middle of 19 to 31 in, and 33 lb.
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
      () => readPart(AutoMovieArchetypeTable.part({ kind, size }), (table) => void table.weigh()),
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
      // The depth stays that of the altar.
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
      bands: { span: AutoMovieArchetypeBand.value("m", 1.6, source) },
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
      bands: { span: AutoMovieArchetypeBand.value("degrees", 1.6, source) },
    },
  });
  refusePart(wrong, /unit m, received degrees/);
});

test("refuses a pedestal narrower than its two boards", (): void =>
  refusePart(AutoMovieArchetypeTable.part({ kind: "altar", pedestalWidth: 0.04 }), /positive/));
