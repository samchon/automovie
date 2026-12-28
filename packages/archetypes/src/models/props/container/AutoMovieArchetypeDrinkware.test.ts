import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { MUG_INPUTS } from "../../../executable/cases/internal/MUG_INPUTS";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeDrinkware } from "./AutoMovieArchetypeDrinkware";

function close(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)),
    `${label}: ${actual} vs ${expected}`,
  );
}

describe("AutoMovieArchetypeDrinkware", (): void => {
test("declares stemmed wine glasses, stock and specimen beer bottles, and mug handles", (): void => {
  const wineRef = AutoMovieArchetypeDrinkware.REFERENCE.wineGlass;
  readObjects(
    {
      wine: AutoMovieArchetypeDrinkware.part({ kind: "wineGlass", wall: 0.002, kg: 0.19 }),
      stock: AutoMovieArchetypeDrinkware.part({ kind: "beerBottle", model: "oi30416" }),
      specimen: AutoMovieArchetypeDrinkware.part({
        kind: "beerBottle",
        height: 0.246,
        diameter: 0.06,
        wall: 0.0025,
        neckHeight: 0.06,
        kg: 0.285,
      }),
      mug: AutoMovieArchetypeDrinkware.part({
        kind: "mug",
        wall: MUG_INPUTS.wall,
        handleDiameter: MUG_INPUTS.handleDiameter,
        handleOpening: MUG_INPUTS.handleOpening,
        handleLoop: MUG_INPUTS.handleLoop,
        kg: MUG_INPUTS.mass,
      }),
    },
    ({ compiler, extent, site, weigh }) => {
      const affordances = (id: string) =>
        requireArchetypeFixture(
          compiler.model.product(
            { type: "reference", target: "part-model", id },
            { type: "affordances" },
          ),
        );

      const wineBounds = extent("wine");
      close(wineBounds.min.y, 0, "wineGlass resting");
      close(wineBounds.max.y - wineBounds.min.y, wineRef.height!, "wineGlass height");
      const stem = affordances("wine").find((entry) => entry.id === "stem")!;
      assert.ok(stem.surface?.type === "line", "wineGlass stem line");
      close(
        stem.surface.points[1]!.x - stem.surface.points[0]!.x,
        wineRef.stemLength! - 0.002,
        "wineGlass stem clear of authored foot thickness",
      );
      close(site("wine", "lip").at[1], wineRef.height!, "wineGlass lip height");

      // O-I's 2017 bottle selection, page 5: 222.9 mm and 205 g.
      const stockBounds = extent("stock");
      close(stockBounds.max.y - stockBounds.min.y, 0.2229, "oi30416 height");
      close(weigh("stock").mass, 0.205, "oi30416 mass");
      close(site("stock", "mouth").at[1], 0.2229, "oi30416 mouth height");

      const specimenBounds = extent("specimen");
      close(specimenBounds.max.y - specimenBounds.min.y, 0.246, "specimen height");
      close(weigh("specimen").mass, 0.285, "specimen mass without its beer");

      const handle = affordances("mug").find((entry) => entry.id === "grip")!;
      assert.ok(handle.surface?.type === "line", "mug handle line");
      close(
        handle.surface.points[1]!.x - handle.surface.points[0]!.x,
        MUG_INPUTS.handleLoop,
        "mug handle loop",
      );
      close(2 * (handle.surface.radius ?? 0), MUG_INPUTS.handleDiameter, "mug handle aperture");
    },
  );
});

test("reports geometrically impossible drinkware inputs", (): void => {
  assert.throws(() =>
    readObjects(
      { bad: AutoMovieArchetypeDrinkware.part({ kind: "wineGlass", wall: 0.06, kg: 0.19 }) },
      ({ weigh }) => weigh("bad"),
    ),
  );
  assert.throws(() =>
    readObjects(
      {
        bad: AutoMovieArchetypeDrinkware.part({
          kind: "beerBottle",
          model: "oi30416",
          wall: 0.005,
          neckHeight: 0.25,
        }),
      },
      ({ weigh }) => weigh("bad"),
    ),
  );
  assert.throws(() =>
    readObjects(
      { bad: AutoMovieArchetypeDrinkware.part({ kind: "glass", wall: 0.08, diameter: 0.075 }) },
      ({ weigh }) => weigh("bad"),
    ),
  );
});

for (const params of [
  { kind: "mug", kg: 0.31, diameter: 0.09 },
  { kind: "wineGlass", kg: 0.19, baseDiameter: 0.07 },
] as const)
  test(`high detail keeps the ${params.kind} upright on its shaped foot`, () => {
    const vessel = AutoMovieArchetypeDrinkware.part(params);
    assertPartDualDetail({ vessel });
    const ref = AutoMovieArchetypeDrinkware.REFERENCE[params.kind];
    const height = ref.height!;
    const wall = ref.wall!;
    const rimDiameter =
      params.kind === "wineGlass" ? ref.rimDiameter! : params.diameter;

    const fixture = openPartFixture({ high: A.use(vessel, { detail: "high" }) });
    try {
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "high" },
          { type: "scene" },
        ),
      );
      const body = scene.parts.find((part) => part.id.includes("body"))!;
      assert.equal(body.geometry.type, "mesh");
      if (body.geometry.type === "mesh") {
        const p = body.geometry.mesh.positions;
        const offsetY = body.transform?.translation.y ?? 0;
        let topCount = 0;
        for (let i = 0; i < p.length; i += 3) {
          const y = p[i + 1]! + offsetY;
          if (Math.abs(y - height) < 1e-10) {
            topCount += 1;
            close(2 * Math.hypot(p[i]!, p[i + 2]!), rimDiameter - wall, "lip centre");
          }
        }
        assert.ok(topCount >= 3, "lip ring at full height");
      }
      if (params.kind === "wineGlass") {
        assert.ok(scene.parts.some((part) => part.id.includes("stem")));
        assert.ok(scene.parts.some((part) => part.id.includes("foot")));
      } else {
        assert.ok(scene.parts.some((part) => part.id.includes("handleBar")));
        assert.ok(scene.parts.some((part) => part.id.includes("handlePostA")));
        assert.ok(scene.parts.some((part) => part.id.includes("handlePostB")));
      }
      close(fixture.extent("high").min.y, 0, "upright base");
      close(fixture.extent("high").max.y, height, "rim height");
    } finally {
      fixture.close();
    }
  });

