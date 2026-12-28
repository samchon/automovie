import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../internal/test/archetypes/assertHighDetailKeeps";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeBattleRope as BattleRope } from "./AutoMovieArchetypeBattleRope";
import { AutoMovieArchetypeBoxingGlove as BoxingGlove } from "./AutoMovieArchetypeBoxingGlove";
import { AutoMovieArchetypeClimbingRope as ClimbingRope } from "./AutoMovieArchetypeClimbingRope";
import { AutoMovieArchetypeHeavyBag as HeavyBag } from "./AutoMovieArchetypeHeavyBag";
import { AutoMovieArchetypeJumpRope as JumpRope } from "./AutoMovieArchetypeJumpRope";
import { AutoMovieArchetypeResistanceBand as ResistanceBand } from "./AutoMovieArchetypeResistanceBand";
import { AutoMovieArchetypeSuspensionTrainer as SuspensionTrainer } from "./AutoMovieArchetypeSuspensionTrainer";
import { AutoMovieArchetypeWoodenDummy as WoodenDummy } from "./AutoMovieArchetypeWoodenDummy";

const near = (
  actual: number,
  expected: number,
  what: string,
  tolerance: number = 1e-5,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${what}: ${actual} instead of ${expected}`,
  );

test("declares battle rope, climbing rope, jump rope, resistance band and suspension trainer", () => {
  readPart(BattleRope.part(), (rope) => {
    near(rope.weigh().mass, 11.34, "battle rope mass");
    assert.deepEqual(rope.sites(), ["anchor", "leftGrip", "rightGrip"]);
    const rest = rope.port("leftGrip").at;
    const drawn = rope.port("leftGrip", { leftDraw: 0.5 }).at;
    assert.ok(drawn[2] > rest[2], "draw brings handle toward anchor");
  });

  readPart(ClimbingRope.part(), (rope) => {
    near(rope.weigh().mass, 3.6, "climbing rope mass");
    assert.deepEqual(rope.sites(), ["anchor", "line"]);
    rope.stands("anchor", [0, 5, 0], [0, 1, 0]);
    rope.refuses({ swing: 95 });
  });

  readPart(ClimbingRope.part({ anchor: 3, length: 4.5 }), (longRope) => {
    near(longRope.weigh().mass, 3.6, "tailing climbing rope mass");
    assert.deepEqual(longRope.sites(), ["anchor", "line"]);
  });

  readPart(JumpRope.part(), (straight) => {
    near(straight.weigh().mass, 0.15, "straight jump rope mass");
    assert.deepEqual(straight.sites(), ["leftGrip", "rightGrip"]);
  });

  readPart(JumpRope.part({ swing: { separation: 0.7, reach: 1.1 } }), (swung) => {
    near(swung.weigh().mass, 0.15, "swung jump rope mass");
    assert.deepEqual(swung.sites(), ["cordTop", "leftGrip", "rightGrip"]);
    const top = swung.port("cordTop").at;
    const low = swung.port("cordTop", { ropeTurn: 180 }).at;
    assert.ok(low[1] < 0 && top[1] > 1, "ropeTurn swings loop under handles");
  });

  readPart(ResistanceBand.part({ opening: 0.04 }), (loop) => {
    near(loop.weigh().mass, 0.4, "loop band mass");
    assert.deepEqual(loop.sites(), ["far", "farLoop", "near", "nearLoop", "tread"]);
    const rest = loop.port("far").at;
    const stretched = loop.port("far", { stretch: 0.5 }).at;
    near(stretched[2] - rest[2], 0.5, "loop stretch travel");
    loop.refuses({ stretch: 1.6 });
  });

  readPart(ResistanceBand.part({ kind: "tube" }), (tube) => {
    near(tube.weigh().mass, 0.35, "tube band mass");
    assert.deepEqual(tube.sites(), ["leftGrip", "rightGrip", "tread"]);
    tube.refuses({ leftStretch: 1.6 });
  });

  readPart(SuspensionTrainer.part(), (trx) => {
    near(trx.weigh().mass, 1, "suspension trainer mass");
    assert.deepEqual(trx.sites(), ["hang", "leftCradle", "leftGrip", "rightCradle", "rightGrip"]);
    trx.stands("hang", [0, 2.4, 0], [0, 1, 0]);
  });
});

test("declares heavy bag, boxing glove and wooden dummy with mounts and controls", () => {
  readPart(
    HeavyBag.part({
      chain: { length: 0.4, diameter: 0.01, mass: 2, strands: 4 },
    }),
    (bag) => {
      near(bag.weigh().mass, 45, "heavy bag total mass");
      assert.deepEqual(bag.sites(), ["hook", "target"]);
      bag.stands("hook", [0, 0, 0], [0, 1, 0]);
      bag.refuses({ swing: 95 });
    },
  );

  readPart(BoxingGlove.part({ hand: "right", weight: "12oz" }), (glove) => {
    assert.ok(glove.weigh().mass > 0.33 && glove.weigh().mass < 0.35, "12oz glove mass");
    assert.deepEqual(glove.sites(), ["face", "wear"]);
  });

  readPart(
    WoodenDummy.part({
      mount: { ...WoodenDummy.REFERENCE.mount, give: 0.03 },
      play: 3,
    }),
    (dummy) => {
      near(dummy.weigh().mass, 35, "wooden dummy mass");
      assert.deepEqual(dummy.sites(), ["armMiddle", "leftArm", "leg", "rightArm", "trunk"]);
      const rest = dummy.port("trunk").at;
      const given = dummy.port("trunk", { trunkGive: 0.02 }).at;
      near(rest[2] - given[2], 0.02, "trunk gives back along -Z");
      dummy.refuses({ trunkGive: 0.04 }, { armLeftSway: 4 });
    },
  );
});

test("keeps mass, places and size of rope, bag, glove and dummy parts in high detail", () =>
  assertHighDetailKeeps({
    battleRope: BattleRope.part(),
    climbingRope: ClimbingRope.part(),
    jumpRope: JumpRope.part({ swing: { separation: 0.7, reach: 1.1 } }),
    loopBand: ResistanceBand.part({ opening: 0.04 }),
    tubeBand: ResistanceBand.part({ kind: "tube" }),
    suspensionTrainer: SuspensionTrainer.part(),
    heavyBag: HeavyBag.part({ chain: { length: 0.4, diameter: 0.01, mass: 2 } }),
    boxingGlove: BoxingGlove.part({ hand: "left" }),
    woodenDummy: WoodenDummy.part({ mount: WoodenDummy.REFERENCE.mount }),
  }));
