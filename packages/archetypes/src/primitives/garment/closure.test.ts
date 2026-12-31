import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { draftGarmentForTest } from "../../internal/test/archetypes/draftGarmentForTest";
import { AutoMovieArchetypeGarmentClosure } from "./AutoMovieArchetypeGarmentClosure";
import { AutoMovieArchetypeGarmentPiece } from "./AutoMovieArchetypeGarmentPiece";

const pair = (y: number) => ({
  left: { panel: "tab", point: { x: 0, y } },
  right: { panel: "tab", point: { x: 0.1, y } },
});
const at = (from: number) =>
  ({ type: "run", piece: "tab", run: "left", from, to: from + 0.05 }) as const;
const tab = AutoMovieArchetypeGarmentPiece.strip({
  id: "tab",
  length: 0.3,
  width: 0.1,
  allowance: 0,
  free: { top: "rim", bottom: "rim", left: "rim", right: "rim" },
});

it("carries solids and ordered slider stops with scoped fastenings", () => {
  const part = draftGarmentForTest("test", 0.2, [
    tab,
    AutoMovieArchetypeGarmentClosure.button({ id: "snap", ...pair(0.03), at: at(0.875) }),
    AutoMovieArchetypeGarmentClosure.zipper({
      id: "zip",
      at: at(0.8),
      teeth: [
        { ...pair(0.09), at: at(0.675) },
        { ...pair(0.15), at: at(0.475) },
      ],
    }),
    AutoMovieArchetypeGarmentClosure.lacing({ id: "cord", pairs: [pair(0.2), pair(0.24)] }),
    AutoMovieArchetypeGarmentClosure.tie({ id: "knot", ...pair(0.27) }),
    AutoMovieArchetypeGarmentClosure.hardware({
      site: { type: "ledge", id: "stud", at: at(0.2) },
      body: { shape: { type: "sphere", radius: 0.01 }, density: 1000 },
    }),
  ]);
  const cut = cutGarment(
    draftGarmentForTest("tabs", 0.2, [
      AutoMovieArchetypeGarmentPiece.block({ id: "outer", part }),
    ]),
  );
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const { solids, topology } = cut.value;
  assert.ok(topology?.closures);
  assert.deepEqual(
    topology.closures.map(({ id }) => id),
    [
      "outer.snap",
      "outer.zip.0",
      "outer.zip.1",
      "outer.cord.0",
      "outer.cord.1",
      "outer.knot",
    ],
  );
  const levels = [0.03, 0.09, 0.15, 0.2, 0.24, 0.27];
  for (const [i, { left, right }] of topology.closures.entries()) {
    for (const [draw, x] of [[left, 0], [right, 0.1]] as const) {
      assert.equal(topology.panels[draw], "outer.tab");
      assert.ok(nclose(topology.flat[draw]!.x, x, 1e-12));
      assert.ok(nclose(topology.flat[draw]!.y, levels[i]!, 1e-12));
    }
  }
  assert.ok(
    topology!.closures!.every(({ left, right }) =>
      topology!.particles[left] !== topology!.particles[right]
    ),
  );
  assert.deepEqual(
    solids!.map((s) => s.site),
    ["outer.snap", "outer.zip", "outer.stud"],
  );
  assert.ok(nclose(solids![2]!.mass, Math.PI / 750, 1e-10));
  const site = topology!.sites!.find((s) => s.id === "outer.zip");
  assert.ok(site?.type === "face");
  assert.deepEqual(
    site.stops!.map((stop) => stop.closure),
    ["outer.zip.0", "outer.zip.1"],
  );
  assert.notDeepEqual(site.stops![0], site.stops![1]);
});

it("preserves each fastener's own solid when its body is supplied", () => {
  const shape = { type: "sphere", radius: 0.005 } as const;
  const cut = cutGarment(
    draftGarmentForTest("custom", 0.2, [
      tab,
      AutoMovieArchetypeGarmentClosure.button({
        id: "snap",
        ...pair(0.03),
        at: at(0.875),
        body: { shape, density: 1200 },
      }),
      AutoMovieArchetypeGarmentClosure.zipper({
        id: "zip",
        at: at(0.8),
        teeth: [{ ...pair(0.09), at: at(0.675) }],
        body: { shape, density: 7800 },
      }),
    ]),
  );
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(
    cut.value.solids!.map(({ site }) => site),
    ["snap", "zip"],
  );
  for (const [i, density] of [1200, 7800].entries())
    assert.ok(
      nclose(
        cut.value.solids![i]!.mass,
        4 * Math.PI * 0.005 ** 3 * density / 3,
        1e-10,
      ),
    );
});

