import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { primitiveForm } from "../model-form/primitiveForm";
import { compose, identity } from "../rigid-transforms/transform";
import { bendPartFree } from "./bendPartFree";

const shape = { type: "box", height: 4.06, width: 0.04, depth: 0.02 } as const;
const at = (y: number) => ({ ...identity(), translation: { x: 0, y, z: 0 } });
const cell = primitiveForm(shape, at(shape.height / 2));
const drawing = { type: "finish", bodies: [{ form: { type: "block", edge: 0.001 } }] } as const;
const mount = at(1);

function lower(spec: Partial<IAutoMoviePartAssembly.IFreeBend.ISpec>) {
  return bendPartFree({
    shape, cells: [cell], drawing, part: "beam", mountLink: "support",
    rootToMount: mount, allocateId: (id) => "local/" + id,
    bend: {
      id: "fold", about: { x: 1, y: 0, z: 0 }, held: "last",
      longest: 0.2, halvings: 5, length: 3.96, turn: 150, turnPerLink: true,
      ...spec,
    },
  });
}

test("one held end leaves one independent control per pin and keeps its extension", () => {
  const { segments, reattach } = lower({ links: 15 });
  assert.equal(segments.length, 15);
  assert.equal(segments.at(-1)!.linkId, "support");
  assert.equal(segments.at(-1)!.hingeRange, undefined);
  assert.deepEqual(segments.flatMap((s) => s.controlName ?? []),
    Array.from({ length: 14 }, (_, i) => "fold" + (i + 1)));
  let volume = 0;
  for (const [i, segment] of segments.entries()) {
    assert.equal(segment.coupling, undefined);
    assert.equal(segment.drawingForm, drawing);
    if (i < 14) {
      assert.deepEqual(segment.hingeRange, [-10, 10]);
      assert.equal(segment.parent, segments[i + 1]!.linkId);
    }
    volume += segment.form.volume;
    const local = at((i + 0.5) * 3.96 / 15);
    const attached = reattach(local);
    assert.equal(attached.link, segment.linkId);
    assert.deepEqual(attached.frame, compose(segment.leafToHinge, local));
  }
  // The same station differences telescope to the full volume.
  assert.ok(Math.abs(volume - cell.volume) <= 32 * Number.EPSILON * cell.volume);
  assert.deepEqual(reattach(at(4.04)), { link: "support", partId: "local/beam#15", frame: at(5.04) });
  assert.equal(reattach(at(-0.1)).link, segments[0]!.linkId);
  assert.equal(lower({}).segments.length, 20);
});

test("a driven bend reverses the hinge signs with the held end and preserves whole travel", () => {
  for (const held of ["first", "last"] as const) {
    const { segments } = lower({
      held, links: 5, turnPerLink: false, turn: 60,
      by: { coordinate: { of: "slide" }, full: 0.25 },
    });
    assert.equal(segments[held === "first" ? 0 : 4]!.linkId, "support");
    let turn = 0;
    for (const segment of segments) {
      assert.equal(segment.controlName, undefined);
      if (!segment.hingeRange) continue;
      const row = segment.coupling;
      assert.ok(row?.type === "table");
      assert.equal(row.leader.of, "slide");
      assert.equal(row.follower.of, segment.linkId);
      assert.deepEqual(row.rows.map((k) => k.leader), [-0.25, 0.25]);
      const full = row.rows[1]!.follower;
      assert.equal(row.rows[0]!.follower, -full);
      assert.deepEqual(segment.hingeRange, [-Math.abs(full), Math.abs(full)]);
      turn += full;
    }
    assert.ok(Math.abs(turn - (held === "first" ? -60 : 60)) <= 16 * Number.EPSILON * 60);
  }
  for (const links of [0, 1, 2.5]) assert.throws(() => lower({ links }), /links/);
  assert.throws(() => lower({ form: [{ at: 0, bend: 1 }] }), /even bend/);
});
