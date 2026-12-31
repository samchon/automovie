import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { EQUID_INPUTS } from "../../executable/cases/internal/EQUID_INPUTS";
import { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { measureArchetypeJoin } from "../test/archetypes/measureArchetypeJoin";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

const { horse, equipment: { saddle } } = EQUID_INPUTS;

// How a line lies on a round guide, hangs onto it and reports a guide it cannot clear is geometry's.
for (const detail of ["low", "high"] as const)
  test.each([undefined, 1.2])(`the ${detail} reins of length %s run from the grip to the bit outside the neck`, (length) => {
    const body = { ...horse.body, neck: { ...horse.body.neck, radius: 0.08 } };
    const tack = { ...saddle, reins: { ...saddle.reins, length } };
    const { publication, reader } = prepareArchetype(AutoMovieArchetypeEquid.equid("equid", { ...horse, body, tack, detail }, 17), {
      tables: ["pose", "span"],
    });
    const measure = measureArchetypeJoin(publication);
    for (const angle of [0, -30]) {
      const state = { head: [angle, 0, 0] };
      const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
      const site = (name: string) => pose.affordances.find(({ id }) => id === name)!.frame.translation;
      for (const side of ["left", "right"] as const) {
        const line = `rein-${side}`;
        const { span } = requireArchetypeFixture(reader.read({ type: "span", line, state }));
        assert.ok(AutoMovieGeometryVector3.distance(span.to, site(`${side}Bit`)) < 1e-10, `${line} at ${angle}: bit`);
        // The held run reaches half a grip past the hand's middle.
        const held = AutoMovieGeometryVector3.distance(span.from, site(`${side}Rein`));
        assert.ok(Math.abs(held - saddle.reins.grip / 2) < 1e-10, `${line} at ${angle}: grip`);
        assert.equal(span.slack, length !== undefined, `${line} at ${angle}: slack`);
        assert.equal(measure(pose, "neck", line).relation, "apart", `${line} at ${angle}: neck`);
      }
    }
  });