it("scopes the opening in a metal frame and omits a disabled frame and its site", () => {
  const plate = AutoMovieArchetypeGarmentClosure.hardware({
    site: {
      type: "ledge",
      id: "frame",
      at: at(0.25),
      when: { figure: "present", positive: true },
    },
    body: {
      density: 7000,
      offset: { x: "shift", z: 0.002 },
      shape: {
        type: "extrusion",
        depth: 0.004,
        outer: [
          { x: 0, y: 0 },
          { x: 0.05, y: 0 },
          { x: 0.05, y: 0.034 },
          { x: 0, y: 0.034 },
        ],
        holes: [[
          { x: 0.005, y: 0.005 },
          { x: 0.005, y: "top" },
          { x: "right", y: "top" },
          { x: "right", y: 0.005 },
        ]],
      },
    },
  });
  const part = (id: string, present: number, right: number, shift: number) =>
    AutoMovieArchetypeGarmentPiece.block({
      id,
      part: {
        ...tab,
        ...plate,
        figures: [
          { id: "present", value: present },
          { id: "right", value: right },
          { id: "top", value: 0.029 },
          { id: "shift", value: shift },
        ],
      },
    });
  const result = cutGarment(
    draftGarmentForTest("buckles", 0.2, [
      part("wide", 1, 0.045, 0.01),
      part("absent", 0, 0.04, 0),
      part("narrow", 1, 0.035, -0.01),
    ]),
  );
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const { sites, solids } = result.value;
  assert.deepEqual(sites.map(({ id }) => id), ["wide.frame", "narrow.frame"]);
  assert.deepEqual(
    solids!.map(({ site }) => site),
    ["wide.frame", "narrow.frame"],
  );
  for (
    const [i, [width, centre]] of [[0.04, 0.035], [0.03, 0.015]].entries()
  ) {
    const { mass, line } = solids![i]!;
    assert.ok(nclose(mass, (0.05 * 0.034 - width! * 0.024) * 0.004 * 7000, 1e-10));
    assert.ok(nclose((line[0].x + line[1].x) / 2, centre!, 1e-10));
  }
});

it("places placket sites and a pull with ordered closure stops", () => {
  const cut = cutGarment(
    draftGarmentForTest("fastened", 0.2, [
      tab,
      AutoMovieArchetypeGarmentClosure.placket({
        prefix: "button",
        piece: "tab",
        marks: [
          { point: { x: 0.05, y: 0.08 }, toward: { x: 0, y: 0 } },
          { point: { x: 0.05, y: 0.16 }, toward: { x: 0, y: 0 } },
        ],
        body: AutoMovieArchetypeGarmentClosure.FASTENERS.shirtButton,
      }),
      AutoMovieArchetypeGarmentClosure.zipper({
        id: "zip",
        at: at(0.8),
        teeth: [
          { ...pair(0.09), at: at(0.675) },
          { ...pair(0.15), at: at(0.475) },
        ],
      }),
      AutoMovieArchetypeGarmentClosure.pull({
        id: "zipPull",
        piece: "tab",
        closure: "zip",
        rest: { point: { x: 0.05, y: 0.22 }, toward: { x: 0, y: 0 } },
        marks: [
          { point: { x: 0.05, y: 0.09 }, toward: { x: 0, y: 0 } },
          { point: { x: 0.05, y: 0.15 }, toward: { x: 0, y: 0 } },
        ],
      }),
    ]),
  );
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(
    cut.value.sites.map(({ id }) => id),
    ["button0", "button1", "zip", "zipPull"],
  );
  assert.deepEqual(
    cut.value.solids!.map(({ site }) => site),
    ["button0", "button1", "zip", "zipPull"],
  );
  const pull = cut.value.topology!.sites!.find(({ id }) => id === "zipPull")!;
  assert.ok(pull.type === "face");
  assert.deepEqual(
    pull.stops!.map(({ closure }) => closure),
    ["zip.0", "zip.1"],
  );
  const empty = cutGarment(
    draftGarmentForTest("bare", 0.2, [
      tab,
      AutoMovieArchetypeGarmentClosure.pull({
        id: "zipPull",
        piece: "tab",
        closure: "zip",
        rest: { point: { x: 0.05, y: 0.22 }, toward: { x: 0, y: 0 } },
        marks: [],
      }),
    ]),
  );
  assert.ok(empty.success, empty.success ? "" : JSON.stringify(empty.errors));
  assert.deepEqual(empty.value.sites, []);
  assert.equal(empty.value.solids, undefined);
});

it("refuses lacing without a crossover, a zipper without teeth and a finish with bad plies", () => {
  const lacing = cutGarment(
    draftGarmentForTest("empty", 0.2, [
      tab,
      AutoMovieArchetypeGarmentClosure.lacing({ id: "cord", pairs: [] }),
    ]),
  );
  assert.ok(!lacing.success && lacing.errors.some((error) => error.path.includes("cord.pairs")));
  const zipper = cutGarment(
    draftGarmentForTest("empty", 0.2, [
      tab,
      AutoMovieArchetypeGarmentClosure.zipper({ id: "zip", at: at(0), teeth: [] }),
    ]),
  );
  assert.ok(!zipper.success && zipper.errors.some((error) => error.path.includes("zip.pairs")));
  const finish = cutGarment(
    draftGarmentForTest("empty", 0.2, [
      tab,
      { finishes: [{ opening: "missing", plies: 0 }] },
    ]),
  );
  assert.ok(
    !finish.success &&
      finish.errors.some((error) => error.path.includes("finishes")),
  );
});
