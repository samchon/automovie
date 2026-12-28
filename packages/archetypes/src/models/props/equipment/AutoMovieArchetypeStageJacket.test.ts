import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { JACKET_INPUTS } from "../../../executable/cases/internal/JACKET_INPUTS";
import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStageJacket } from "./AutoMovieArchetypeStageJacket";

const { length, sleeveLength, sleeveWidth, zipTravel, mass: JACKET_MASS, ...JACKET_REST } = JACKET_INPUTS;
/** The track runs on past the pull by this much at each end. */
const ZIP_STOP = 0.015;
const REF = { type: "reference", target: "part-model", id: "jacket" } as const;

describe("AutoMovieArchetypeStageJacket", (): void => {
  let fixture: IPartFixture;
  let scene: IAutoMovieModel;
  beforeAll(() => {
    fixture = openPartFixture({
      jacket: AutoMovieArchetypeStageJacket.part({
        ...JACKET_REST,
        length,
        sleeveLength,
        sleeveWidth,
        zipTravel,
        kg: JACKET_MASS,
        zipStop: ZIP_STOP,
      }),
    });
    scene = requireArchetypeFixture(
      fixture.compiler.model.product(REF, { type: "scene" }),
    );
  });
  afterAll(() => fixture.close());

  const partsOf = (name: string): string[] =>
    scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));

  function box(name: string) {
    const part = scene.parts.find(({ id }) => id === name || id.startsWith(`${name}:`));
    if (
      part?.geometry.type !== "primitive" ||
      part.geometry.shape.type !== "box" ||
      part.transform === null
    )
      assert.fail(name);
    return { size: part.geometry.shape, at: part.transform.translation };
  }

  test("hangs the body panels from the sleeves' depth to the hem", (): void => {
    const reader = requireArchetypeFixture(
      fixture.compiler.model.prepare(REF, { tables: ["extent"], sites: [] }),
    );
    for (const id of [
      "back",
      "left-front",
      "right-front",
      "left-side",
      "right-side",
    ]) {
      const panel = archetypeExtent(reader, "y", partsOf(id));
      assert.ok(Math.abs(panel.low + length) <= 1e-12, id);
      assert.ok(Math.abs(panel.high + sleeveLength) <= 1e-12, id);
    }
  });

  test("leaves each sleeve a clear sleeve width between its walls, ending at its exit", (): void => {
    const affordances = requireArchetypeFixture(
      fixture.compiler.model.product(REF, { type: "affordances" }),
    );
    for (const side of ["left", "right"] as const) {
      const inner = box(`${side}-sleeve-inner`);
      const outer = box(`${side}-sleeve-outer`);
      assert.ok(
        Math.abs(
          Math.abs(outer.at.x - inner.at.x) - inner.size.width - sleeveWidth,
        ) <= 1e-15,
        side,
      );
      const exit = affordances.find(({ id }) => id === `${side}SleeveExit`)!.frame.translation;
      assert.equal(exit.y, -sleeveLength);
      const mouth = affordances.find(({ id }) => id === `${side}SleeveMouth`)!;
      const through = AutoMovieGeometryQuaternion.rotateVector(
        mouth.frame.rotation,
        AutoMovieGeometryVector3.create(0, 0, 1),
      );
      assert.ok(Math.abs(through.y + 1) <= 1e-15);
      const seam = box(`${side}-side`);
      assert.ok(
        Math.abs(exit.x) - sleeveWidth / 2 >=
          Math.abs(seam.at.x) + seam.size.width / 2 - 1e-15,
      );
      assert.ok(
        Math.abs(exit.x - (inner.at.x + outer.at.x) / 2) <= 1e-15,
        side,
      );
    }
  });

  test("runs the zip pull up the closure path from one stop to the other", (): void => {
    const joints = requireArchetypeFixture(
      fixture.compiler.model.product(REF, { type: "joints" }),
    );
    const zip = joints.find(({ id }) => id === "zip")!;
    const path = box("closurePath");
    const reader = requireArchetypeFixture(
      fixture.compiler.model.prepare(REF, { tables: ["pose"], sites: [] }),
    );
    const end = requireArchetypeFixture(
      reader.read({ type: "pose", state: { zip: [zipTravel] } }),
    );
    const pullId: string = partsOf("zipPull")[0]!;
    const pull = end.parts.find(({ id }) => id === pullId)!.transform!;
    const low = path.at.y - path.size.height / 2;
    const high = path.at.y + path.size.height / 2;
    assert.ok(Math.abs(zip.rest.translation.y - low - ZIP_STOP) <= 1e-15);
    assert.ok(Math.abs(high - pull.translation.y - ZIP_STOP) <= 1e-15);
  });

  test("refuses non-positive zipper or jacket sizes", () => {
    refusePart(
      AutoMovieArchetypeStageJacket.part({ ...JACKET_REST, length, sleeveLength, sleeveWidth, zipTravel: -0.1 }),
      /range|order|positive|must/i,
    );
  });
});
