import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { HANDGUN_MODELS } from "../../internal/firearm-geometry/HANDGUN_MODELS";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeHandgun } from "./AutoMovieArchetypeHandgun";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());

test("weighs a full G17 its magazine's 237 g more than an empty one", (): void => {
  const empty = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypePart.model("g17-empty", AutoMovieArchetypePart.use(AutoMovieArchetypeHandgun.part({ frame: "fullSize" }))),
    ),
  );
  const loaded = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypePart.model("g17-loaded", AutoMovieArchetypePart.use(AutoMovieArchetypeHandgun.part({ frame: "fullSize", loaded: true }))),
    ),
  );
  assert.ok(nclose(empty.model.properties!.mass, HANDGUN_MODELS.fullSize.g17.mass, 1e-9));
  assert.ok(nclose(loaded.model.properties!.mass, 0.945, 1e-9));
});

test("draws a pistol's slide and sights back and leaves its muzzle", (): void => {
  const compact = AutoMovieArchetypeHandgun.part({ frame: "compact" });
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model("g19", AutoMovieArchetypePart.use(compact, { seed: 4 }))),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
  );
  const rest = (id: AutoMovieArchetypeHandgun.Affordance) =>
    publication.model.affordances.find((site) => site.id === id)!;
  const slideJoint = reader.joints.find((joint) => joint.id === "slide")!;
  const travel: number = slideJoint.axes[0]!.range![1]!;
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
  assertPartDualDetail({ compact });
  assertPartDetail(compact, { ports: ["base"], state: { slide: travel }, label: "compact" });
});

test("uses the same measured hammer arc for a revolver and its assembled part", (): void => {
  const params = {
    frame: "revolver",
    model: "saa75",
    build: { spur: 0.04, hammerTravel: { half: 0.008, full: 0.02 } },
  } as const;
  const declarations = [
    AutoMovieArchetypeHandgun.create(params, 1),
    AutoMovieArchetypePart.model("measured-revolver", AutoMovieArchetypePart.use(AutoMovieArchetypeHandgun.part(params))),
  ];
  for (const declaration of declarations) {
    const publication = requireArchetypeFixture(compiler.model.compile(declaration));
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
    );
    const hammer = reader.joints.find(({ id }) => id === "hammer")!;
    const full = 90 / Math.PI;
    assert.ok(nclose(hammer.axes[0]!.range![1]!, full, 1e-9));
    const pose = requireArchetypeFixture(
      reader.read({ type: "pose", state: { hammer: [full] } }),
    );
    const before = publication.model.affordances.find(({ id }) => id === "chamber1")!;
    const after = pose.affordances.find(({ id }) => id === "chamber2")!;
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(nclose(after.frame.translation[axis], before.frame.translation[axis], 1e-9), axis);
  }
});

test("brings the next chamber to the place of the last as the hammer reaches full cock", (): void => {
  const revolver = AutoMovieArchetypeHandgun.part({ frame: "revolver" });
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model("revolver", AutoMovieArchetypePart.use(revolver, { seed: 2 }))),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
  );
  const hammerTravel: number = reader.joints.find((joint) => joint.id === "hammer")!.axes[0]!.range![1]!;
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
  assertPartDualDetail({ revolver });
});
