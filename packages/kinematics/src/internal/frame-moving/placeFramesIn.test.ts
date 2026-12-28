import type { IAutoMovieResolvedFrame, IAutoMovieResolvedPieces, IAutoMovieResolvedPose, IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { BALL_AND_SLIDE_RIG } from "../test/BALL_AND_SLIDE_RIG";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { refuseStaged } from "../test/refuseStaged";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { wishFrame } from "../test/wishFrame";
import { frameMotion } from "./frameMotion";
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

test.each([4, 8])("a common mass skips %i unrelated frames and relation endpoints", (count) => {
  const rig = createBlockRig({ id: "box", half: { x: 1, y: 1, z: 1 }, mass: 2, sites: [] });
  const beside = Array.from({ length: count }, (_, i) => `aside${i}`);
  const { staging, pose, numbers } = stateBodies({
    bodies: ["first", "load", ...beside].map((id, x) => ({
      id, rig, place: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } },
    })),
    statements: [
      meetAt("carry", spanOf(atMoment("start")), onBody("first"), onBody("load"), { lead: 1 }),
      meetAt("apart", spanOf(atMoment("start")), onBody("aside0"), onBody("aside1"), { lead: 1 }),
      wishFrame({ id: "centre", of: { type: "mass", bodies: ["first"] }, hold: { x: 0.5 } }),
      ...beside.slice(2).map((id) => wishFrame({ id: `root${id}`, of: onBody(id), hold: { x: 0 } })),
    ],
  });
  const passes = bindPasses();
  const swept: number[] = [];
  const weighed: number[] = [];
  const frames = ["centre", ...beside.slice(2).map((id) => `root${id}`)]
    .map((id) => staging.statements[numbers.get(id)!]!.frames[1]!);
  const placed = acceptStaged(placeFramesIn({
    staging, pose, frames, relations: [numbers.get("apart")!, numbers.get("carry")!],
    passes: {
      ...passes,
      sweepTree: (props) => {
        swept.push(props.pose.body);
        if (props.want.mass) weighed.push(props.pose.body);
        return passes.sweepTree(props);
      },
    },
  }));
  near(placed[0]!.at.position.x, 0.5, 1e-12, "shared centre");
  assert.deepEqual(placed.slice(1).map(({ at }) => at.position.x), beside.slice(2).map((_, i) => i + 4));
  assert.deepEqual(weighed, [0, 1]);
  assert.deepEqual(swept, [0, 1, ...beside.slice(2).map((_, i) => i + 4)]);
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

test("a root requested beside a carried mass leaves the full child motion in the centre", (): void => {
  const box = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const load: IAutoMovieRig = {
    ...box, id: "slide",
    links: [...box.links, { id: "tip", mass: box.links[0]!.mass, solids: [] }],
    joints: [{
      id: "rail", parent: "boxBody", child: "tip", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, rest: 0, range: null }] },
    }],
  };
  withTimed({
    ...TRIAL_SETTING, id: "carries", end: atMoment("end"),
    bodies: [placeBody("lift", box), placeBody("load", load)],
    statements: [
      momentAt("start", 0), momentAt("half", 0.5), momentAt("end", 1),
      meetAt("carry", spanOf(atMoment("half")), onBody("lift"), onBody("load"), { lead: 1 }),
      wishFrame({ id: "centre", of: { type: "mass", bodies: ["lift"] }, hold: { x: 0 } }),
      wishFrame({ id: "both", of: { type: "mass", bodies: ["lift", "load"] }, hold: { x: 0 } }),
      wishFrame({ id: "root", of: onBody("load"), hold: { x: 0 } }),
    ],
  }, (timed) => {
    const interval = { start: 0, end: 1 };
    const slide = lineCurve("scalar", 0, 1, [0], [0.3]);
    let reads = 0;
    const pieces: IAutoMovieResolvedPieces[] = [0, 1].map((body) => ({
      body, interval, holder: -1, place: standCurve("place", [0, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      coordinates: body ? [{ ...slide, get coefficients() { ++reads; return slide.coefficients; } }] : [],
      still: new Float64Array(body),
    }));
    const [centre, both, root] = [4, 5, 6].map((i) => timed.staging.statements[i]!.frames[1]!);
    const single = acceptStaged(frameMotion(timed, pieces, [root!], 1, "left"));
    assert.equal(single[0]!.at.position.x, 0);
    assert.equal(reads, 0);
    const before = acceptStaged(frameMotion(timed, pieces, [root!, centre!], 0.25, "left"));
    assert.equal(before[1]!.at.position.x, 0);
    assert.equal(reads, 0, "the load is not yet carried and its root needs no joint");
    for (const second of [0.25, 0.75, 1]) {
      for (const mass of [centre!, both!]) for (const frames of [[mass], [root!, mass], [mass, root!]]) {
        const placed = acceptStaged(frameMotion(timed, pieces, frames, second, "left"));
        const here = placed[frames.indexOf(mass)]!;
        const speed = second >= 0.5 || mass === both ? 0.1 : 0;
        near(here.at.position.x, speed * second, 1e-12, "three equal masses");
        near(here.velocity.linear.x, speed, 1e-12, "one of them slides");
      }
    }
    assert.ok(reads > 0);
  });
});

test("a mass assumption survives successful placement and a later missing body", (): void => {
  const rig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] });
  const { staging, pose, numbers } = stateBodies({
    bodies: [{ id: "first", rig }, { id: "last", rig }],
    statements: [
      wishFrame({ id: "centre", of: { type: "mass", bodies: ["first"] }, hold: { x: 0 } }),
      wishFrame({ id: "other", of: onBody("last"), hold: { x: 0 } }),
    ],
  });
  const frames = ["centre", "other"].map((id) => staging.statements[numbers.get(id)!]!.frames[1]!);
  const present = placeFramesIn({ passes: bindPasses(), staging, pose, relations: [], frames });
  assert.ok(present.success);
  assert.deepEqual(present.warnings?.map(({ segments }) => segments), [["links", 0, "mass"]]);
  for (const count of [1, 2]) {
    const answer = placeFramesIn({
      passes: bindPasses(), staging, pose: { bodies: pose.bodies.slice(0, 1) },
      relations: [], frames: frames.slice(0, count),
    });
    assert.equal(answer.success, count === 1);
    assert.deepEqual(answer.warnings?.map(({ segments }) => segments), [["links", 0, "mass"]]);
  }
});
