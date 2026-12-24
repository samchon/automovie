import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeWoodenDummy } from "./AutoMovieArchetypeWoodenDummy";

const location = { file: "src/models/gym/AutoMovieArchetypeWoodenDummy.test.ts", line: 11, column: 18 };
const gym = GYM_INPUTS.woodenDummy;
/** An author's own slim dummy for a child, bare and with fast arms. */
const slim = {
  height: 1.1, diameter: 0.16, shoulder: 0.95, arm: 0.24, leg: 0.5, mass: 14,
  upperDrop: 0.2, lowerDrop: 0.25, armRadius: 0.018, legRadius: 0.028,
  root: 0.045, tip: 0.09, kneeReach: 0.2, below: 0.1,
} as const;

describe("AutoMovieArchetypeWoodenDummy", (): void => {
  test("places trunk, arms and leg by the author's sizes", (): void => {
    for (const [params, below] of [[gym, gym.legRadius], [slim, slim.below]] as const) {
      const { model, reader, site } = prepareArchetype(AutoMovieArchetypeWoodenDummy.create({ location, ...params }));
      const root = params.shoulder - params.upperDrop - params.lowerDrop;
      assertNear(archetypeExtent(reader, "y", ["trunk"]).low, root - below, "the trunk reaches below the leg");
      assertNear(archetypeExtent(reader, "y", ["trunk"]).size, params.height, "trunk");
      assertNear(archetypeExtent(reader, "y", ["legLower"]).low, 0, "the leg stands on the floor");
      assertNear(site("armLeft").z, params.diameter / 2 + params.arm, "arm's end");
      assertNear(site("armLeft").x, params.tip, "left arm");
      assertNear(site("armRight").x, -params.tip, "right arm");
      assertNear(site("armMiddle").y, params.shoulder - params.upperDrop + params.armRadius, "middle arm");
      assertNear(site("trunk").z, params.diameter / 2, "the trunk's face");
      // The lower leg falls by the knee's height over the rest of the leg's reach.
      const ahead = params.leg - params.kneeReach;
      const lower = Math.hypot(ahead, root);
      assertNear(site("leg").y, root + (params.legRadius * ahead) / lower, "over the knee on the leg's front");
      assertNear(
        site("leg").z, params.diameter / 2 + params.kneeReach + (params.legRadius * root) / lower, "the leg's front",
      );
      assertNear(model.properties!.mass, params.mass, "mass");
    }
    const bare = prepareArchetype(AutoMovieArchetypeWoodenDummy.create({ location, ...slim })).model;
    assert.deepEqual(bare.affordances.map(({ id }) => id).sort(), ["armLeft", "armMiddle", "armRight", "leg", "trunk"]);
  });

  test("hangs the trunk on two slats between two posts that stand on the floor", (): void => {
    const { reader } = prepareArchetype(AutoMovieArchetypeWoodenDummy.create({ location, ...gym }));
    const { mount } = gym;
    const trunk = archetypeExtent(reader, "y", ["trunk"]);
    for (const [id, level] of [["slat-upper", mount.upper], ["slat-lower", mount.lower]] as const) {
      const slat = archetypeExtent(reader, "y", [id]);
      assertNear((slat.low + slat.high) / 2, level, id);
      assertNear(slat.size, mount.slat, `${id} height`);
      assertNear(archetypeExtent(reader, "x", [id]).size, mount.span + mount.post, `${id} from post to post`);
      assert.ok(slat.low >= trunk.low && slat.high <= trunk.high, `${id} passes through the trunk`);
    }
    for (const [id, side] of [["post-left", 1], ["post-right", -1]] as const) {
      const post = archetypeExtent(reader, "x", [id]);
      assertNear((post.low + post.high) / 2, side * mount.span / 2, id);
      assertNear(archetypeExtent(reader, "y", [id]).low, 0, `${id} on the floor`);
      assertNear(archetypeExtent(reader, "y", [id]).high, mount.upper + mount.slat / 2, `${id} up to the slat`);
    }
  });

  test("lets each arm turn a little about its root and leaves the others alone", (): void => {
    const { site } = prepareArchetype(AutoMovieArchetypeWoodenDummy.create({ location, ...gym }));
    const arms = ["armLeft", "armRight", "armMiddle"] as const;
    for (const arm of arms) {
      const rest = site(arm);
      assert.ok(site(arm, { [`${arm}Lift`]: [gym.play] }).y > rest.y, `${arm} up`);
      assert.ok(site(arm, { [`${arm}Lift`]: [-gym.play] }).y < rest.y, `${arm} down`);
      assert.ok(site(arm, { [`${arm}Sway`]: [gym.play] }).x > rest.x, `${arm} toward +X`);
      for (const other of arms.filter((id) => id !== arm))
        assert.deepEqual(site(other, { [`${arm}Lift`]: [gym.play] }), site(other), `${other} stays`);
    }
  });

  test("refuses parts that would meet, roots outside the trunk and slats that would miss it", (): void => {
    const refuse = (params: Partial<AutoMovieArchetypeWoodenDummy.IParams>, reason: RegExp) =>
      assertArchetypeRefused(AutoMovieArchetypeWoodenDummy.create({ location, ...gym, ...params }), reason);
    refuse({ root: 0.03, upperDrop: 0.03, mount: undefined, play: undefined }, /armLeft enters .* into armMiddle/);
    refuse({ root: 0.09 }, /end of arm(Left|Right) reaches .* out of trunk/);
    refuse({ height: 0.6, mount: undefined }, /end of arm(Left|Right) reaches .* out of trunk/);
    refuse({ below: 0.01 }, /end of legUpper reaches .* out of trunk/);
    refuse({ mount: { ...gym.mount, lower: 1.72 } }, /slat-(upper|lower) enters .* into slat-/);
    refuse({ mount: { ...gym.mount, span: 0.25 } }, /trunk enters .* into post-/);
    refuse({ mount: { ...gym.mount, lower: 0.6 } }, /lower slat passes through the trunk/);
    refuse({ mount: { ...gym.mount, upper: 2.3 } }, /upper slat passes through the trunk/);
  });
});
