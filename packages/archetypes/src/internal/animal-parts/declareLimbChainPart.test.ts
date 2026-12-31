import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeCrab } from "../../models/animals/aquatic/AutoMovieArchetypeCrab";
import { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeSquid } from "../../models/animals/aquatic/AutoMovieArchetypeSquid";
import { AutoMovieArchetypeLungeWhip } from "../../models/animals/equid/AutoMovieArchetypeLungeWhip";
import { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { AutoMovieArchetypeFrog } from "../../models/animals/wildlife/AutoMovieArchetypeFrog";
import { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeMyriapod } from "../../models/animals/wildlife/AutoMovieArchetypeMyriapod";
import { AutoMovieArchetypeSpider } from "../../models/animals/wildlife/AutoMovieArchetypeSpider";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { declareLimbChainPart } from "./declareLimbChainPart";
import { assertTriple } from "../test/archetypes/assertTriple";
import { openPartFixture } from "../test/archetypes/openPartFixture";
import { readPart } from "../test/archetypes/readPart";
import { refusePart } from "../test/archetypes/refusePart";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

for (const [name, make, foot, joint] of [
  ["bird", AutoMovieArchetypeBird.part, "Foot", "Hock"],
  ["crab", AutoMovieArchetypeCrab.part, "Leg1", "Leg1Joint2"],
  ["frog", AutoMovieArchetypeFrog.part, "Fore", "ForeJoint2"],
  ["hind frog", AutoMovieArchetypeFrog.part, "Hind", "HindJoint2"],
  ["insect", AutoMovieArchetypeInsect.part, "Leg1", "Leg1Joint2"],
  ["spider", AutoMovieArchetypeSpider.part, "Leg1", "Leg1Joint2"],
  ["myriapod", AutoMovieArchetypeMyriapod.part, "Foot2", "Joint2Segment2"],
] as const)
  test(`plants the ${name} feet and flexes both knees in parallel planes`, () => {
    const part = make();
    const fixture = openPartFixture({ animal: part });
    try {
      const floor = fixture.extent("animal").min.y;
      assert.ok(Math.abs(floor) <= 1e-6, `${name} lowest point ${floor}`);
      const leg = (side: string, bend: number) =>
        fixture.port("animal", side + foot, { [side + joint]: bend });
      const left = leg("left", 0);
      assert.ok(left.at[0] > 0);
      assertTriple(left.out, [0, 1, 0], "sole normal");
      assertTriple(leg("right", 0).at, [-left.at[0], 0, left.at[2]], "opposite foot");
      const [x, y, z] = leg("left", -15).at;
      assert.ok(Math.abs(x - left.at[0]) < 1e-9);
      assert.ok(Math.abs(z - left.at[2]) > 1e-5);
      assertTriple(leg("right", -15).at, [-x, y, z], "flexed foot");
    } finally {
      fixture.close();
    }
  });

test("plants the pad as the mount, knee and toe radius vary independently", () => {
  const limb = declareLimbChainPart({
    height: { dimension: "height" },
    totalKg: 1,
    material: "keratin",
    bones: [
      {
        key: "thigh", jointName: "hip", length: 0.35, radius: 0.025,
        drop: { dimension: "knee" }, toward: "back", range: [-30, 30], share: 0.6,
      },
      {
        key: "shin", jointName: "ankle", length: 0.5, radius: { dimension: "pad" },
        drop: "ground", toward: "front", range: [-30, 30], share: 0.4,
      },
    ],
  });
  for (const [height, knee, pad] of [
    [0.6, 0.2, 0.02],
    [0.55, 0.17, 0.03],
    [0.35, -0.05, 0.04],
    // The last bar can lie horizontal or stand at its full length.
    [0.1875, 0.15625, 0.03125],
    [0.6875, 0.15625, 0.03125],
  ] as const)
    readPart(AutoMovieArchetypePart.use(limb, {
      draw: { family: "limb", units: { height: "m", knee: "m", pad: "m" }, fixed: { height, knee, pad } },
    }), (leg) => {
      const drop = height - knee;
      const run = Math.sqrt(0.5 ** 2 - (drop - pad) ** 2);
      leg.stands("tip", [0, -height, run - Math.sqrt(0.35 ** 2 - knee ** 2)], [0, 1, 0]);
      // The plane sets the rest frame only. The hinge remains free over its entire range.
      for (const ankle of [-30, -15, 15, 30]) {
        const angle = ankle * Math.PI / 180;
        const sine = Math.sin(angle);
        const cosine = Math.cos(angle);
        leg.shifts("tip", { ankle }, [
          0,
          (1 - cosine) * drop - sine * run,
          (cosine - 1) * run - sine * drop,
        ]);
      }
    });
});

const singleLeg = (height: number) =>
  declareLimbChainPart({
    height,
    material: "keratin",
    totalKg: 1,
    bones: [
      {
        key: "shin", jointName: "ankle", length: 0.5, radius: 0.02,
        drop: "ground", toward: "front", range: [-30, 30], share: 1,
      },
    ],
  });

test("reports the unreachable projection of a leg that cannot meet the floor", () =>
  refusePart(singleLeg(0.54), /signed projection/));

test("plants the leg in a narrow slot under opposite projected turns", () => {
  // The bar drops 0.30 m and reaches 0.40 m. It spans just 0.04 m across the slot.
  const fixture = openPartFixture({ leg: singleLeg(0.32) });
  try {
    const environment = requireArchetypeFixture(fixture.compiler.environment.compile({
      type: "environment",
      id: "habitat",
      entries: [],
      space: {
        type: "space",
        id: "outside",
        places: [],
        children: [{
          name: "pen",
          frame: {
            type: "turns",
            xyz: [2, 0, 3],
            turns: [{ axis: "y", length: 1, projection: 0, sense: "positive" }],
          },
          space: {
            type: "space",
            id: "inside",
            places: [{
              name: "leg",
              use: {
                part: { type: "reference", target: "part-model", id: "leg" },
                slot: { demand: { maxSize: { z: 0.08 } } },
              },
              frame: {
                type: "turns",
                xyz: [0, 0.32, 1],
                turns: [{ axis: "y", length: 1, projection: 0, sense: "negative" }],
              },
            }],
          },
        }],
      },
    }));
    const [leg] = environment.placements;
    assert.ok(leg?.bounds);
    assert.deepEqual(leg.path, ["pen", "leg"]);
    const { x, y, z } = leg.frame.position;
    assertTriple([x, y, z], [3, 0.32, 3], "nested mount");
    assert.ok(Math.abs(leg.bounds.min.y) < 1e-9);
    assert.ok(Math.abs(leg.bounds.max.z - 3.42) < 1e-9);
  } finally {
    fixture.close();
  }
});

test("mounts each leg bone directly at its hinge", () => {
  const fore = AutoMovieArchetypeFrog.part().uses.leftFore!.part;
  assert.ok(fore.type === "assembly");
  const joins = Object.values(fore.joins);
  assert.equal(joins.filter((join) => join.type === "hinge").length, 2);
  assert.equal(joins.length, 3, "two hinges and a fixed foot pad");
});

test("raises level wings and folds the wrists towards the tail", () =>
  readPart(AutoMovieArchetypeBird.part(), (bird) => {
    const [x, y, z] = bird.port("leftWingTip").at;
    assertTriple(bird.port("rightWingTip").at, [-x, y, z], "spread wings");
    const high = bird.port("leftWingTip", { leftShoulder: 25 }).at;
    assert.ok(high[1] > y);
    assertTriple(bird.port("rightWingTip", { rightShoulder: 25 }).at,
      [-high[0], high[1], high[2]], "stroke");
    const tucked = bird.port("leftWingTip", { leftWrist: 45 }).at;
    assert.ok(tucked[2] < z);
    assertTriple(bird.port("rightWingTip", { rightWrist: 45 }).at,
      [-tucked[0], y, tucked[2]], "fold");
  }));

test("extends crab claws forward and bends the finger independently", () =>
  readPart(AutoMovieArchetypeCrab.part(), (crab) => {
    const [x, y, z] = crab.port("leftClawTip").at;
    assert.ok(z > 0.07);
    assertTriple(crab.port("rightClawTip").at, [-x, y, z], "right claw");
    for (const joint of [1, 2, 3]) {
      const port = joint === 3 ? "leftFingerTip" : "leftClawTip";
      const start = crab.port(port).at;
      const moved = crab.port(port, { [`leftClawJoint${joint}`]: 25 }).at;
      assert.ok(Math.hypot(...moved.map((v, i) => v - start[i]!)) > 0.001, `joint ${joint}`);
    }
  }));

test("gathers the lash at rest and opens each fold along the stock", () =>
  readPart(AutoMovieArchetypeLungeWhip.part(), (whip) => {
    const open = { lash: 180, lashEnd: 180, popper: 180 };
    const gathered = whip.port("popperTip").at;
    assertTriple(gathered, [0, 1.62, -0.0195], "gathered");
    assertTriple(whip.port("popperTip", open).at, [0, 3.78, 0], "straight lash");
    for (const [joint, reach, offset, way] of [
      ["lash", 1.98, -0.0045, 1],
      ["lashEnd", 1.08, 0.003, -1],
      ["popper", 0.18, -0.00225, 1],
    ] as const) {
      const folded = whip.port("popperTip", { ...open, [joint]: 0 }).at;
      const quarter = whip.port("popperTip", { ...open, [joint]: 90 }).at;
      assertTriple(folded, [0, 3.78 - 2 * reach, 2 * offset], joint);
      assertTriple(quarter, [0, 3.78 - reach - way * offset, offset - way * reach], joint);
    }
    assertTriple(whip.port("grip").along, [0, 1, 0], "grip runs along handle");
  }));

test("bends a squid arm and tentacle off their trailing axes", () =>
  readPart(AutoMovieArchetypeSquid.part(), (squid) => {
    for (const [joint, reach] of [["arm1", 0.18], ["leftTentacle", 0.32]] as const)
      squid.shifts(`${joint}Tip`, { [joint]: 90 }, [0, reach, reach]);
  }));

test("mirrors tail bend and pectoral lift independently", () => {
  const fixture = openPartFixture({ fish: AutoMovieArchetypeFish.part() });
  try {
    const rig = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "fish" }, { type: "statedRig" },
    ));
    const values = rig?.symmetries?.[0]?.values;
    assert.ok(values);
    assert.equal(values.find(({ coordinate }) => coordinate.of === "segment1")?.factor, -1);
    const [x, y, z] = fixture.port("fish", "leftPectoralTip", { leftPectoral: 25 }).at;
    assert.ok(y > 0);
    assertTriple(fixture.port("fish", "rightPectoralTip", { rightPectoral: 25 }).at, [-x, y, z], "fin");
  } finally {
    fixture.close();
  }
});
