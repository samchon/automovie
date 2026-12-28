import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeCrab as Crab } from "../../models/animals/aquatic/AutoMovieArchetypeCrab";
import { AutoMovieArchetypeFish as Fish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeSquid as Squid } from "../../models/animals/aquatic/AutoMovieArchetypeSquid";
import { AutoMovieArchetypeLungeWhip as LungeWhip } from "../../models/animals/equid/AutoMovieArchetypeLungeWhip";
import { AutoMovieArchetypeBird as Bird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { AutoMovieArchetypeFrog as Frog } from "../../models/animals/wildlife/AutoMovieArchetypeFrog";
import { AutoMovieArchetypeInsect as Insect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeMyriapod as Myriapod } from "../../models/animals/wildlife/AutoMovieArchetypeMyriapod";
import { AutoMovieArchetypeSpider as Spider } from "../../models/animals/wildlife/AutoMovieArchetypeSpider";
import { assertTriple } from "../test/archetypes/assertTriple";
import { openPartFixture } from "../test/archetypes/openPartFixture";
import { readPart } from "../test/archetypes/readPart";

for (const [name, make, foot, joint] of [
  ["bird", Bird.part, "Foot", "Hock"],
  ["crab", Crab.part, "Leg1", "Leg1Joint2"],
  ["frog", Frog.part, "Fore", "ForeJoint2"],
  ["hind frog", Frog.part, "Hind", "HindJoint2"],
  ["insect", Insect.part, "Leg1", "Leg1Joint2"],
  ["spider", Spider.part, "Leg1", "Leg1Joint2"],
  ["myriapod", Myriapod.part, "Foot2", "Joint2Segment2"],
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

test("mounts each leg bone directly at its hinge", () => {
  const fore = Frog.part().uses.leftFore!.part;
  assert.ok(fore.type === "assembly");
  const joins = Object.values(fore.joins);
  assert.equal(joins.filter((join) => join.type === "hinge").length, 2);
  assert.equal(joins.length, 3, "two hinges and a fixed foot pad");
});

test("raises level wings and folds the wrists towards the tail", () =>
  readPart(Bird.part(), (bird) => {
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
  readPart(Crab.part(), (crab) => {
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

test("folds the lash at each hinge along the stock", () =>
  readPart(LungeWhip.part(), (whip) => {
    whip.stands("popperTip", [0, 3.78, 0]);
    for (const [joint, reach] of [["lash", 1.98], ["lashEnd", 1.08], ["popper", 0.18]] as const)
      assertTriple(whip.port("popperTip", { [joint]: 90 }).at, [0, 3.78 - reach, reach], joint);
  }));

test("bends a squid arm and tentacle off their trailing axes", () =>
  readPart(Squid.part(), (squid) => {
    for (const [joint, reach] of [["arm1", 0.18], ["leftTentacle", 0.32]] as const)
      squid.shifts(`${joint}Tip`, { [joint]: 90 }, [0, reach, reach]);
  }));

test("mirrors tail bend and pectoral lift independently", () => {
  const part = Fish.part();
  readPart(part, (fish) => {
    const { values } = part.rig!.symmetries![0]!;
    assert.equal(values.find(({ coordinate }) => coordinate.of === "segment1")?.factor, -1);
    const [x, y, z] = fish.port("leftPectoralTip", { leftPectoral: 25 }).at;
    assert.ok(y > 0);
    assertTriple(fish.port("rightPectoralTip", { rightPectoral: 25 }).at, [-x, y, z], "fin");
  });
});
