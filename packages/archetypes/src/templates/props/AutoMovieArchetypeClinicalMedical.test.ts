import assert from "node:assert/strict";
import { test } from "vitest";

import { OTHER_KIND_REASON } from "../../executable/cases/internal/OTHER_KIND_REASON";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { partYields } from "../../internal/test/parts/partYields";
import { portSites } from "../../internal/test/parts/portSites";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeClinicalMedical } from "./AutoMovieArchetypeClinicalMedical";

const defaults = {
  stethoscope: { kind: "stethoscope" },
  syringe: { kind: "syringe" },
  needleCap: { kind: "needleCap" },
  medicalThermometer: { kind: "medicalThermometer" },
  bandageRoll: { kind: "bandageRoll" },
  stretcher: { kind: "stretcher" },
} satisfies { [K in AutoMovieArchetypeClinicalMedical.Kind]: { kind: K } };

test.each(AutoMovieArchetypeClinicalMedical.CHOICES.kind)(
  "stands a %s on height zero at its reference mass with working controls",
  (kind) => {
    const part = AutoMovieArchetypeClinicalMedical.part(defaults[kind]);
    assertObjectPart(part, {
      kg: AutoMovieArchetypeClinicalMedical.REFERENCE[kind].mass,
      tolerance: 2e-3,
    });
  },
);

test("lowers a bandage core by the lost radius without an independent settling drive", () => {
  const roll = AutoMovieArchetypeClinicalMedical.part({
    kind: "bandageRoll", diameter: 0.1, coreDiameter: 0.02, tailThickness: 0.002,
  });
  readObjects({ roll }, ({ site }) => {
    const tail = site("roll", "tailEnd").at;
    // Half the original annulus leaves a squared outer radius of 1,300 square millimetres.
    for (const [unwound, radius] of [[0, 0.05], [0.5, Math.sqrt(0.0013)], [1, 0.012]] as const) {
      assertTriple(site("roll", "rollCore", { unwound }).at, [0, 0.002 + radius, 0], "core");
      assertTriple(site("roll", "tailEnd", { unwound }).at, tail, "tail");
    }
  });
  readPart(roll, (reader) => reader.rejectsDrive({ settle: 0.01 }, { thinning: 0.5 }));
});

test("declares the patient contact on the canvas at both ends of its load range", () => {
  const stretcher = AutoMovieArchetypeClinicalMedical.part({ kind: "stretcher", thickness: 0.008, sag: 0.04 });
  const canvas = stretcher.uses.canvas!.part;
  assert.ok(canvas.type === "leaf");
  assert.equal(stretcher.sites?.top?.use, "canvas");
  assert.deepEqual(canvas.sites?.top?.frame.xyz, [0, 0.008, 0]);
  assert.equal(canvas.form?.control, "load");
  assert.deepEqual(canvas.form?.rows[1]?.sites?.top, [0, { operator: "-", left: 0.008, right: 0.04 }, 0]);
  readObjects({ stretcher }, ({ site }) => {
    const slung = site("stretcher", "top", { load: 1 }).at;
    assert.deepEqual(slung, [0, 0.115 - 0.032, 0], "loaded canvas frame");
    for (const load of [0, 0.5, 1, 0]) {
      assertTriple(site("stretcher", "top", { load }).at, [0, 0.123 - load * 0.04, 0], "patient");
      assertTriple(site("stretcher", "leftHeadGrip", { load }).at, [0.275, 0.0975, -1.049], "pole");
    }
  });
});

