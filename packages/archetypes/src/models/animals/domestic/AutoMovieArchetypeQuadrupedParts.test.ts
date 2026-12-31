import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { quantity } from "../../../internal/authored-measures/quantity";
import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeEquid } from "../equid/AutoMovieArchetypeEquid";
import { AutoMovieArchetypeFoal } from "../equid/AutoMovieArchetypeFoal";
import { AutoMovieArchetypeHorse } from "../equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeCamel } from "../wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../wildlife/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeDog } from "./AutoMovieArchetypeDog";
import { AutoMovieArchetypeOx } from "./AutoMovieArchetypeOx";
import { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";

const near = (
  actual: number,
  expected: number,
  what: string,
  tolerance: number = 1e-6,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${what}: ${actual} instead of ${expected}`,
  );

const withParts = (
  parts: Parameters<typeof openPartFixture>[0],
  check: (fixture: IPartFixture) => void,
): void => {
  const fixture: IPartFixture = openPartFixture(parts);
  try {
    check(fixture);
  } finally {
    fixture.close();
  }
};

const LIMBS = ["leftFore", "rightFore", "leftHind", "rightHind"] as const;

/** The published height at the withers of each kind, metres, and its whole mass, kilograms. */
const KINDS: Readonly<Record<AutoMovieArchetypeQuadruped.Kind, readonly [withers: number, mass: number]>> = {
  horse: [1.72, 640],
  pony: [1.2954, 327.5],
  donkey: [1.1262, 151.4],
  mule: [1.304, 275.36],
  dog: [0.6022, 22],
  cat: [0.2709, 4.5],
  ox: [1.1932, 300],
  camel: [1.847, 450],
  deer: [0.836, 60.4],
};

/** Compare the contacts the model publishes with the ports used to fit other parts. */
function checkContactFrames({ compiler }: IPartFixture, id: string): void {
  const contacts = requireArchetypeFixture(compiler.model.product(
    { type: "reference", target: "part-model", id },
    { type: "affordances" },
  ));
  const ports = contacts.map((contact) => contact.id);
  assert.equal(new Set(ports).size, ports.length, id);
  const reader = requireArchetypeFixture(compiler.parts.prepare(id, { ports, controls: [] }));
  try {
    const rest = requireArchetypeFixture(reader.pose({}));
    for (const { id: name, frame, surface, holds } of contacts) {
      const label = id + " " + name;
      const { xyz, xyzw } = rest.ports[name]!;
      const { x, y, z } = frame.translation;
      assertTriple(xyz, [x, y, z], label);
      const q = frame.rotation;
      near(Math.abs(xyzw[0] * q.x + xyzw[1] * q.y + xyzw[2] * q.z + xyzw[3] * q.w), 1, label);
      assert.ok(surface, label);
      if (surface.type === "patch") {
        assert.equal(surface.outline.length, 4, label);
        const [a, , c] = surface.outline;
        assert.ok(a!.x < c!.x && a!.z < c!.z, label);
        if (name === "seat" || name === "pillion")
          near(surface.frame!.position.z, a!.z, label + " front edge");
      } else if (surface.type === "line") {
        assert.equal(surface.points.length, 2, label);
        const [a, b] = surface.points;
        assert.ok(a!.x < 0 && b!.x > 0, label);
        near(a!.x, -b!.x, label + " midpoint");
        if (surface.radius > 0) assert.deepEqual(holds, { turnX: { type: "open" } }, label);
      } else assert.equal(surface.type, "point", label);
    }
  } finally {
    reader.close();
  }
}

test("stands every kind of animal level on its own four soles", () => {
  withParts(
    Object.fromEntries(AutoMovieArchetypeQuadruped.KINDS.map((kind) => [kind, AutoMovieArchetypeQuadruped.part({ kind })])),
    (fixture) => {
      for (const kind of AutoMovieArchetypeQuadruped.KINDS) {
        checkContactFrames(fixture, kind);
        const [withers, mass] = KINDS[kind];
        near(fixture.weigh(kind).mass, mass, `${kind} mass`, 1e-6 * mass);
        for (const limb of LIMBS) {
          const foot = fixture.port(kind, limb);
          near(foot.at[1], 0, `${kind} ${limb} sole`, 1e-6);
          assertTriple(foot.out, [0, -1, 0], `${kind} ${limb} sole`);
        }
        for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
          const stroke = fixture.port(kind, side + "Groom");
          assertTriple(stroke.at, fixture.port(kind, side + "Flank").at, side + " coat");
          assertTriple(stroke.out, [sign, 0, 0], side + " outward");
          assertTriple(stroke.along, [0, 0, -1], side + " toward the tail");
        }
        const [left, right] = [fixture.port(kind, "leftFore").at, fixture.port(kind, "rightFore").at];
        assertTriple(right, [-left[0], left[1], left[2]], `${kind} pair`);
        assert.ok(left[0] > 0, `${kind} left is on +X`);
        assert.ok(left[2] > fixture.port(kind, "leftHind").at[2], `${kind} looks ahead`);
        const { min, max } = fixture.extent(kind);
        near(min.y, 0, `${kind} foot`, 0.003 * withers);
        assert.ok(max.y >= withers * 0.999, `${kind} withers: ${max.y}`);
        near(fixture.weigh(kind).centre[0], 0, `${kind} balance`);
      }
    },
  );
});

test("lays a horse's bones out by its measured proportions", () => {
  withParts({ horse: AutoMovieArchetypeHorse.part() }, (fixture) => {
    const at = (port: string) => fixture.port("horse", port).at;
    // Over the 1.72 m at the withers: the back 0.95, a trunk of 0.813, and the poll 0.27 above
    // the back and 0.27 ahead of the shoulder joints.
    const shoulders: number = 0.4065 * 1.72;
    assertTriple(at("saddle"), [0, 0.95 * 1.72, shoulders - 0.45], "saddle", 1e-9);
    assertTriple(at("head"), [0, 1.22 * 1.72, shoulders + 0.27 * 1.72], "poll");
    const track: number = ((43.52 + 21.79) / 4 / 154.85) * 1.72;
    near(at("leftForeHumerus")[0], track, "track");
    near(at("leftForeHumerus")[2], shoulders, "shoulder joint");
    near(at("leftHindFemur")[2], -shoulders, "hip joint");
    // The forearm and the cannon hang plumb.
    const [elbow, carpus, fetlock] = ["Radius", "Cannon", "Pastern"].map((bone) =>
      at(`leftFore${bone}`),
    );
    near(elbow![1] - carpus![1], 0.236 * 1.72, "forearm");
    near(carpus![1] - fetlock![1], 0.173 * 1.72, "cannon");
    near(elbow![2], fetlock![2], "plumb");
  });
});

test("swings the far end of a hanging bone back and a raised one ahead", () => {
  withParts({ horse: AutoMovieArchetypeHorse.part() }, (fixture) => {
    const move = (port: string, control: string): readonly number[] => {
      const [rest, moved] = [
        fixture.port("horse", port).at,
        fixture.port("horse", port, { [control]: 5 }).at,
      ];
      return moved.map((value, k) => value - rest[k]!);
    };
    for (const limb of LIMBS)
      for (const bone of AutoMovieArchetypeQuadrupedBody.BONES[limb]) {
        const [aside, , ahead] = move(limb, bone);
        near(aside!, 0, `${bone} stays in its plane`);
        // The hind digit points ahead, so its sole swings down and back too.
        assert.ok(ahead! < -1e-3, `${bone}: ${ahead}`);
      }
    assert.ok(move("head", "neck")[2]! > 0.01, "the neck stoops ahead");
    assert.ok(move("tailTip", "tail")[2]! < 0, "the tail swings back");
    // A turn about the shoulder joint keeps the distance to it.
    const joint = fixture.port("horse", "leftForeHumerus").at;
    const reach = (values?: Readonly<Record<string, number>>): number => {
      const sole = fixture.port("horse", "leftFore", values).at;
      return Math.sqrt(sole.reduce((all, value, k) => all + (value - joint[k]!) ** 2, 0));
    };
    near(reach({ leftForeHumerus: -45 }), reach(), "rigid limb");
  });
});

test("mirrors a gait by the values of the other side", () => {
  const step: Readonly<Record<string, number>> = {
    leftForeScapula: 6,
    leftForeHumerus: -12,
    leftForeHumerusAbduction: -7,
    leftForeCannon: 25,
    rightForeHumerus: 9,
    rightHindFemur: -14,
    rightHindFemurAbduction: -10,
    rightHindFemurTwist: 8,
    leftHindTibia: 6,
    neck: 8,
    neckAbduction: 20,
    neckTwist: 10,
    tailAbduction: 15,
    leftEarTwist: 30,
  };
  const symmetry = AutoMovieArchetypeHorse.part().rig!.symmetries![0]!;
  const inverted: ReadonlySet<string> = new Set(
    symmetry.values?.map(({ coordinate }) => coordinate.of),
  );
  const partner: ReadonlyMap<string, string> = new Map(
    symmetry.parts.map(({ from, to }) => [from, to]),
  );
  const mirrored = Object.fromEntries(
    Object.entries(step).map(([control, value]) => [
      partner.get(control) ?? control,
      inverted.has(control) ? -value : value,
    ]),
  );
  withParts({ horse: AutoMovieArchetypeHorse.part(), dog: AutoMovieArchetypeDog.part() }, (fixture) => {
    for (const id of ["horse", "dog"])
      for (const port of [...LIMBS, "head", "tailTip", "leftEar", "leftForeHoof"]) {
        const across: string = port.replace(/^(left|right)/, (side) =>
          side === "left" ? "right" : "left",
        );
        const [x, y, z] = fixture.port(id, port, step).at;
        assertTriple(fixture.port(id, across, mirrored).at, [-x, y, z], `${id} ${port}`);
        const [u, v, w] = fixture.port(id, port, step).out;
        assertTriple(fixture.port(id, across, mirrored).out, [-u, v, w], `${id} ${port} out`);
      }
    // The pose is lopsided, so a mirror that did nothing would fail.
    const [left, right] = ["leftFore", "rightFore"].map(
      (limb) => fixture.port("horse", limb, step).at,
    );
    assert.ok(Math.abs(left![2] - right![2]) > 0.05);
  });
});

test("lifts one foot and leaves the planted ones where they stand", () => {
  withParts({ dog: AutoMovieArchetypeDog.part() }, (fixture) => {
    const lift = { leftForeHumerus: -10, leftForeRadius: -15, leftForeCannon: 30 };
    assert.ok(fixture.port("dog", "leftFore", lift).at[1] > 0.01, "lifted");
    for (const limb of LIMBS.slice(1))
      assertTriple(fixture.port("dog", limb, lift).at, fixture.port("dog", limb).at, limb, 0);
  });
});

test("keeps one animal as it stands when the other grows", () => {
  withParts(
    { mare: AutoMovieArchetypeHorse.part(), foal: AutoMovieArchetypeFoal.part(), wall: AutoMovieArchetypeHorse.part({ saddleBehind: 0.45 }) },
    (fixture) => {
      const read = (id: string) => ({
        sole: fixture.port(id, "leftFore", { leftForeCannon: 20 }),
        head: fixture.port(id, "head", { neck: 10 }),
        mass: fixture.weigh(id),
      });
      const [mare, foal] = [read("mare"), read("foal")];
      const grown = AutoMovieArchetypePart.model("mare", AutoMovieArchetypePart.use(AutoMovieArchetypeHorse.part({ withersHeight: 1.892, massKg: 700 })));
      assert.ok(fixture.compiler.parts.update(grown).success);
      assert.deepEqual(read("foal"), foal);
      assertTriple(
        read("mare").head.at,
        mare.head.at.map((value) => 1.1 * value) as [number, number, number],
        "a tenth taller",
      );
      near(read("mare").mass.mass, 700, "own mass");
      // A newborn's legs are as long over its height as those of its dam.
      near(foal.head.at[1] / 0.9235, mare.head.at[1] / 1.72, "same proportions");
    },
  );
});

const BAND = { type: "estimate", reason: "a range round the size of a warmblood" } as const;

test("takes the middle and both ends of a drawn height and girth", () => {
  const drawn = (values?: Readonly<Record<string, number>>) =>
    AutoMovieArchetypePart.use(
      AutoMovieArchetypeHorse.part({ withersHeight: quantity("height"), girth: quantity("girth") }),
      {
        draw: {
          family: "horse",
          units: { height: "m", girth: "m" },
          unseeded: "midpoint",
          bands: {
            height: { unit: "m", minimum: 1.5, maximum: 1.8, source: BAND },
            girth: { unit: "m", minimum: 1.8, maximum: 2.1, source: BAND },
          },
        },
        ...(values !== undefined ? { values } : {}),
      },
    );
  withParts(
    {
      middle: drawn(),
      low: drawn({ height: 1.5 }),
      high: drawn({ height: 1.8 }),
      slim: drawn({ girth: 1.8 }),
      wide: drawn({ girth: 2.1 }),
      plain: AutoMovieArchetypeHorse.part({ withersHeight: 1.65, girth: 1.95 }),
    },
    (fixture) => {
      for (const [id, height] of [["middle", 1.65], ["low", 1.5], ["high", 1.8], ["slim", 1.65]] as const) {
        near(fixture.port(id, "head").at[1], 1.22 * height, `${id} poll`);
        for (const limb of LIMBS) near(fixture.port(id, limb).at[1], 0, `${id} ${limb}`);
      }
      // A stadium of 50.93 across and 76.7 along: its outline over its half width.
      const outline: number = 2 * Math.PI + 4 * (76.7 / 50.93 - 1);
      for (const [id, girth] of [["middle", 1.95], ["slim", 1.8], ["wide", 2.1]] as const)
        near(fixture.port(id, "leftFlank").at[0], girth / outline, `${id} flank`);
      for (const port of ["leftFore", "rightHindHoof", "tailTip", "leftEar", "saddle"])
        assertTriple(fixture.port("middle", port).at, fixture.port("plain", port).at, port);
      near(fixture.weigh("middle").mass, 640, "mass");
    },
  );
});

const RIDING = {
  seatSize: 0.4318,
  saddleMass: 5.4,
  stirrupWidth: 0.12,
  stirrupDrop: 0.675,
  swing: 35,
  segments: 6,
  letOut: 0.1,
  takeUp: 0.08,
} as const;

const HARNESS = {
  breechingDrop: 0.0762,
  strap: 0.012,
  segments: 6,
  pad: { width: 0.24, thickness: 0.04, length: 0.3 },
  terret: { x: 0.08, rise: 0.06 },
  ring: 0.02,
  blinker: { height: 0.08, length: 0.1, along: 0.3 },
} as const;

const TACK = {
  bridle: { reins: { grip: 0.2, width: 0.016 }, lead: { grip: 0.3 }, mane: { grip: 0.03, run: 0.2 } },
  saddle: { saddle: RIDING },
  trick: {
    saddle: {
      ...RIDING,
      pommelWidth: 0.3,
      pillion: { width: 0.3, depth: 0.32, thick: 0.03, gap: 0.02 },
      trick: { horn: 0.12, strap: 0.25, hippodrome: 0.03 },
    },
  },
  side: { sideSaddle: { ...RIDING, seatWidth: 0.36, near: 0.04, rise: 0.1, stirrupDrop: 0.575 } },
  harness: { harness: HARNESS },
  pack: {
    pack: {
      along: 0.5842,
      across: 0.635,
      thickness: 0.04,
      padMass: 21.5,
      segments: 6,
      strap: 0.012,
      croupClearance: 0.1,
    },
  },
  vault: {
    surcingle: {
      seatSize: 0.45,
      ahead: 0.2,
      spread: 0.22,
      radius: 0.02,
      segments: 8,
      handle: { rise: 0.12, length: 0.12 },
      pad: { thick: 0.03, length: 0.6, width: 0.5 },
    },
  },
} satisfies Record<string, AutoMovieArchetypeEquid.ITack>;

test("hangs a stirrup from the measured drop and stops it at its limits", () => {
  withParts({ horse: AutoMovieArchetypeHorse.part({ tack: TACK.saddle }) }, (fixture) => {
    const back: number = 0.95 * 1.72;
    const iron = (side: "left" | "right", values?: Readonly<Record<string, number>>) =>
      fixture.port("horse", `${side}Stirrup`, values);
    // The drop is told from the deck of the seat, 0.04 m over the back.
    near(iron("left").at[1], back + 0.04 - 0.675, "tread", 1e-6);
    assertTriple(fixture.port("horse", "seat").out, [0, 1, 0], "seat");
    near(fixture.port("horse", "seat").at[1], back + 0.04, "seat");
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const rest = iron(side);
      const longer = iron(side, { [`${side}StirrupLeather`]: 0.1 });
      near(rest.at[1] - longer.at[1], 0.1, `${side} let out`);
      const shorter = iron(side, { [`${side}StirrupLeather`]: -0.08 });
      near(shorter.at[1] - rest.at[1], 0.08, `${side} taken up`);
      const swung = iron(side, { [`${side}StirrupSwing`]: 35 });
      assert.ok(sign * (swung.at[0] - rest.at[0]) > 0.1, `${side} swings out`);
      assert.ok(swung.at[1] > rest.at[1], `${side} swings up`);
      assertTriple(swung.out, [0, 1, 0], `${side} tread stays level`);
    }
    for (const [control, value] of [
      ["leftStirrupSwing", 36],
      ["leftStirrupSwing", -1],
      ["rightStirrupLeather", 0.11],
      ["rightStirrupLeather", -0.09],
    ] as const)
      assert.throws(
        () => fixture.port("horse", "leftStirrup", { [control]: value }),
        /lies outside/,
        `${control} ${value}`,
      );
    near(fixture.weigh("horse").mass, 640, "the stated mass is that of horse and saddle");
  });
});

/** Every contact that the affordances of an equid document, by the tack that has it. */
const CONTACTS: Readonly<Record<keyof typeof TACK | "bare", readonly string[]>> = {
  bare: [
    "aimBarrel", "aimHead", "aimHindquarters", "aimNeck", "aimShoulder", "headgear", "poll",
    "saddle", "udder", "leftGroom", "rightGroom", "leftForeHoof", "rightForeHoof",
    "leftHindHoof", "rightHindHoof",
  ],
  bridle: ["leftRein", "rightRein", "leftBit", "rightBit", "lead", "leadRing", "mane"],
  saddle: ["seat", "pommel", "cantle", "leftStirrup", "rightStirrup"],
  trick: [
    "seat", "pommel", "cantle", "pillion", "horn", "hippodrome", "leftHandhold",
    "rightHandhold", "leftStrap", "rightStrap",
  ],
  side: ["seat", "fixedHead", "leapingHead", "leftStirrup"],
  harness: [
    "hitch", "withers", "buttock", "leftDraft", "rightDraft", "leftRing", "rightRing",
    "leftTerret", "rightTerret", "leftTug", "rightTug", "leftBit", "rightBit",
  ],
  pack: ["leftLoad", "rightLoad", "tie"],
  vault: ["seat", "pad", "leftGrip", "rightGrip"],
};

test("offers every bone and every contact of the tack that an animal wears", () => {
  const udder = { station: 0.3, drop: 0.15 };
  const parts: Record<string, IAutoMoviePartAssembly> = { bare: AutoMovieArchetypeHorse.part({ udder }) };
  for (const [name, tack] of Object.entries(TACK)) {
    parts[name] = AutoMovieArchetypeHorse.part({ tack });
    // The whole of the dog and two pads made for a horse.
    parts[`${name}/dog`] = AutoMovieArchetypeDog.part({ tack, massKg: 70 });
  }
  withParts(parts, (fixture) => {
    for (const [id, part] of Object.entries(parts)) {
      const sites: ReadonlySet<string> = new Set(fixture.sites(id));
      checkContactFrames(fixture, id);
      const [name, kind] = id.split("/");
      if (name === "side") assert.ok(!sites.has("rightStirrup"), id);
      if (name !== "bare") assert.ok(!sites.has("udder"), id);
      if (name === "bare")
        for (const group of Object.values(CONTACTS))
          if (group !== CONTACTS.bare)
            for (const contact of group) assert.ok(!sites.has(contact), contact);
      for (const contact of CONTACTS[name as keyof typeof CONTACTS])
        assert.ok(sites.has(contact), `${id} has no ${contact}`);
      for (const bone of ["hindquarters", "neck", "head", ...AutoMovieArchetypeQuadrupedBody.TAIL, ...LIMBS.flatMap((limb) => AutoMovieArchetypeQuadrupedBody.BONES[limb])])
        assert.ok(part.controls?.[bone] !== undefined, `${id} has no ${bone}`);
      for (const bone of kind === undefined ? ["jaw", "lip"] : [])
        assert.ok(part.controls?.[bone] !== undefined, `${id} has no ${bone}`);
      near(fixture.weigh(id).mass, kind === "dog" ? 70 : 640, `${id} mass`, 1e-3);
    }
    near(
      fixture.port("bare", "udder").at[2],
      (0.3 - 0.5) * 0.813 * 1.72,
      "udder along the trunk",
    );
  });
});

test("tells the measured Huskies apart and leads one by its collar", () => {
  const collar = { width: 0.03, thickness: 0.004, leadLength: 1.2, leadRadius: 0.005 };
  withParts(
    {
      pet: AutoMovieArchetypeDog.part({ cohort: "pet" }),
      show: AutoMovieArchetypeDog.part({ cohort: "show" }),
      sled: AutoMovieArchetypeDog.part({ cohort: "sled", collar }),
      right: AutoMovieArchetypeDog.part({ collar: { ...collar, side: "right", handHeight: 0.9 } }),
    },
    (fixture) => {
      // The height of the back is that of the tail's base in the table.
      for (const [id, back] of [["pet", 0.5532], ["show", 0.5403], ["sled", 0.5837]] as const)
        near(fixture.port(id, "saddle").at[1], back, `${id} back`, 1e-6);
      for (const [id, height, eyes, fore] of [
        ["pet", 0.5692, 0.0445, 0.0991],
        ["show", 0.5685, 0.0442, 0.1024],
        ["sled", 0.6022, 0.0411, 0.1013],
      ] as const) {
        const skull = 0.0789 * height;
        const reach = skull - fore / (2 * Math.PI);
        const [, y, z] = fixture.port(id, "head").at;
        for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
          const [x, top, ahead] = fixture.port(id, side + "Ear").at;
          near(Math.hypot(x, top - y), reach, `${id} ${side} ear depth`);
          near(x / (top - y), sign * eyes / (2 * skull), `${id} ${side} ear bearing`);
          near(ahead, z, `${id} ${side} ear plane`);
        }
      }
      const [lead, ring] = ["lead", "leadRing"].map((port) => fixture.port("sled", port).at);
      assertTriple(
        [lead![0] - ring![0], lead![1], lead![2]],
        [0.6, ring![1], ring![2]],
        "a level lead to the left",
      );
      // The neck is 0.3642 m round, and the collar 0.004 m thick.
      near(ring![0], 0.3642 / (2 * Math.PI) + 0.004, "ring on the collar");
      const held = fixture.port("right", "lead").at;
      near(held[1], 0.9, "hand");
      assert.ok(held[0] < 0, "to the right");
      // The collar goes with the neck.
      const root = fixture.port("sled", "neck").at;
      const turned = fixture.port("sled", "leadRing", { neckTwist: 60 }).at;
      const reach = (at: readonly number[]): number =>
        Math.sqrt(at.reduce((all, value, k) => all + (value - root[k]!) ** 2, 0));
      near(turned[0], ring![0] / 2, "the ring turns with the neck");
      near(reach(turned), reach(ring!), "as far from the neck's root");
    },
  );
});

const HOOK = { radius: 0.01, opening: 0.06, depth: 0.08 } as const;
const FRAME = {
  length: 0.7,
  width: 0.4,
  thickness: 0.05,
  railRadius: 0.02,
  clearance: 0.03,
  hook: HOOK,
} as const;

test("gives an ox its horns, the places of a roper's loop, a yoke and a pack", () => {
  const yoke = { width: 1, radius: 0.04, neckAt: 0.2, clearance: 0.05, hook: HOOK };
  withParts(
    {
      ox: AutoMovieArchetypeOx.part({ equipment: { yoke, pack: FRAME } }),
      polled: AutoMovieArchetypeOx.part({ horns: false }),
      long: AutoMovieArchetypeOx.part({ horns: { length: 0.6, lean: 90 } }),
    },
    (fixture) => {
      assert.ok(!fixture.sites("polled").includes("horns"));
      for (const site of ["poll", "horns", "hind", "hitch", "leftLoad", "rightLoad"])
        assert.ok(fixture.sites("ox").includes(site), site);
      // Bases half the head's 0.1693 m apart, and level horns 0.6 m long.
      const { min, max } = fixture.extent("long");
      near(max.x, 0.6 + 0.25 * 0.1693, "horn tip");
      near(min.x, -max.x, "horn tips");
      const poll = fixture.port("ox", "poll").at;
      const horns = fixture.port("ox", "horns").at;
      assertTriple(horns, [0, poll[1] + 0.25 * 0.1693, poll[2]], "between the horns");
      const lifted = fixture.port("ox", "horns", { head: 5 }).at;
      near(Math.hypot(lifted[1] - poll[1], lifted[2] - poll[2]), 0.25 * 0.1693, "horn bases");
      assert.ok(Math.abs(lifted[2] - horns[2]) > 0.001);
      const [left, right] = ["left", "right"].map((side) => fixture.port("ox", `${side}HindCannon`).at);
      assertTriple(
        fixture.port("ox", "hind").at,
        [0, (left![1] + right![1]) / 2, (left![2] + right![2]) / 2],
        "between the hocks",
      );
      // The hitch goes with the neck and stands ahead of the beam; a load hangs outside its pad.
      const hitch = fixture.port("ox", "hitch");
      assertTriple(hitch.out, [0, 1, 0], "open upward");
      assert.ok(fixture.port("ox", "hitch", { neck: 10 }).at[1] < hitch.at[1], "stoops");
      const flank: number = fixture.port("ox", "leftFlank").at[0];
      const load = fixture.port("ox", "leftLoad");
      near(load.at[0], flank + 0.03 + 0.05 + 0.01, "outside the pad");
      assertTriple(fixture.port("ox", "rightLoad").at, [-load.at[0], load.at[1], load.at[2]], "other side");
      near(fixture.weigh("ox").mass, 300, "the whole with its equipment");
    },
  );
});

test("lays a camel's humps along its back and passes a pack over them", () => {
  withParts(
    {
      one: AutoMovieArchetypeCamel.part({ cohort: "maur5" }),
      two: AutoMovieArchetypeCamel.part({
        humps: [
          { radius: 0.12, behind: -0.2 },
          { radius: 0.1, behind: 0.25, rise: 0.05 },
        ],
      }),
      none: AutoMovieArchetypeCamel.part({ humps: [] }),
      pack: AutoMovieArchetypeCamel.part({ humps: [{ radius: 0.12, behind: 0 }], equipment: { pack: FRAME } }),
      rear: AutoMovieArchetypeCamel.part({
        humps: [{ radius: 0.12, behind: -0.2 }, { radius: 0.1, behind: 0.2, rise: 0.06 }],
        equipment: { pack: FRAME },
      }),
      front: AutoMovieArchetypeCamel.part({
        humps: [{ radius: 0.14, behind: -0.2 }, { radius: 0.1, behind: 0.2 }],
        equipment: { pack: FRAME },
      }),
    },
    (fixture) => {
      const moved = (id: string): number => fixture.weigh(id).centre[1] - fixture.weigh("none").centre[1];
      assert.ok(moved("two") > 0.005, "two humps raise the centre");
      // The bones stand alike, and the neck of maur5 is the longest of the survey.
      assertTriple(fixture.port("two", "head").at, fixture.port("none", "head").at, "head");
      const neck = (id: string): number => {
        const [a, b] = [fixture.port(id, "neck").at, fixture.port(id, "head").at];
        return Math.sqrt(a.reduce((all, value, k) => all + (value - b[k]!) ** 2, 0));
      };
      near(neck("one"), 1.179, "maur5 neck", 1e-6);
      near(neck("none"), 1.084, "pooled neck", 1e-6);
      near(
        fixture.port("pack", "leftLoad").at[1],
        fixture.port("pack", "leftFlank").at[1] + 0.2 + 0.02 + 0.01,
        "load at the rail",
      );
      near(fixture.weigh("pack").mass, 450, "mass");
      for (const id of ["pack", "rear", "front"]) {
        const ref = { type: "reference", target: "part-model", id } as const;
        const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
        const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent", "mesh"], sites: [] }));
        const span = (name: RegExp, axis: "x" | "y" | "z" = "y") => {
          const parts = scene.parts.filter((part) => name.test(part.id)).map((part) => part.id);
          assert.ok(parts.length > 0, String(name));
          return archetypeExtent(reader, axis, parts);
        };
        near(span(/bridge/).low - span(/hump/).high, FRAME.clearance, `${id} pack clearance`);
        // Measure the rounded shoulder from the trunk solids, independently of the fitting.
        const radius = span(/trunk.*bar0/, "x").size / 2;
        const shoulder = span(/trunk.*bar-?\d/).high - radius;
        const beside = span(/trunk.*bar-?\d/, "x").high - radius;
        for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
          const bearing = new RegExp(`${side}Bearing.*bearing`);
          const x = span(bearing, "x");
          const y = span(bearing);
          const dx = sign * (x.low + x.high) / 2 - beside;
          const dy = (y.low + y.high) / 2 - shoulder;
          assert.ok(dx > 0, `${id} ${side} bearing stays on its flank`);
          // A rotated polygon's horizontal width is shorter than its diameter.
          const radii: number[] = [];
          for (const part of scene.parts.filter((part) => bearing.test(part.id))) {
            const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", state: {}, part: part.id }));
            for (let i = 0; i < mesh.positions.length; i += 3)
              radii.push(Math.hypot(
                mesh.positions[i]! - (x.low + x.high) / 2,
                mesh.positions[i + 1]! - (y.low + y.high) / 2,
              ));
          }
          const outer = Math.max(...radii);
          near(outer, FRAME.railRadius, `${id} ${side} bearing radius`);
          near(span(bearing, "z").size, FRAME.length, `${id} ${side} bearing length`);
          near(Math.hypot(dx, Math.max(0, dy)), radius + outer, `${id} ${side} contact`);
        }
      }
    },
  );
});

test("crowns a stag to the measured width and leaves a hind bare", () => {
  withParts(
    {
      stag: AutoMovieArchetypeDeer.part(),
      hind: AutoMovieArchetypeDeer.part({ cohort: "boso-adult-female" }),
      horned: AutoMovieArchetypeDeer.part({ cohort: "boso-adult-female", antlers: true, antlerForm: { tines: 0 } }),
      shed: AutoMovieArchetypeDeer.part({ antlers: false }),
      wide: AutoMovieArchetypeDeer.part({ antlerForm: { tipWidth: 0.6 } }),
    },
    (fixture) => {
      near(fixture.weigh("hind").mass, 39.5, "hind mass");
      const top = (id: string): number => fixture.extent(id).max.y;
      const poll = (id: string): number => fixture.port(id, "head").at[1];
      // Beams 0.489 m long whose tips lie 0.269 m apart climb between 0.45 and 0.5 m.
      assert.ok(top("stag") - poll("stag") > 0.45, `${top("stag") - poll("stag")}`);
      assert.ok(top("shed") - poll("shed") < 0.2, `${top("shed") - poll("shed")}`);
      for (const head of [0, 5])
        assertTriple(
          fixture.port("stag", "head", { head }).at,
          fixture.port("shed", "head", { head }).at,
          "the crown leaves the poll on its joint",
        );
      assert.ok(top("horned") - top("hind") > 0.3, "a hind with antlers");
      const { min, max } = fixture.extent("wide");
      near(max.x, 0.3, "half the tip width", 0.02);
      near(min.x, -max.x, "even");
    },
  );
});

test("refuses an impossible antler spread and invalid numbers of tines", () => {
  refusePart(AutoMovieArchetypeDeer.part({ antlerForm: { tipWidth: 1.4 } }), /perpendicular offset exceeds/);
  for (const tines of [2.5, -1, 0x100000000])
    refusePart(AutoMovieArchetypeDeer.part({ antlerForm: { tines } }), /tines/);
});

test("tells coat, tail, horns and tack apart by color", () => {
  const [coat, tail, horns, leather, steel] =
    ["#0a141e", "#0a141f", "#0a1420", "#0a1421", "#0a1422"] as const;
  const collar = { width: 0.03, thickness: 0.004, leadLength: 1.2, leadRadius: 0.005 };
  withParts(
    {
      horse: AutoMovieArchetypeHorse.part({ colors: { coat, tail } }),
      ridden: AutoMovieArchetypeHorse.part({
        colors: { coat, tail },
        tack: { saddle: RIDING, colors: { saddle: leather, metal: steel } },
      }),
      ox: AutoMovieArchetypeOx.part({ colors: { coat, tail, horns, ears: coat } }),
      polled: AutoMovieArchetypeOx.part({ colors: { coat, tail, ears: coat }, horns: false }),
      stag: AutoMovieArchetypeDeer.part({ colors: { coat, tail, antlers: horns } }),
      dog: AutoMovieArchetypeDog.part({ colors: { coat, tail }, collar: { ...collar, colors: { collar: leather, lead: steel } } }),
      plain: AutoMovieArchetypeHorse.part(),
    },
    (fixture) => {
      const paint = (id: string) => tallyPartColors(fixture, id);
      const horse = paint("horse");
      // Each of the three bars of the tail, and a coat over all the rest.
      assert.equal(horse[tail], 3);
      assert.deepEqual(Object.keys(horse).sort(), [coat, tail]);
      const ridden = paint("ridden");
      assert.equal(ridden[coat], horse[coat], "the same coat under the saddle");
      assert.ok(ridden[leather]! > 0 && ridden[steel]! > 0, "leather and steel");
      assert.deepEqual(Object.keys(ridden).sort(), [coat, tail, leather, steel]);
      assert.equal(paint("ox")[horns], 2);
      assert.equal(paint("polled")[horns], undefined);
      // A beam and its tines on each side.
      const antlers: number = paint("stag")[horns]!;
      assert.ok(antlers > 2 && antlers % 2 === 0, `${antlers} pieces of antler`);
      const dog = paint("dog");
      assert.ok(dog[leather]! > 0 && dog[steel]! > 0, "collar and lead");
      const plain = Object.keys(paint("plain"));
      assert.ok(plain.length === 2 && !plain.includes("none"), plain.join());
    },
  );
});

test("keeps mass, bones and contacts in high detail", () => {
  const parts = {
    horse: AutoMovieArchetypeHorse.part({ tack: TACK.trick }),
    dog: AutoMovieArchetypeDog.part({ tack: TACK.harness }),
    deer: AutoMovieArchetypeDeer.part(),
    camel: AutoMovieArchetypeCamel.part(),
  };
  withParts(
    Object.fromEntries(
      Object.entries(parts).flatMap(([name, part]) => [
        [name, AutoMovieArchetypePart.use(part)],
        [`${name}/high`, AutoMovieArchetypePart.use(part, { detail: "high" })],
      ]),
    ),
    (fixture) => {
      for (const [name, part] of Object.entries(parts)) {
        assert.deepEqual(fixture.weigh(`${name}/high`), fixture.weigh(name), name);
        for (const port of ["leftForeHoof", "head", "tailTip", ...Object.keys(part.sites ?? {}).slice(0, 12)])
          assert.deepEqual(fixture.port(`${name}/high`, port), fixture.port(name, port), `${name} ${port}`);
      }
    },
  );
});
