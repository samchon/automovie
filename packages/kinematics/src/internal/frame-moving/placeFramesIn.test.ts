import type { IAutoMovieResolvedFrame, IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { BALL_AND_SLIDE_RIG } from "../test/BALL_AND_SLIDE_RIG";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { refuseStaged } from "../test/refuseStaged";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { wishFrame } from "../test/wishFrame";
import { placeFramesIn } from "./placeFramesIn";

test("link and base frames need no mass, relation or whole sweep until a nested frame asks for a centre", (): void => {
  const passes = bindPasses();
  const work = { relations: 0, masses: 0, whole: 0, unrelated: 0 };
  for (const [rig, link] of [[BALL_AND_SLIDE_RIG, "shade"], [FOUR_LEGGED_RIG, "hind-left-hoof"]] as const) {
    const tip = onBody("first", link);
    const { staging, pose: bases, numbers } = stateBodies({
      bodies: [{ id: "first", rig }, { id: "other", rig, place: { ...TRIAL_ORIGIN, position: { x: 4, y: 0, z: 0 } } }],
      statements: [
        meetAt("carry", spanOf(atMoment("start")), onBody("first"), onBody("other"), { lead: 1 }),
        wishFrame({ id: "tip", of: tip, hold: { x: 1 } }),
        wishFrame({ id: "base", of: { type: "base", frame: tip }, hold: { x: 1 } }),
        wishFrame({ id: "aim", of: { type: "aimed", from: onBody("first"), toward: { type: "world" }, axis: { x: 0, y: 0, z: 1 } }, hold: { x: 1 } }),
        wishFrame({ id: "above", of: offsetFrom({ type: "mass", bodies: ["first"] }, { x: 0, y: 1, z: 0 }), hold: { y: 1 } }),
      ],
    });
    const frame = (id: string): IAutoMovieResolvedFrame => staging.statements[numbers.get(id)!]!.frames[1]!;
    const frames = [frame("tip"), frame("base"), frame("aim")];
    const pose: IAutoMovieResolvedPose = {
      bodies: bases.bodies.map((one) => ({
        ...one,
        velocity: { linear: { x: one.body * 2, y: 0, z: 0 }, angular: { x: 0, y: 9, z: 0 } },
        rates: one.values.map(() => 1),
      })),
    };
    const relations = [numbers.get("carry")!];
    const full = placeFramesIn({ passes, staging, pose, bases, relations, frames: [...frames, frame("above")] });
    const placed = acceptStaged(full);
    assert.deepEqual(full.warnings?.map(({ segments }) => segments), [["frames", 2]]);
    assert.ok(placed[0]!.velocity !== null && placed[1]!.velocity === null);
    // Equal moving rigs four metres apart share the same centre translated by two metres.
    const alone = acceptStaged(placeFramesIn({ passes, staging, pose, relations: [], frames: [frame("above")] }))[0]!;
    near(placed[3]!.at.position.x - alone.at.position.x, 2, 1e-12, "carried centre");
    near(placed[3]!.velocity!.linear.x - alone.velocity!.linear.x, 1, 1e-12, "carried speed");
    const result = placeFramesIn({
      staging, pose, bases, frames,
      get relations(): readonly number[] { ++work.relations; return relations; },
      passes: {
        placeFrames: passes.placeFrames,
        sweepTree: (props) => {
          if (props.want.mass) ++work.masses;
          if (props.want.links === undefined) ++work.whole;
          if (props.pose.body === 1) ++work.unrelated;
          return passes.sweepTree(props);
        },
      },
    });
    assert.deepEqual(result, { ...full, value: placed.slice(0, frames.length) });
    const missing = refuseStaged(placeFramesIn({ passes, staging, pose: { bodies: [] }, frames, relations }));
    assert.deepEqual(missing.map(({ kind, segments }) => [kind, segments]), [["missing", ["frames", 0]]]);
  }
  assert.deepEqual(work, { relations: 0, masses: 0, whole: 0, unrelated: 0 });
});

test("a moving body carries no mass from a fixed support on either side of a relation", (): void => {
  const rig = createBlockRig({
    id: "block", half: { x: 1, y: 1, z: 1 }, mass: 2, sites: [],
  });
  const support = offsetFrom(onBody("support"), { x: 2, y: 0, z: 0 });
  const load = onBody("load");
  for (const [a, b] of [[support, load], [load, support]] as const) {
    const { staging, pose, numbers } = stateBodies({
      bodies: [
        { id: "support", rig, fixed: true },
        { id: "load", rig, place: { ...TRIAL_ORIGIN, position: { x: 2, y: 0, z: 0 } } },
      ],
      statements: [
        meetAt("touch", spanOf(atMoment("start"), atMoment("last")), a, b),
        wishFrame({ id: "centre", of: { type: "mass", bodies: ["load"] }, hold: { x: 2 } }),
      ],
    });
    const [centre] = acceptStaged(placeFramesIn({
      passes: bindPasses(), staging, pose, relations: [numbers.get("touch")!],
      frames: [staging.statements[numbers.get("centre")!]!.frames[1]!],
    }));
    near(centre!.at.position.x, 2, 1e-12, "centre of the load");
  }
});
