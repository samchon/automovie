import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { findStatement } from "../../../internal/test/staging/findStatement";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { keyboardCases } from "./keyboardCases";
import { requireFixture } from "./places/requireFixture";

const { compiler } = useStageCompiler();

for (const pedalled of [false, true]) {
  const name = pedalled ? "handling-play-piano-pedal" : "handling-play-piano";
  test(name + " keeps each staged contact on its own key through release", () => {
    const stage = keyboardCases().find((one) => one.name === name)!.stage("f-average");
    const piano = stage.declarations?.find(({ id }) => id === "piano");
    assert.ok(piano?.type === "part-model");
    const session = compiler();
    const sites = requireFixture(session.model.product(piano, { type: "affordances" }));
    const drives = (id: string, site: string, finger: string, control: string, travel: number) => {
      const act = stage.statements.find((one) => one.id === id);
      assert.ok(act?.type === "group");
      const hold = findStatement(act, "way/holds", "relation");
      assert.deepEqual(hold.a, { type: "body", body: "piano", frame: site });
      assert.ok(hold.b.type === "offset");
      assert.deepEqual(hold.b.from, { type: "body", body: "a", frame: finger });
      assert.deepEqual(hold.b.by.rotation, { x: 0, y: 0, z: 1, w: 0 });
      const drive = findStatement(act, "way/drives", "keys");
      assert.equal(drive.body, "piano");
      assert.deepEqual(drive.keys.map(({ values }) => values), [travel, travel, 0].map((value) => [{ of: control, value }]));
      const contact = sites.find((one) => one.id === site);
      assert.ok(contact, site);
      if (site.startsWith("key")) {
        const patch = contact.surface;
        const edges = patch?.type === "patch"
          ? patch.outline.map(({ z }) => z)
          : [-(contact.depth! / 2), contact.depth! / 2];
        const centre = contact.frame.translation.z;
        assert.ok(nclose(centre + Math.min(...edges), 0.556, 1e-9), site + " behind the cut");
        assert.ok(nclose(centre + Math.max(...edges), 0.609, 1e-9), site + " at the front");
      }
      return contact.frame.translation;
    };
    for (const [index, key, finger, steps] of [
      [0, "key40", "rightIndexPad", -2.5], [1, "key42", "rightMiddlePad", -1.5], [2, "key44", "rightRingPad", -0.5],
    ] as const) {
      const point = drives("note" + index, key, finger, key, 0.01);
      assert.ok(nclose(point.x, steps * 0.165 / 7, 1e-9), key);
      assert.ok(nclose(point.y, 0.711, 1e-9) && nclose(point.z, 0.5825, 1e-9), key);
    }
    if (pedalled)
      assert.ok(nclose(drives("pedals", "damperPedal", "rightToePads", "damperPedalHinge", 7.25).y, 0.067, 1e-9));
    else assert.ok(!stage.statements.some(({ id }) => id === "pedals"));

    const { parts } = session;
    requireFixture(parts.replace([piano]));
    const reader = requireFixture(parts.prepare("piano", {
      ports: [], controls: ["key40", "key41", "key42", "key43", "key44", "damperPedalHinge"],
    }));
    try {
      for (const dip of [0, 0.005, 0.01, 0]) {
        const pedal = pedalled && dip > 0 ? 7.25 : 0;
        const pose = requireFixture(reader.pose({ key42: dip, damperPedalHinge: pedal }));
        assert.deepEqual({ ...pose.values }, {
          key40: 0, key41: 0, key42: dip, key43: 0, key44: 0, damperPedalHinge: pedal,
        });
      }
      const refused = reader.pose({ key42: 0.011 });
      assert.ok(!refused.success);
      assert.match(JSON.stringify(refused.errors), /key42/);
      assert.equal(requireFixture(reader.pose({ key40: 0.01 })).values.key40, 0.01);
    } finally {
      reader.close();
    }
  });
}