test("supports limp stethoscope tube, syringe plunger travel, thermometer button, and sagging stretcher", () => {
  const limpSteth = AutoMovieArchetypeClinicalMedical.part({
    kind: "stethoscope",
    tube: { stretch: 1e4, bend: 1e-2, twist: 1e-2, damping: 0.1, source: "rubber tube" },
  });
  assertObjectPart(limpSteth, { kg: AutoMovieArchetypeClinicalMedical.REFERENCE.stethoscope.mass, tolerance: 2e-3 });
  const cords = Object.values(partYields(limpSteth, "stem"));
  assert.equal(cords.length, 1);
  const cord = cords[0]!;
  assert.equal(cord.type, "cord");
  assert.deepEqual(cord.held, ["stem:base"]);
  assert.deepEqual(new Set(cord.carries?.map((id) => id.split(":")[0])),
    new Set(["diaphragm", "chest", "chestStem"]));
  assert.deepEqual(
    Object.keys(limpSteth.sites!).sort(),
    ["chestGrip", "chestpiece", "leftEarpiece", "neckDrape", "rightEarpiece", "tubeRoot"],
  );

  const sagStretcher = AutoMovieArchetypeClinicalMedical.part({ kind: "stretcher", sag: 0.04 });
  assertObjectPart(sagStretcher, { kg: AutoMovieArchetypeClinicalMedical.REFERENCE.stretcher.mass, tolerance: 2e-3 });
  assert.deepEqual(
    Object.keys(sagStretcher.sites!).sort(),
    ["leftFootGrip", "leftHeadGrip", "rightFootGrip", "rightHeadGrip", "top"],
  );

  return readObjects(
    {
      syringe: AutoMovieArchetypeClinicalMedical.part({ kind: "syringe" }),
      thermometer: AutoMovieArchetypeClinicalMedical.part({ kind: "medicalThermometer" }),
    },
    ({ site }) => {
      const restPlunger = site("syringe", "plungerPad").at;
      const drawnPlunger = site("syringe", "plungerPad", {
        plunger: AutoMovieArchetypeClinicalMedical.REFERENCE.syringe.stroke,
      }).at;
      assertTriple(
        drawnPlunger,
        [restPlunger[0] - AutoMovieArchetypeClinicalMedical.REFERENCE.syringe.stroke, restPlunger[1], restPlunger[2]],
        "plunger drawn back along -X",
      );

      const restBtn = site("thermometer", "buttonPad").at;
      const pressedBtn = site("thermometer", "buttonPad", {
        button: AutoMovieArchetypeClinicalMedical.REFERENCE.medicalThermometer.travel,
      }).at;
      assertTriple(
        pressedBtn,
        [restBtn[0], restBtn[1] - AutoMovieArchetypeClinicalMedical.REFERENCE.medicalThermometer.travel, restBtn[2]],
        "thermometer button pressed",
      );
    },
  );
});

test("rejects a loaded stretcher beneath the ground even when its feet are drawn", () => {
  for (const footHeight of [0.08, { operator: "+" as const, left: 0.04, right: 0.04 }])
    refusePart(AutoMovieArchetypeClinicalMedical.part({ kind: "stretcher", footHeight, sag: 0.2 }), /loaded canvas stays off the ground/);
  readPart(AutoMovieArchetypeClinicalMedical.part({ kind: "stretcher", footHeight: 0.18, sag: 0.2 }), (reader) =>
    assert.ok(reader.weigh().mass > 0));
});

test("forwards the bandage area against an independent mounting joint named unwound", () => {
  const roll = AutoMovieArchetypeClinicalMedical.part({
    kind: "bandageRoll", diameter: 0.045, coreDiameter: 0.01, tailThickness: 0.0008,
  });
  const station = AutoMovieArchetypePart.assemble({
    base: "deck",
    uses: {
      deck: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        seat: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "support" },
      })),
      kit: AutoMovieArchetypePart.use(roll),
    },
    joins: { unwound: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("deck", "seat"), AutoMovieArchetypePart.ref("kit", "base"), [0, 0.2]) },
    controls: { lift: { joint: "unwound" }, paidOut: AutoMovieArchetypePart.ref("kit", "unwound") },
    sites: { centre: AutoMovieArchetypePart.ref("kit", "rollCore"), end: AutoMovieArchetypePart.ref("kit", "tailEnd") },
  });
  readObjects({ station }, ({ site }) => {
    for (const lift of [0, 0.1])
      for (const [paidOut, radius] of [
        [0, 0.0225], [0.5, Math.sqrt(0.000265625)], [1, 0.005875], [0, 0.0225],
      ] as const) {
        const values = { lift, paidOut };
        assertNear(site("station", "centre", values).at[1], lift + 0.0008 + radius, "wound area");
        assertNear(site("station", "end", values).at[1], lift + 0.0004, "tail");
      }
  });
});

