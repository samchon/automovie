import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieModelPart,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeChopsticks } from "./AutoMovieArchetypeChopsticks";

/** Each stick's 0.24 m length and 6 mm diameter, and the 12 degree travel. */
const LENGTH: number = 0.24;
const DIAMETER: number = 0.006;
const SPREAD: number = 12;
const GRIP_LENGTH: number = 0.06;
const INDEX_LEVER: number = GRIP_LENGTH / 2;

describe("AutoMovieArchetypeChopsticks", (): void => {
  let publication: IAutoMovieModelPublication;
  let reader: IAutoMovieModelReader;
  beforeAll(() => {
    publication = requireArchetypeFixture(
      archetypeFamilyCompiler.model.compile(AutoMovieArchetypeChopsticks.create({})),
    );
    reader = requireArchetypeFixture(
      archetypeFamilyCompiler.model.prepare(publication, {
        tables: ["extent", "pose"],
        sites: [],
      }),
    );
  });

  test("lays the lower stick along +Z and holds it a third along its length", (): void => {
    assert.ok(
      Math.abs(archetypeExtent(reader, "z", ["lower"]).size - LENGTH) <= 1e-12,
    );
    assert.ok(
      Math.abs(archetypeExtent(reader, "y", ["lower"]).size - DIAMETER) <= 1e-12,
    );
    const grip = publication.model.affordances.find(({ id }) => id === "grip");
    assert.ok(grip !== undefined);
    assert.ok(Math.abs(grip.frame.translation.z - LENGTH / 3) <= 1e-12);
  });

  test("closes the upper stick's tip onto the lower's beside it at the tips socket after the whole travel", (): void => {
    const tipsAffordance = publication.model.affordances.find(
      ({ id }) => id === "tips",
    );
    assert.ok(tipsAffordance !== undefined);
    const tips: IAutoMovieVector3 = tipsAffordance.frame.translation;
    const open: IAutoMovieVector3 = axisAt(publication.model.parts, tips.z);
    assert.ok(open.y > DIAMETER, "rests open over the tips");
    const posed = requireArchetypeFixture(
      reader.read({ type: "pose", state: { pinch: [SPREAD] } }),
    );
    const closed: IAutoMovieVector3 = axisAt(posed.parts, tips.z);
    assert.ok(
      Math.abs(closed.y - tips.y) <= 1e-9,
      "level with the lower stick's axis",
    );
    assert.ok(
      Math.abs(closed.x - DIAMETER) <= 1e-9,
      "one diameter across, touching it",
    );
  });

  test("gives the index pad a contact on the upper stick's surface ahead of the fulcrum, moving on the pinch hinge", (): void => {
    const index = publication.model.affordances.find(({ id }) => id === "index");
    assert.ok(index !== undefined);
    assert.equal(index.rides, "pinch");
    const hinge = publication.model.affordances.find(({ id }) => id === "pinch");
    assert.ok(
      hinge !== undefined && hinge.kind === "hinge" && hinge.travel !== undefined,
      "the ridden hinge declares its travel",
    );
    const at: IAutoMovieVector3 = index.frame.translation;
    const upper = publication.model.parts.find(
      (part): boolean => part.id === "upper",
    );
    assert.ok(upper !== undefined && upper.transform !== null);
    const along: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      upper.transform.rotation,
      { x: 0, y: 1, z: 0 },
    );
    // The fulcrum lies a sixth of the stick's length behind its middle; the
    // index pad sits half the grip span ahead of that fulcrum toward the tips.
    const station: number = AutoMovieGeometryVector3.dot(
      AutoMovieGeometryVector3.subtract(at, upper.transform.translation),
      along,
    );
    assert.ok(
      Math.abs(station - (-LENGTH / 6 + INDEX_LEVER)) <= 1e-9,
      `ahead of the fulcrum on the upper stick: ${station}`,
    );
    const axis: IAutoMovieVector3 = axisAt(publication.model.parts, at.z);
    assert.ok(
      Math.abs(AutoMovieGeometryVector3.distance(at, axis) - DIAMETER / 2) <=
        1e-9,
      "on the upper stick's surface",
    );
    assert.ok(at.x > axis.x, "on the side away from the lower stick");
    const posed = requireArchetypeFixture(
      reader.read({ type: "pose", state: { pinch: [SPREAD] } }),
    );
    const closedIndex = posed.affordances.find(({ id }) => id === "index");
    assert.ok(closedIndex !== undefined);
    const travel: number = AutoMovieGeometryVector3.distance(
      at,
      closedIndex.frame.translation,
    );
    const expectedChord: number =
      2 * INDEX_LEVER * Math.sin((SPREAD * Math.PI) / 360);
    assert.ok(
      Math.abs(travel - expectedChord) <= 1e-9,
      `pinch travel ${travel} against chord ${expectedChord}`,
    );
  });
});

/** The upper stick's axis point at a Z, from its posed part. */
function axisAt(
  parts: readonly IAutoMovieModelPart[],
  z: number,
): IAutoMovieVector3 {
  const upper = parts.find((part): boolean => part.id === "upper");
  assert.ok(upper !== undefined && upper.transform !== null);
  const along: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    upper.transform.rotation,
    { x: 0, y: 1, z: 0 },
  );
  return AutoMovieGeometryVector3.addScaled(
    upper.transform.translation,
    along,
    (z - upper.transform.translation.z) / along.z,
  );
}

test.each([
  ["single", undefined, 0.01],
  ["pair", undefined, 0.02],
  ["single", 0.017, 0.017],
  ["pair", 0.029, 0.029],
] as const)("weighs a %s with stated mass %s as a whole", (kind, mass, expected) => {
  const { model, site } = prepareArchetype(AutoMovieArchetypeChopsticks.create({
    kind,
    fixed: { length: 0.3, ...(mass === undefined ? {} : { mass }) },
  }));
  assert.ok(model.properties);
  assertNear(model.properties.mass, expected, "weighed sticks");
  assertNear(site("grip").z, 0.1, "resized hold");
  assert.equal(model.parts.some(({ id }) => id === "upper"), kind === "pair");
  assert.equal(model.affordances.some(({ id }) => id === "index"), kind === "pair");
});
