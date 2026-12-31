import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeDinghy } from "./AutoMovieArchetypeDinghy";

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
  readPart(AutoMovieArchetypeDinghy.part(), (dinghy) => {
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
  readPart(AutoMovieArchetypeDinghy.part(), (dinghy) => {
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
  readPart(AutoMovieArchetypeDinghy.part(), (dinghy) => {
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

test("holds a dinghy's sheet above or behind its block", (): void => {
  for (const run of [0, -0.5]) {
    const sheet = { ...AutoMovieArchetypeDinghy.BUILD.sheet, handAhead: AutoMovieArchetypeDinghy.BUILD.sheet.ahead + run };
    const free = Math.hypot(0.57, run);
    readPart(AutoMovieArchetypeDinghy.part({ build: { sheet } }), (dinghy) =>
      dinghy.stands("mainSheet", [0, 0.7, sheet.handAhead], [0, run / free, -0.57 / free]),
    );
  }
});

test("leads the tail of a dinghy's sheet from its block to the hand", (): void =>
  readPart(AutoMovieArchetypeDinghy.part(), (dinghy) => {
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
  readPart(AutoMovieArchetypeDinghy.part(), (dinghy) => {
    // It stands 50 mm over its case when it is down.
    dinghy.stands("boardHead", [0, 0.3, 0.44], [0, 1, 0]);
    dinghy.shifts("boardHead", { daggerboard: 0.45 }, [0, 0.45, 0]);
    dinghy.refuses({ daggerboard: 0.46 }, { daggerboard: -0.01 });
  }));

test("leaves out a dinghy's jib with its control", (): void =>
  readPart(AutoMovieArchetypeDinghy.part({ jib: "none" }), (dinghy) => {
    assert.deepEqual(dinghy.sites(), SITES);
    dinghy.omits("jib");
    assert.ok(Math.abs(dinghy.weigh().mass - 82) <= 1e-6);
  }));

test("lays a dinghy's rig out by its length and by the area of its sail", (): void => {
  readPart(AutoMovieArchetypeDinghy.part({ length: 4 }), (dinghy) =>
    dinghy.stands("clew", [0, 1.18, 1 - 2.56]),
  );
  // Both measures are drawn, so that an area over a length gives the height.
  readPart(
    AutoMovieArchetypePart.use(AutoMovieArchetypeDinghy.part({ mainArea: { dimension: "area" }, boom: { dimension: "spar" } }), {
      draw: { family: "dinghy", units: { area: "m2", spar: "m" }, fixed: { area: 5, spar: 2.5 } },
    }),
    (dinghy) => dinghy.spans([-0.71, -0.65, -2.14], [0.71, 1.18 + 4 + 0.08, 1.82]),
  );
});

test("refuses a dinghy whose daggerboard has no thickness", (): void =>
  refusePart(AutoMovieArchetypeDinghy.part({ boardThickness: 0 }), /positive/));

test("routes a live mainsheet return line between the swinging boom and sheet block", (): void => {
  const fixture: IPartFixture = openPartFixture({ dinghy: AutoMovieArchetypeDinghy.part() });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "dinghy" },
        { type: "scene" },
      ),
    );
    const returns = scene.parts.filter(({ id }) => /^(?:drawn:)*mainSheetReturn$/.test(id));
    assert.equal(returns.length, 1, "one return line across the nested sail draws");
  } finally {
    fixture.close();
  }
});

test("both shrouds stop on the inner hull at the measured chainplate height", () => {
  const spec: AutoMovieArchetypeDinghy.IPartParams = {
    jib: "none", beam: { dimension: "breadth" }, mastAhead: 0.6, gooseneck: 1.1,
    boom: 2.5, mainArea: 5, rim: 0.31, draft: 0.2, bilge: 0.06, plank: 0.017,
    build: { rig: { ...AutoMovieArchetypeDinghy.BUILD.rig, under: 0.2165, abaft: 0.15, stay: 0.008, hounds: 0.6 } },
  };
  const boat = AutoMovieArchetypeDinghy.part(spec);
  const drawn = boat.uses["drawn"]!;
  const hull = drawn.part;
  assert.ok(hull.type === "assembly");
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const shell: IAutoMoviePartUse["part"] = hull.uses[`body-${side}Shell`]!.part;
    assert.ok(shell.type === "leaf");
    assert.deepEqual(shell.ports?.["chainplate"]?.project, { type: "enter", toward: [sign, 0, 0] });
  }
  // Retain the rig, but fit a right shell with a thicker wall and a higher chainplate farther aft.
  const replacement = AutoMovieArchetypeDinghy.part({
    ...spec,
    build: {
      section: { ...AutoMovieArchetypeDinghy.BUILD.section, inner: 0.92 },
      rig: { ...AutoMovieArchetypeDinghy.BUILD.rig, under: 0.10825, abaft: 0.25 },
    },
  }).uses["drawn"]!.part;
  assert.ok(replacement.type === "assembly");
  const right = replacement.uses["body-rightShell"]!;
  const fitted = (shell: IAutoMoviePartUse) => {
    const assembled = AutoMovieArchetypePart.assemble({
      ...hull,
      uses: { ...hull.uses, "body-rightShell": shell },
      ports: {
        ...hull.ports,
        leftPlate: AutoMovieArchetypePart.ref("body-leftShell", "chainplate"),
        rightPlate: AutoMovieArchetypePart.ref("body-rightShell", "chainplate"),
      },
    });
    return AutoMovieArchetypePart.assemble({
      ...boat,
      uses: { ...boat.uses, drawn: AutoMovieArchetypePart.use(assembled, drawn) },
      ports: { ...boat.ports, leftPlate: AutoMovieArchetypePart.ref("drawn", "leftPlate"), rightPlate: AutoMovieArchetypePart.ref("drawn", "rightPlate") },
    });
  };
  const same = fitted(hull.uses["body-rightShell"]!);
  const changed = fitted(right);
  // From the inside chine at -123 mm to the rim at 310 mm, the original plate is halfway
  // up (88% of the inside half-beam), the replacement three quarters up (94%).
  for (const [breadth, reach, inset] of [[1.5, 0.6204, 0.6486], [1.6, 0.66176, 0.69184]] as const) {
    const draw = { family: "hull", units: { breadth: "m" }, fixed: { breadth } } as const;
    const fixture = openPartFixture({ same: AutoMovieArchetypePart.use(same, { draw }), changed: AutoMovieArchetypePart.use(changed, { draw }) });
    try {
      for (const id of ["same", "changed"]) {
        const spans = requireArchetypeFixture(fixture.compiler.model.product(
          { type: "reference", target: "part-model", id }, { type: "lines" },
        ));
        for (const side of ["left", "right"]) {
          const stays = spans.filter((line) => line.id.split(":").at(-1) === `${side}Shroud`);
          assert.equal(stays.length, 1);
          const { from, to, radius } = stays[0]!;
          assert.ok(from.type === "part" && from.part === null);
          assert.ok(to.type === "part" && to.part === null);
          const plate = `${side}Plate`;
          const port = fixture.port(id, plate);
          const expected: IPartFixture.Triple = side === "right" && id === "changed"
            ? [-inset, 0.20175, 0.35]
            : [side === "left" ? reach : -reach, 0.0935, 0.45];
          assertTriple(port.at, expected, plate);
          assert.deepEqual(fixture.port(id, plate, { boom: 30, rudder: -20 }), port);
          assertTriple([from.at.x, from.at.y, from.at.z], expected, side);
          assertTriple([from.at.x, from.at.y, from.at.z], port.at, `${side} shroud foot`, 1e-9);
          assertTriple([to.at.x, to.at.y, to.at.z], [0, 3.5, 0.6], "hounds");
          assert.ok(radius !== null);
          assertNear(radius, 0.004, "shroud radius");
        }
      }
      assert.deepEqual(fixture.port("changed", "leftPlate"), fixture.port("same", "leftPlate"));
      assert.deepEqual(fixture.port("changed", "clew"), fixture.port("same", "clew"));
    } finally {
      fixture.close();
    }
  }

  // The right line cannot take the left port or a guessed point when its own fitting is absent.
  assert.ok(right.part.type === "leaf");
  const bare = AutoMovieArchetypePart.leaf({ ...right.part, ports: { origin: right.part.ports["origin"]! } });
  const broken = AutoMovieArchetypePart.assemble({ ...hull, uses: { ...hull.uses, "body-rightShell": AutoMovieArchetypePart.use(bare) } });
  const missing = AutoMovieArchetypePart.assemble({ ...boat, uses: { drawn: AutoMovieArchetypePart.use(broken, drawn) } });
  refusePart(AutoMovieArchetypePart.use(missing, {
    draw: { family: "hull", units: { breadth: "m" }, fixed: { breadth: 1.5 } },
  }), /rightShroud|chainplate/);
});