test("binds measured cloth to the bandage edge and both stretcher poles", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "cloth test" };
  for (const [params, member, pins] of [
    [defaults.bandageRoll, "tail", 2],
    [defaults.stretcher, "canvas", 4],
  ] satisfies [AutoMovieArchetypeClinicalMedical.IPartParams, string, number][]) {
    const part = AutoMovieArchetypeClinicalMedical.part({ ...params, sheet });
    const cloth = Object.values(partYields(part, member));
    assert.ok(cloth.length > 0);
    for (const value of cloth) {
      assert.equal(value.type, "sheet");
      assert.equal(value.along, "z");
      assert.deepEqual(value.fabric, sheet.fabric);
      assert.equal(value.source, sheet.source);
      assert.equal(new Set(value.held).size, pins);
      assert.deepEqual(value.held.slice().sort(), member === "tail"
        ? ["tail:base", "tail:left"]
        : ["canvas:base", "canvas:left", "canvas:opposite", "canvas:right"]);
    }
    assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeClinicalMedical.part(params))), []);
  }
});

test("rejects prescribed sag on a canvas already governed by measured cloth", () => {
  const input = { kind: "stretcher", sheet: { fabric: { bending: 0.00003, shear: 36 }, source: "cloth" } } satisfies AutoMovieArchetypeClinicalMedical.IPartParams;
  Object.assign(input, { sag: 0.04 });
  refusePart(AutoMovieArchetypeClinicalMedical.part(input), new RegExp(OTHER_KIND_REASON));
});

test("checks mounted instrument fits even with dimensions bound by the parent", () => {
  refusePart(AutoMovieArchetypeClinicalMedical.part({ kind: "stethoscope", earSpread: 0.01 }), /ear tips stand apart/);
  refusePart(AutoMovieArchetypeClinicalMedical.part({ kind: "syringe", needleDiameter: 0.006 }), /needle is thinner/);
  refusePart(AutoMovieArchetypeClinicalMedical.part({ kind: "syringe", stroke: 0.069 }), /seal stays inside/);
  refusePart(AutoMovieArchetypeClinicalMedical.part({
    kind: "needleCap", needleLength: { operator: "+", left: 0.02, right: 0.02 }, capLength: 0.02,
  }), /cap covers the needle/);
  refusePart(AutoMovieArchetypeClinicalMedical.part({ kind: "medicalThermometer", buttonSize: 0.014 }), /key fits the case/);
  refusePart(AutoMovieArchetypeClinicalMedical.part({ kind: "bandageRoll", tailLength: 0.03 }), /tail reaches out/);
  refusePart(AutoMovieArchetypeClinicalMedical.part({ kind: "stretcher", stroke: 0.05 }), new RegExp(OTHER_KIND_REASON));
});

test("places both ear tips, the tube and the chestpiece from measured lengths and diameters", () => {
  const scope = AutoMovieArchetypeClinicalMedical.part({
    kind: "stethoscope", chestDiameter: 0.035, chestThickness: 0.022, tubeDiameter: 0.009,
    stemLength: 0.6, armLength: 0.22, earSpread: 0.12, earDiameter: 0.012, kg: 0.18,
  });
  readObjects({ scope }, ({ site, weigh }) => {
    assertNear(weigh("scope").mass, 0.18, "scale");
    assertTriple(site("scope", "tubeRoot").at, [0, 0.0045, 0], "tube");
    assertTriple(site("scope", "neckDrape").at, [0, 0.0045, 0.2825], "drape");
    assertTriple(site("scope", "chestpiece").at, [0, 0, 0.6], "diaphragm");
    assertTriple(site("scope", "chestGrip").at, [0, 0.0132, 0.6], "neck");
    assertTriple(site("scope", "leftEarpiece").at, [0.06, 0.006, -0.226], "left");
    assertTriple(site("scope", "rightEarpiece").at, [-0.06, 0.006, -0.226], "right");
  });
});

