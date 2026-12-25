import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBattleRope } from "./AutoMovieArchetypeBattleRope";

const rope = GYM_INPUTS.battleRope;
const half = rope.length / 2 - rope.hand;

describe("AutoMovieArchetypeBattleRope", (): void => {
  test("lays two handles on the floor, short of the stretched rope by its slack", (): void => {
    const { model, reader, site } = prepareArchetype(AutoMovieArchetypeBattleRope.create({ ...rope }));
    for (const [id, part, side] of [["leftGrip", "handle-left", 1], ["rightGrip", "handle-right", -1]] as const) {
      assertNear(archetypeExtent(reader, "y", [part]).low, 0, `${part} on the floor`);
      assertNear(archetypeExtent(reader, "z", [part]).high, -(half - rope.slack), `${part} from the anchor`);
      assertNear(site(id).x, side * rope.spread / 2, id);
    }
    assertNear(model.properties!.mass, rope.mass, "mass");
  });

  test("runs a handle out until its half is taut, and no farther", (): void => {
    const { affordance, reader, site } = prepareArchetype(AutoMovieArchetypeBattleRope.create({ ...rope }));
    const { reverse } = affordance("leftDraw");
    const front = (state: Record<string, number[]>) => {
      const { x, y } = site("leftGrip", state);
      const { high } = archetypeExtent(reader, "z", ["handle-left"], state);
      return Math.hypot(x - rope.post / 2, y - rope.height, high);
    };
    const rest = front({});
    assertNear(reverse!, half - rest, "what is left of the rope");
    assert.ok(front({ leftDraw: [-reverse!] }) <= half + 1e-9, "never beyond the rope");
    assert.ok(front({ leftDraw: [1] }) < rest, "nearer");
  });

  test("moves each hand on its own, up and to either side", (): void => {
    const { site } = prepareArchetype(AutoMovieArchetypeBattleRope.create({ ...rope }));
    const state = { leftAim: [8], leftDraw: [0.3] };
    assert.ok(site("leftGrip", state).y > site("leftGrip").y + 0.5, "lifted");
    assert.deepEqual(site("rightGrip", state), site("rightGrip"));
    assert.ok(site("leftGrip", { leftSwing: [-5] }).x > site("leftGrip").x + 0.3, "outward");
    assert.ok(site("leftGrip", { leftSwing: [5] }).x < site("leftGrip").x - 0.3, "inward");
  });

  test("reports a half that cannot reach its handle and an anchor in the floor", (): void => {
    assertArchetypeFault(AutoMovieArchetypeBattleRope.create({ ...rope, slack: 0.001, spread: 3 }), /reaches its handle/);
    assertArchetypeFault(AutoMovieArchetypeBattleRope.create({ ...rope, height: 0.01 }), /bight reaches/);
  });

  test("attaches measured matter to both rope lines only when stated", (): void => {
    const matter = {
      stretch: null,
      bend: 0.002,
      twist: 0.001,
      damping: 0.5,
      source: "Authored for this test.",
    } as const;
    const stiff = AutoMovieArchetypeBattleRope.create({ ...rope });
    assert.ok(stiff.lines?.every((line) => line.matter === undefined));
    const limp = AutoMovieArchetypeBattleRope.create({ ...rope, matter });
    assert.equal(limp.lines?.length, 2);
    assert.ok(limp.lines?.every((line) => line.matter === matter));
    prepareArchetype(limp);
  });
});
