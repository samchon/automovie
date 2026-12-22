import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { FIREARM_SIEGE_INPUTS } from "../../executable/cases/internal/FIREARM_SIEGE_INPUTS";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeHandgun } from "./AutoMovieArchetypeHandgun";

const compiler = new AutoMovieCompiler();
const LOCATION: IAutoMovieCompilerLocation = {
  file: "src/models/weapons/AutoMovieArchetypeHandgun.test.ts",
  line: 1,
  column: 1,
};

test("weighs a full G17 its magazine's 237 g more than an empty one", (): void => {
  const empty = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeHandgun.create({
        location: LOCATION,
        ...FIREARM_SIEGE_INPUTS.handgun.fullSize,
        sights: "polymer",
      }),
    ),
  );
  const loaded = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeHandgun.create({
        location: LOCATION,
        ...FIREARM_SIEGE_INPUTS.handgun.fullSize,
        sights: "polymer",
        loaded: true,
      }),
    ),
  );
  assert.ok(nclose(empty.model.properties!.mass, 0.708, 1e-9));
  assert.ok(nclose(loaded.model.properties!.mass, 0.945, 1e-9));
});

test("draws a pistol's slide and sights back and leaves its muzzle", (): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeHandgun.create(
        { location: LOCATION, ...FIREARM_SIEGE_INPUTS.handgun.compact },
        4,
      ),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
  );
  const rest = (id: AutoMovieArchetypeHandgun.Affordance) =>
    publication.model.affordances.find((site) => site.id === id)!;
  const travel: number = rest("slide").travel!;
  const racked = requireArchetypeFixture(
    reader.read({ type: "pose", state: { slide: [travel] } }),
  );
  const posed = (id: AutoMovieArchetypeHandgun.Affordance) =>
    racked.affordances.find((site) => site.id === id)!;
  for (const id of ["sight", "frontSight"] as const)
    assert.ok(
      nclose(
        posed(id).frame.translation.z,
        rest(id).frame.translation.z - travel,
        1e-9,
      ),
      id,
    );
  assert.deepEqual(
    posed("muzzle").frame.translation,
    rest("muzzle").frame.translation,
  );
});

test("brings the next chamber to the place of the last as the hammer reaches full cock", (): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeHandgun.create(
        { location: LOCATION, ...FIREARM_SIEGE_INPUTS.handgun.revolver },
        2,
      ),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
  );
  const hammerTravel: number = publication.model.affordances.find(
    (site) => site.id === "hammer",
  )!.travel!;
  const cocked = requireArchetypeFixture(
    reader.read({ type: "pose", state: { hammer: [hammerTravel] } }),
  );
  const rest = Array.from(
    { length: 6 },
    (_, k) =>
      publication.model.affordances.find(
        (site) => site.id === `chamber${k + 1}`,
      )!.frame.translation,
  );
  const turned = cocked.affordances.find((site) => site.id === "chamber1")!
    .frame.translation;
  const taken = rest.findIndex(
    (place) =>
      nclose(place.x, turned.x, 1e-9) &&
      nclose(place.y, turned.y, 1e-9) &&
      nclose(place.z, turned.z, 1e-9),
  );
  assert.ok(taken === 1 || taken === 5, `chamber ${taken + 1}`);
});