test("fits a cap over a measured syringe and moves the thumb pad through the whole stroke", () => {
  const syringe = AutoMovieArchetypeClinicalMedical.part({
    kind: "syringe", barrelLength: 0.06, barrelDiameter: 0.01, flangeDiameter: 0.02,
    needleLength: 0.013, needleDiameter: 0.0004, stroke: 0.045,
  });
  const cap = AutoMovieArchetypeClinicalMedical.part({ kind: "needleCap", barrelDiameter: 0.01, needleLength: 0.013, capLength: 0.02 });
  readObjects({ syringe, cap }, ({ site }) => {
    assertTriple(site("cap", "seat").at, [-0.01, 0.00225, 0], "cap");
    assertTriple(site("syringe", "flange").at, [-0.03075, 0.01, 0], "flange");
    for (const plunger of [0, 0.0225, 0.045, 0]) {
      assertTriple(site("syringe", "needleTip", { plunger }).at, [0.0495, 0.01, 0], "needle");
      const pad = site("syringe", "plungerPad", { plunger });
      assertTriple(pad.at, [-0.0345 - plunger, 0.01, 0], "thumb");
      assertTriple(pad.out, [-1, 0, 0], "thumb pressure");
      assertTriple(pad.along, [0, 1, 0], "across the pad");
    }
  });
  readPart(syringe, (reader) => reader.refuses({ plunger: 0.046 }));
});

test("presses the key on a measured thermometer while the probe and display stand still", () => {
  const meter = AutoMovieArchetypeClinicalMedical.part({
    kind: "medicalThermometer", length: 0.13, width: 0.02, thickness: 0.012,
    probeLength: 0.02, probeDiameter: 0.004, buttonSize: 0.009, travel: 0.001,
  });
  readObjects({ meter }, ({ site }) => {
    for (const button of [0, 0.0005, 0.001, 0]) {
      assertTriple(site("meter", "buttonPad", { button }).at, [-0.0325, 0.0135 - button, 0], "key");
      assertTriple(site("meter", "face", { button }).at, [0.013, 0.0102, 0], "display");
      assertTriple(site("meter", "probeTip", { button }).at, [0.085, 0.00504, 0], "probe");
    }
  });
  readPart(meter, (reader) => reader.refuses({ button: 0.0011 }));
});

test("carries a measured canvas between four grips and leaves the measured bandage end free", () => {
  const bed = AutoMovieArchetypeClinicalMedical.part({
    kind: "stretcher", length: 2, width: 0.58, poleDiameter: 0.032,
    handleLength: 0.15, thickness: 0.005, footHeight: 0.1,
  });
  const roll = AutoMovieArchetypeClinicalMedical.part({
    kind: "bandageRoll", diameter: 0.045, coreDiameter: 0.01,
    width: 0.05, tailLength: 0.05, tailThickness: 0.0008,
  });
  readObjects({ bed, roll }, ({ site }) => {
    assertTriple(site("bed", "top").at, [0, 0.137, 0], "top");
    assertTriple(site("bed", "leftHeadGrip").at, [0.29, 0.116, -1.0825], "left head");
    assertTriple(site("bed", "rightHeadGrip").at, [-0.29, 0.116, -1.0825], "right head");
    assertTriple(site("bed", "leftFootGrip").at, [0.29, 0.116, 1.0825], "left foot");
    assertTriple(site("bed", "rightFootGrip").at, [-0.29, 0.116, 1.0825], "right foot");
    assertTriple(site("roll", "tailEnd").at, [0, 0.0004, 0.04325], "tail");
  });
});

