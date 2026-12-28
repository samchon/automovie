import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHairCare as HairCare } from "./AutoMovieArchetypeHairCare";

test("lays a paddle brush on its back with its bristles up", () => {
  assertObjectPart(HairCare.part(), {
    kg: 0.12,
    // Head, half of it as the cushion's rise, and the bristles with their round ends.
    size: [0.0762, 0.018 + 0.009 + 0.014 + 0.001, 0.0986 + 0.13],
    tolerance: 1e-4,
  });
  readObjects({ brush: HairCare.part() }, ({ site }) =>
    assertTriple(site("brush", "bristleFace").at, [0, 0.042, 0.0986 + 0.065], "tips"),
  );
});

test("lays a round brush on its butt and its first ring", () => {
  const brush = HairCare.part({ head: "round" });
  assertObjectPart(brush, { kg: 0.09, tolerance: 1e-4 });
  readObjects({ brush }, ({ site, extent }) => {
    const { at, out } = site("brush", "bristleFace");
    // The face lies on the bristles over the middle of the barrel, square to the brush.
    const [reach, along]: readonly [number, number] = [0.0215 + 0.012, 0.18 - 0.011];
    const [sine, cosine]: readonly [number, number] = [-out[2], out[1]];
    assertTriple(
      at,
      [0, 0.011 + along * sine + reach * cosine, 0.011 + along * cosine - reach * sine],
      "face",
    );
    // The first ring, 12 mm along the barrel, touches the ground with its near edge.
    const ring: number = 0.12 + 0.012 - 0.001 - 0.011;
    assert.ok(Math.abs(0.011 + ring * sine - reach * cosine) < 1e-9);
    assert.ok(Math.abs(extent("brush").min.y) < 1e-4);
  });
});

test("stands a hairdryer on its handle and slides its switch up", () => {
  const dryer = HairCare.part({ kind: "hairdryer" });
  assertObjectPart(dryer, {
    kg: 0.55,
    size: [0.09, 0.13 + 0.09, 0.19 + 0.05],
    tolerance: 1e-4,
  });
  readObjects({ dryer }, ({ site }) => {
    assertTriple(site("dryer", "nozzle").at, [0, 0.175, 0.24], "outlet");
    assertTriple(site("dryer", "nozzle").out, [0, 0, 1], "way of the air");
    const front: number = 0.057 + 0.019 + 0.12 * 0.038;
    assertTriple(site("dryer", "powerSwitchPush").at, [0, 0.0975, front], "switch off");
    assertTriple(
      site("dryer", "powerSwitchPush", { powerSwitch: 0.008 }).at,
      [0, 0.1055, front],
      "switch on",
    );
  });
});

test("gives a hairdryer the motor that its author weighed", () =>
  readObjects(
    {
      light: HairCare.part({ kind: "hairdryer", motorMass: 0.1 }),
      heavy: HairCare.part({ kind: "hairdryer", motorMass: 0.3 }),
    },
    ({ weigh }) => {
      const more: number = weigh("heavy").mass - weigh("light").mass;
      assert.ok(Math.abs(more - 0.2) < 1e-9, `${more} kg more`);
    },
  ));
