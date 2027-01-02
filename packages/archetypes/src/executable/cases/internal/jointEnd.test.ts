import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { captureArchetypeCase } from "../../internal/capture-subjects/captureArchetypeCase";
import { archetypeFamilyCompiler } from "./archetypeFamilyCompiler";
import { asPartCase } from "./asPartCase";
import { checkArchetypeCase } from "./checkArchetypeCase";
import { jointEnd } from "./jointEnd";
import { travelEndState } from "./travelEndState";
import { travelPromise } from "./travelPromise";

afterAll(() => archetypeFamilyCompiler.close());

const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const port = { frame, accepts: "both" } as const;

/** The fixed mark deliberately shares the moving slide's name. */
function create() {
  return AutoMovieArchetypePart.assemble({
    base: "bed",
    uses: {
      bed: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(
        { rail: port },
        { mark: AutoMovieArchetypeContact.point({ frame }) },
      )),
      runner: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
          material: "steel",
          weight: { type: "measured", kg: 2 },
        },
        ports: { base: port },
        sites: { tip: AutoMovieArchetypeContact.point({ frame: { ...frame, xyz: [0, 0.05, 0] } }) },
      })),
    },
    joins: {
      slide: AutoMovieArchetypePart.slide(
        AutoMovieArchetypePart.ref("bed", "rail"),
        AutoMovieArchetypePart.ref("runner", "base"),
        [-0.25, 0.75], { home: 0.125 },
      ),
    },
    controls: { slide: { joint: "slide" } },
    sites: {
      slide: AutoMovieArchetypePart.ref("bed", "mark"),
      tip: AutoMovieArchetypePart.ref("runner", "tip"),
    },
  });
}

test("absolute stops and scene travel stay distinct when a site shadows a slide", () => {
  const { model } = archetypeFamilyCompiler;
  const rest = captureArchetypeCase("slider", { create })(model).members[0]!;
  const carrier = rest.affordances.find((place) => place.kind === "slider");
  assert.ok(carrier);
  assert.notEqual(carrier.id, "slide");
  assert.equal(carrier.travel, 0.625);
  assert.equal(carrier.reverse, 0.375);
  assert.equal(rest.affordances.find(({ id }) => id === "tip")!.rides, carrier.id);
  for (const [end, limit] of [["travel", 0.75], ["reverse", -0.25]] as const) {
    const state = travelEndState("slide", end);
    const shot = captureArchetypeCase("slider", { create, state })(model);
    assert.deepEqual(shot.faults.filter(({ finding }) => finding.severity === "error"), []);
    const moved = shot.members[0]!;
    assert.deepEqual(moved.pose!.state.slide, [limit]);
    assert.deepEqual(moved.affordances.map(({ frame: _, ...row }) => row),
      rest.affordances.map(({ frame: _, ...row }) => row));
    const y = (places: typeof rest.affordances, name: string) =>
      places.find(({ id }) => id === name)!.frame.translation.y;
    assert.equal(y(moved.affordances, "slide"), y(rest.affordances, "slide"));
    assert.ok(Math.abs(y(moved.affordances, "tip") - y(rest.affordances, "tip") - (limit - 0.125)) < 1e-12);
    assert.deepEqual(checkArchetypeCase({ create, state, promises: [travelPromise("slide", end)] }), []);
  }
});

test("missing, endless and multi-axis joints cannot supply a scalar endpoint", () => {
  const { model } = archetypeFamilyCompiler;
  const built = requireArchetypeFixture(model.compile(asPartCase("slider", create())));
  const reader = requireArchetypeFixture(model.prepare(built, { tables: ["pose"], sites: [] }));
  const joint = reader.joints.find(({ id }) => id === "slide")!;
  const axis = joint.axes[0]!;
  assert.throws(() => jointEnd(reader, "missing", "travel"), /Missing joint/);
  assert.throws(() => jointEnd({ joints: [{ ...joint, axes: [{ ...axis, range: null }] }] }, "slide", "travel"), /Endless/);
  assert.throws(() => jointEnd({ joints: [{ ...joint, axes: [axis, axis] }] }, "slide", "reverse"), /one axis/);
});