test.each(["low", "high"] as const)(
  "clinicalMedical-syringe-rack (detail=%s) moves each carriage and thumb pad independently",
  (detail) => {
    const rack = AutoMovieArchetypePart.assemble({
      base: "rack",
      uses: {
        rack: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
          rail0: {
            frame: { xyz: [0, 0, 0], xyzw: [0, 0, Math.SQRT1_2, Math.SQRT1_2] },
            accepts: "support",
          },
          rail1: {
            frame: { xyz: [0, 0, 0.08], xyzw: [0, 0, Math.SQRT1_2, Math.SQRT1_2] },
            accepts: "support",
          },
        })),
      },
      joins: {},
      groups: [{
        index: "slot",
        count: { name: "syringes", value: 2, least: 1, reason: "Each rail holds a syringe." },
        each: {
          uses: {
            "pump{slot}": AutoMovieArchetypePart.use(AutoMovieArchetypeClinicalMedical.part({ kind: "syringe" })),
          },
          joins: {
            "carriage{slot}": AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("rack", "rail{slot}"), AutoMovieArchetypePart.ref("pump{slot}", "base"), [0, 0.1]),
          },
          controls: {
            "shift{slot}": { joint: "carriage{slot}" },
            "draw{slot}": AutoMovieArchetypePart.ref("pump{slot}", "plunger"),
          },
          ports: { "seat{slot}": AutoMovieArchetypePart.ref("pump{slot}", "base") },
          sites: {
            "pad{slot}": AutoMovieArchetypePart.ref("pump{slot}", "plungerPad"),
            "tip{slot}": AutoMovieArchetypePart.ref("pump{slot}", "needleTip"),
          },
        },
      }],
    });
    const root = AutoMovieArchetypePart.use(rack, { detail });
    const state = { shift0: 0.05, draw0: 0.025, shift1: 0.1, draw1: 0.05 };
    readPart(root, (reader) => {
      assertTriple(reader.port("seat0", state).at, [-0.05, 0, 0], "near rail");
      assertTriple(reader.port("seat1", state).at, [-0.1, 0, 0.08], "far rail");
      reader.refuses({ shift0: 0.101 }, { draw1: 0.051 });
      reader.omits("shift2", "draw2");
    });
    readObjects({ rack }, ({ site }) => {
      assertTriple(site("rack", "pad0", state).at, [-0.065, -0.0672, 0], "near thumb");
      assertTriple(site("rack", "tip0", state).at, [-0.065, 0.0704, 0], "near needle");
      assertTriple(site("rack", "pad1", state).at, [-0.115, -0.0922, 0.08], "far thumb");
      assertTriple(site("rack", "tip1", state).at, [-0.115, 0.0704, 0.08], "far needle");
    });
  },
);

test("keeps the syringe stroke on its own axis when the receiving carriage turns and translates", () => {
  const fixture = (seat: string) => AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        rail: {
          frame: { xyz: [0, 0, 0], xyzw: [0, 0, Math.SQRT1_2, Math.SQRT1_2] },
          accepts: "support",
        },
      })),
      pump: AutoMovieArchetypePart.use(AutoMovieArchetypeClinicalMedical.part({ kind: "syringe" })),
    },
    joins: { carriage: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("frame", "rail"), AutoMovieArchetypePart.ref("pump", seat), [0, 0.1]) },
    controls: { shift: { joint: "carriage" }, draw: AutoMovieArchetypePart.ref("pump", "plunger") },
    sites: { pad: AutoMovieArchetypePart.ref("pump", "plungerPad"), tip: AutoMovieArchetypePart.ref("pump", "needleTip") },
  });
  readObjects({ jig: fixture("base") }, ({ site }) => {
    for (const shift of [0, 0.05, 0.1])
      for (const draw of [0, 0.025, 0.05, 0]) {
        const state = { shift, draw };
        assertTriple(site("jig", "pad", state).at, [-0.015 - shift, -0.0422 - draw, 0], "plunger");
        assertTriple(site("jig", "tip", state).at, [-0.015 - shift, 0.0704, 0], "needle");
      }
  });
  refusePart(fixture("absentSeat"), /pump.*no port "absentSeat"/);
});

test("uses each clinical build at the working surface of its mounted instrument", () => {
  const { chest } = AutoMovieArchetypeClinicalMedical.BUILDS.stethoscope;
  readObjects({
    scope: AutoMovieArchetypeClinicalMedical.part({
      kind: "stethoscope",
      build: { chest: { ...chest, heights: { ...chest.heights, waist: [0.4, 0.6] } } },
    }),
    syringe: AutoMovieArchetypeClinicalMedical.part({ kind: "syringe", build: { hub: { width: 0.35, length: 0.75 } } }),
    cap: AutoMovieArchetypeClinicalMedical.part({ kind: "needleCap", build: { width: 0.55, bore: 0.42 } }),
    meter: AutoMovieArchetypeClinicalMedical.part({ kind: "medicalThermometer", build: { key: -0.35 } }),
    dressing: AutoMovieArchetypeClinicalMedical.part({ kind: "bandageRoll", build: { under: 0.25 } }),
    cot: AutoMovieArchetypeClinicalMedical.part({ kind: "stretcher", build: { gripLength: 0.6 } }),
  }, ({ site }) => {
    assertNear(site("scope", "chestGrip").at[1], 0.01, "chest waist");
    assertNear(site("syringe", "needleTip").at[0], 0.0744, "lengthened hub");
    assertNear(site("cap", "seat").at[1], 0.0044, "cap radius");
    assertNear(site("meter", "buttonPad").at[0], -0.0385, "key along the handle");
    assertNear(site("dressing", "tailEnd").at[2], 0.065, "free end");
    assertNear(site("cot", "leftFootGrip").at[2], 1.058, "grip centre");
  });
});