test("a bottle keeps its measured opening under the rolled mouth", () => {
  const bottle = AutoMovieArchetypeDrinkware.part({
    kind: "beerBottle",
    model: "oi30416",
    wall: 0.0025,
    neckHeight: 0.06,
  });
  assertPartDualDetail({ bottle });
  const ref = AutoMovieArchetypeDrinkware.REFERENCE.beerBottle;
  const height = AutoMovieArchetypeDrinkware.MODELS.beerBottle!.oi30416.height!;
  const radius = ref.neckDiameter! / 2;
  const fixture = openPartFixture({ high: A.use(bottle, { detail: "high" }) });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "high" },
        { type: "scene" },
      ),
    );
    const body = scene.parts.find((part) => part.id.includes("body"))!;
    assert.equal(body.geometry.type, "mesh");
    if (body.geometry.type === "mesh") {
      const p = body.geometry.mesh.positions;
      const offsetY = body.transform?.translation.y ?? 0;
      const neckRadii: number[] = [];
      let peakFound = false;
      for (let i = 0; i < p.length; i += 3) {
        const y = p[i + 1]! + offsetY;
        const r = Math.hypot(p[i]!, p[i + 2]!);
        if (y >= height - 0.06 - 1e-9) {
          neckRadii.push(r);
        }
        if (Math.abs(y - height) < 1e-10 && Math.abs(r - (radius - 0.00125)) < 1e-10) {
          peakFound = true;
        }
      }
      close(Math.min(...neckRadii), radius - 0.0025, "open bore");
      assert.ok(peakFound, "rolled mouth peak");
    }
  } finally {
    fixture.close();
  }
});

test("wine glass keeps its bowl hollow and stations across low and high detail", () => {
  const sizes = AutoMovieArchetypeDrinkware.REFERENCE.wineGlass;
  const wine = AutoMovieArchetypeDrinkware.part({ kind: "wineGlass", kg: 0.19 });
  assertPartDualDetail({ wine });
  readObjects({ wine }, ({ site }) => {
    close(site("wine", "inside").at[1], sizes.stemLength! + sizes.wall!, "bowl floor");
    close(site("wine", "lip").at[1], sizes.height!, "bowl rim");
    close(site("wine", "mouth").at[1], sizes.height!, "bowl mouth");
  });
});
});
