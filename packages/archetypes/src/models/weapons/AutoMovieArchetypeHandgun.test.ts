import { HANDGUN_MODELS } from "../../internal/firearm-geometry/HANDGUN_MODELS";
import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";

import { FIREARM_SIEGE_INPUTS } from "../../executable/cases/internal/FIREARM_SIEGE_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHandgun } from "./AutoMovieArchetypeHandgun";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());
test("weighs a full G17 its magazine's 237 g more than an empty one", (): void => {
  const empty = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeHandgun.create({
        ...FIREARM_SIEGE_INPUTS.handgun.fullSize,
        sights: "polymer",
      }),
    ),
  );
  const loaded = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeHandgun.create({
        ...FIREARM_SIEGE_INPUTS.handgun.fullSize,
        sights: "polymer",
        loaded: true,
      }),
    ),
  );
  assert.ok(nclose(empty.model.properties!.mass, HANDGUN_MODELS.fullSize.g17.mass, 1e-9));
  assert.ok(nclose(loaded.model.properties!.mass, 0.945, 1e-9));
});

test("draws a pistol's slide and sights back and leaves its muzzle", (): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeHandgun.create(
        { ...FIREARM_SIEGE_INPUTS.handgun.compact },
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
    posed("mouth").frame.translation,
    rest("mouth").frame.translation,
  );
});

test("brings the next chamber to the place of the last as the hammer reaches full cock", (): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeHandgun.create(
        { ...FIREARM_SIEGE_INPUTS.handgun.revolver },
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

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("handgun-part", root)));
  const make = (params?: AutoMovieArchetypeHandgun.IPartParams): IAutoMoviePartUse =>
    A.use(AutoMovieArchetypeHandgun.part(params));
  try {
    requireArchetypeFixture(session.add(A.model("handgun-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ frame: "compact", loaded: true }),
      () => make({ frame: "revolver" }),
      () => make({ frame: "flintlock" }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});