test("orients mounted clinical spans along the tube, finger flange and both poles", () =>
  readObjects({
    scope: AutoMovieArchetypeClinicalMedical.part(),
    syringe: AutoMovieArchetypeClinicalMedical.part({ kind: "syringe" }),
    cot: AutoMovieArchetypeClinicalMedical.part({ kind: "stretcher", sag: 0.04 }),
  }, ({ site }) => {
    for (const [instrument, name, pose] of [
      ["scope", "neckDrape", {}],
      ["syringe", "flange", { plunger: 0.03 }],
      ["cot", "leftHeadGrip", { load: 1 }],
      ["cot", "leftFootGrip", { load: 1 }],
      ["cot", "rightHeadGrip", { load: 1 }],
      ["cot", "rightFootGrip", { load: 1 }],
    ] as const) {
      const span = site(instrument, name, pose);
      assertTriple(span.along, [0, 0, 1], name);
      assertTriple(span.out, [0, 1, 0], name);
    }
  }));

test("passes both stated bandage radii and the retained layer to the winding relation", () => {
  const roll = AutoMovieArchetypeClinicalMedical.part({
    kind: "bandageRoll", diameter: { dimension: "widthOfRoll" }, coreDiameter: 0.018,
  });
  const coupling = roll.rig?.couplings?.find(({ id }) => id === "settling");
  assert.deepEqual(coupling, {
    type: "formula",
    id: "settling",
    leader: { of: "unwound" },
    follower: { of: "settle" },
    value: {
      type: "winding",
      fullRadius: { operator: "*", left: 0.5, right: { dimension: "widthOfRoll" } },
      coreRadius: { operator: "*", left: 0.5, right: 0.018 },
      retained: 0.05,
      unit: "m",
    },
  });
});

test("seats and withdraws a needle cap on the syringe while its plunger moves independently", () => {
  const kit = AutoMovieArchetypePart.assemble({
    base: "syringe",
    uses: {
      syringe: AutoMovieArchetypePart.use(portSites(AutoMovieArchetypeClinicalMedical.part({ kind: "syringe" }))),
      cap: AutoMovieArchetypePart.use(portSites(AutoMovieArchetypeClinicalMedical.part({ kind: "needleCap" }))),
    },
    joins: {
      withdrawal: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("syringe", "site:capSeat"), AutoMovieArchetypePart.ref("cap", "site:seat"), [0, 0.04]),
    },
    controls: { lift: { joint: "withdrawal" }, draw: AutoMovieArchetypePart.ref("syringe", "plunger") },
    ports: {
      hub: AutoMovieArchetypePart.ref("syringe", "site:capSeat"),
      point: AutoMovieArchetypePart.ref("syringe", "site:needleTip"),
      mouth: AutoMovieArchetypePart.ref("cap", "site:seat"),
      fingers: AutoMovieArchetypePart.ref("cap", "site:grip"),
      pad: AutoMovieArchetypePart.ref("syringe", "site:plungerPad"),
    },
  });
  readPart(kit, (reader) => {
    for (const lift of [0, 0.02, 0.04, 0])
      for (const draw of [0, 0.025, 0.05]) {
        const pose = { lift, draw };
        const mouth = reader.port("mouth", pose);
        assertTriple(mouth.out, [1, 0, 0], "opening along the needle");
        assertTriple(mouth.along, reader.port("hub", pose).along, "seated orientation");
        assertTriple(mouth.at, [0.0382 + lift, 0.015, 0], "rim");
        assertTriple(reader.port("hub", pose).at, [0.0382, 0.015, 0], "hub");
        assertTriple(reader.port("fingers", pose).at, [0.0562 + lift, 0.015, 0], "cap centre");
        assertTriple(reader.port("point", pose).at, [0.0704, 0.015, 0], "needle");
        assertTriple(reader.port("pad", pose).at, [-0.0422 - draw, 0.015, 0], "thumb");
      }
  });
});
