import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeDinghy as Dinghy } from "./AutoMovieArchetypeDinghy";

const SITES: readonly string[] = [
  "clew",
  "crewTop",
  "helmTop",
  "mainSheet",
  "sheetBlock",
  "tiller",
  "tillerEnd",
];

/** The height of the mainsail, whose area is 5.5 square metres over a boom of 0.64 of the length. */
const LUFF: number = 11 / (0.64 * 3.64);

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

test("floats a dinghy at its published size under a sail of its published area", (): void =>
  readPart(Dinghy.part(), (dinghy) => {
    assert.deepEqual(dinghy.sites(), SITES);
    // Down to the foot of the daggerboard, up to the mast's head and aft to the rudder.
    dinghy.spans([-0.71, -0.65, -2.14], [0.71, 1.18 + LUFF + 0.08, 1.82]);
    dinghy.stands("helmTop", [0, 0.02, -0.3], [0, 1, 0]);
    dinghy.stands("crewTop", [0, 0.02, 0.34], [0, 1, 0]);
    dinghy.stands("sheetBlock", [0, 0.13, -0.05], [0, 1, 0]);
    dinghy.stands("clew", [0, 1.18, 0.91 - 0.64 * 3.64], [0, 1, 0]);
    assert.ok(Math.abs(dinghy.weigh().mass - 82) <= 1e-6);
  }));

test("swings a dinghy's boom and the jib before it apart from each other", (): void =>
  readPart(Dinghy.part(), (dinghy) => {
    const boom: number = 0.64 * 3.64;
    for (const swing of [-65, 65])
      dinghy.shifts("clew", { boom: swing }, [
        -boom * Math.sin(radians(swing)),
        0,
        boom * (1 - Math.cos(radians(swing))),
      ]);
    // The free corner of the jib turns about the forestay, from which it hangs aft.
    const stay = [1.18 + 0.6 * LUFF - 0.31, 0.91 - 1.8115] as const;
    const off = [0.75 - 0.31, 1.03 - 1.8115] as const;
    const reach: number = (stay[0] * off[1] - stay[1] * off[0]) / Math.hypot(...stay);
    const [rest, turned] = [dinghy.port("jibClew"), dinghy.port("jibClew", { jib: 20 })];
    assert.ok(Math.abs(turned.at[0] - reach * Math.sin(radians(20))) <= 1e-9);
    assert.ok(Math.abs(rest.at[1] - 0.75) <= 1e-9);
    dinghy.shifts("clew", { jib: 20 }, [0, 0, 0]);
    dinghy.refuses({ boom: 66 }, { boom: -66 }, { jib: 21 }, { jib: -21 });
  }));

test("steers a dinghy by its tiller and the extension on that", (): void =>
  readPart(Dinghy.part(), (dinghy) => {
    dinghy.stands("tillerEnd", [0, 0.42, -0.95], [0, 1, 0]);
    dinghy.stands("tiller", [0, 0.42, -0.5], [0, 1, 0]);
    for (const turn of [-40, 40]) {
      const sine: number = Math.sin(radians(turn));
      const back: number = Math.cos(radians(turn)) - 1;
      dinghy.shifts("tillerEnd", { rudder: turn }, [0.87 * sine, 0, 0.87 * back]);
      // The extension of 0.45 m to the hand rides the tiller.
      dinghy.shifts("tiller", { rudder: turn }, [1.32 * sine, 0, 1.32 * back]);
    }
    dinghy.shifts("tiller", { extensionLift: 90 }, [0, 0.45, -0.45]);
    dinghy.shifts("tiller", { extensionLift: -20 }, [
      0,
      -0.45 * Math.sin(radians(20)),
      0.45 * (Math.cos(radians(20)) - 1),
    ]);
    dinghy.shifts("tiller", { extensionSwing: 90 }, [0.45, 0, -0.45]);
    dinghy.shifts("tillerEnd", { extensionSwing: 90, extensionLift: 90 }, [0, 0, 0]);
    dinghy.refuses(
      { rudder: 41 },
      { rudder: -41 },
      { extensionLift: 91 },
      { extensionLift: -21 },
      { extensionSwing: 121 },
    );
  }));

test("leads the tail of a dinghy's sheet from its block to the hand", (): void =>
  readPart(Dinghy.part(), (dinghy) => {
    const [rise, run] = [0.57, 0.5];
    const free: number = Math.hypot(rise, run);
    dinghy.stands("mainSheet", [0, 0.7, 0.45], [0, run / free, -rise / free]);
    for (const lift of [-60, 40]) {
      const slope: number = Math.atan2(rise, run) + radians(lift);
      dinghy.shifts("mainSheet", { sheetLift: lift }, [
        0,
        free * Math.sin(slope) - rise,
        free * Math.cos(slope) - run,
      ]);
    }
    for (const swing of [-180, 180])
      dinghy.shifts("mainSheet", { sheetSwing: swing }, [0, 0, -2 * run]);
    dinghy.shifts("mainSheet", { sheetSwing: 90 }, [run, 0, -run]);
    dinghy.refuses({ sheetLift: 41 }, { sheetLift: -61 }, { sheetSwing: 181 });
  }));

test("lifts a dinghy's daggerboard until its foot is level with the bottom", (): void =>
  readPart(Dinghy.part(), (dinghy) => {
    // It stands 50 mm over its case when it is down.
    dinghy.stands("boardHead", [0, 0.3, 0.44], [0, 1, 0]);
    dinghy.shifts("boardHead", { daggerboard: 0.45 }, [0, 0.45, 0]);
    dinghy.refuses({ daggerboard: 0.46 }, { daggerboard: -0.01 });
  }));

test("leaves out a dinghy's jib with its control", (): void =>
  readPart(Dinghy.part({ jib: "none" }), (dinghy) => {
    assert.deepEqual(dinghy.sites(), SITES);
    dinghy.refuses({ jib: 0 });
    assert.ok(Math.abs(dinghy.weigh().mass - 82) <= 1e-6);
  }));

test("lays a dinghy's rig out by its length and by the area of its sail", (): void => {
  readPart(Dinghy.part({ length: 4 }), (dinghy) =>
    dinghy.stands("clew", [0, 1.18, 1 - 2.56]),
  );
  // Both measures are drawn, so that an area over a length gives the height.
  readPart(
    A.use(Dinghy.part({ mainArea: { dimension: "area" }, boom: { dimension: "spar" } }), {
      draw: { family: "dinghy", units: { area: "m2", spar: "m" }, fixed: { area: 5, spar: 2.5 } },
    }),
    (dinghy) => dinghy.spans([-0.71, -0.65, -2.14], [0.71, 1.18 + 4 + 0.08, 1.82]),
  );
});

test("refuses a dinghy whose daggerboard has no thickness", (): void =>
  refusePart(Dinghy.part({ boardThickness: 0 }), /positive/));

test("routes a live mainsheet return line between the swinging boom and sheet block", (): void => {
  const fixture: IPartFixture = openPartFixture({ dinghy: Dinghy.part() });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "dinghy" },
        { type: "scene" },
      ),
    );
    assert.ok(scene.parts.some((p) => p.id === "mainSheetReturn"));
  } finally {
    fixture.close();
  }
});
