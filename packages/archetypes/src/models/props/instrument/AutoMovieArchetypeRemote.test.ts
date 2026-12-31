import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeRemote } from "./AutoMovieArchetypeRemote";

const near = (actual: number, expected: number, label: string): void =>
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual} is not ${expected}`);

const THICKNESS = 0.00925;
const STROKE = AutoMovieArchetypeRemote.BUILD.travel * THICKNESS;

describe("AutoMovieArchetypeRemote", (): void => {
  test("has the Siri Remote's sizes and is pressed on its front, held by its back and pinched across", (): void => {
    readObjects({ remote: AutoMovieArchetypeRemote.part({ model: "siri" }) }, ({ compiler, extent, site, weigh }) => {
      const bounds = extent("remote");
      // Apple's Apple TV 4K specifications, metres and kilograms.
      near(bounds.max.x - bounds.min.x, 0.035, "width");
      near(bounds.max.y - bounds.min.y, 0.136, "height");
      near(bounds.max.z - bounds.min.z, THICKNESS + STROKE, "thickness with proud keys");
      near(weigh("remote").mass, 0.0696, "mass");

      const affordances = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "remote" },
          { type: "affordances" },
        ),
      );
      const button = site("remote", "buttonPush");
      near(button.at[2], THICKNESS / 2 + STROKE, "button proud on the front");
      near(button.out[2], 1, "button pressed into the front");
      near(site("remote", "buttonPush", { button: STROKE }).at[2], THICKNESS / 2, "button flush pressed");

      const grip = affordances.find((entry) => entry.id === "grip")!;
      assert.ok(grip.surface?.type === "line", "grip line");
      near(2 * (grip.surface.radius ?? 0), THICKNESS, "grip across the thickness");
      near(site("remote", "grip").out[2], -1, "grip on the back");
      assert.ok(grip.frame.translation.y < button.at[1], "the grip is below the button");

      const pinch = affordances.find((entry) => entry.id === "pinch")!;
      assert.ok(pinch.surface?.type === "line", "pinch line");
      near(pinch.surface.points[1]!.x - pinch.surface.points[0]!.x, 0.035, "pinch across the width");
      near(2 * (pinch.surface.radius ?? 0), THICKNESS, "pinch over the thickness");
    });
    assertPartDualDetail({ siri: AutoMovieArchetypeRemote.part({ model: "siri" }) });
  });
});

test("a custom keypad numbers each row across the face and presses only its selected cap", () => {
  const build = { keys: { columns: 3, rows: 2, y: 0.55, across: 0.25, down: 0.35, diameter: 0.2 } };
  const { create, part } = AutoMovieArchetypeRemote;
  const remote = prepareArchetype(create({ model: "siri", build }));
  const keys = ["key0", "key1", "key2", "key3", "key4", "key5"] as const;
  const pushKeys = ["keyPush0", "keyPush1", "keyPush2", "keyPush3", "keyPush4", "keyPush5"] as const;
  assert.deepEqual(remote.model.affordances.map(({ id }) => id).filter((id) => /^key\d+$/.test(id)).sort(), keys);
  readObjects({ handset: part({ model: "siri", build }) }, ({ site, sites }) => {
    assert.deepEqual(sites("handset").filter((id) => /^keyPush\d+$/.test(id)).sort(), pushKeys);
    for (const [id, x, y] of [
      ["keyPush0", -0.00875, 0.0748], ["keyPush1", 0, 0.0748], ["keyPush2", 0.00875, 0.0748],
      ["keyPush3", -0.00875, 0.06255], ["keyPush4", 0, 0.06255], ["keyPush5", 0.00875, 0.06255],
    ] as const) {
      const key = id.replace("keyPush", "key") as typeof keys[number];
      for (const press of [0, STROKE, 0]) {
        const model = remote.site(key, { key4: [press] });
        const [across, rise, front] = site("handset", id, { key4: press }).at;
        const z = THICKNESS / 2 - (key === "key4" ? press : 0);
        near(model.x, x, id);
        near(model.y, y, id);
        near(model.z, z, id);
        near(across, x, id);
        near(rise, y, id);
        near(front, z + STROKE, id);
      }
    }
  });
});
