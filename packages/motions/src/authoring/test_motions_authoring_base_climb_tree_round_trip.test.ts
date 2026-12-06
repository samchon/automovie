import { AutoMovieArchetypeTree } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBaseClimbBranches,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * Pin the supporting branch across two consecutive prepared climbs.
 *
 * Scenarios:
 * 1. The ascent ends on two distinct placements on the lowest oak branch.
 *    Descent holds those plants while both grips move to the same branch,
 *    then ends on the floor.
 * 2. Different branches, a non-branch site on the oak, and a different tree
 *    refuse descent through the public course measurement.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the handoff, the floor outcome and three invalid support identities.
 * @evidence contracts/development/testing.md#behavioral-verification Places consecutive public base courses in one performance, reads the four displayed limb contacts at the descent's folded transfer, and tests changed branches of its actual descent entry with the public measurement.
 * @evidence contracts/development/testing.md#independent-expectations The fixture fixes the branch crown and grip axis in world space. The folded descent holds each displayed toe at its entry placement and meets the separate grip stations on the branch axis within the film contact tolerance.
 */
export async function test_motions_authoring_base_climb_tree_round_trip(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const tree: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "oak",
    AutoMovieArchetypeTree.create({
      kind: "whiteOak",
      dbh: 1,
      branches: 1,
      branchHeight: 1.4,
      branchDiameter: 0.18,
    }),
    { at: { x: 0, y: 0, z: 0.8 }, yaw: 180, fixed: true },
  );
  const subject: string = "climber";
  const down: IAutoMovieMotionHumanBaseClimbBranches = {
    type: "branches",
    tree: tree.subject,
    to: "ground",
  };
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "tree-round-trip",
    performers: [{
      subject,
      body,
      // The branch runs along -Z. Face across it from -X so the left foot
      // is out along the branch and the first grip is in front of the body.
      at: { x: -body.measure.hand - body.measure.footLength / 2, y: 0, z: 0 },
      yaw: 90,
      proficiency: { type: "level", level: "trained" },
    }],
    props: [tree, { ...tree, subject: "other-oak" }],
    composition: AutoMovieMotionHumanChain.subject(subject)
      .play({ name: "ascendTree", params: { ...down, to: 0 }, template: climb })
      .play({ name: "descendTree", params: down, template: climb }).node,
  });
  const [ascent, descent]: ReturnType<typeof take.segments> = take.segments(
    subject,
  );
  assert.ok(ascent && descent);
  const branch: IAutoMovieMotionHumanPreparedContact[] = terminalPlants(
    ascent.motion,
  );
  assert.deepEqual(
    branch.map(({ part }) => part).sort((a, b): number => a.localeCompare(b)),
    ["leftFoot", "rightFoot"],
  );
  for (const { support } of branch) {
    assert.ok(support.kind === "prop" && support.point !== undefined);
    assert.equal(support.subject, tree.subject);
    assert.equal(support.affordance, "branch0");
  }
  assert.notDeepEqual(branch[0]!.support, branch[1]!.support);
  for (const { part, support } of branch)
    assert.deepEqual(descent.context.entry.supports.find((plant) => plant.part === part)?.support, support);
  const bones: ReturnType<typeof body.poseResolution.resolveMap> =
    body.poseResolution.resolveMap(descent.context.entry.pose);
  const left: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.leftToes]!.worldPosition;
  const right: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.rightToes]!.worldPosition;
  for (const point of [left, right])
    assert.ok(
      Math.hypot(point.x, point.y - 1.49) <= AutoMovieEngineFilmTolerance.SELF,
      "each terminal toe bears on the branch crown",
    );
  assert.ok(left.z < right.z, "the left plant lies farther out on the branch");

  const transfer: number | undefined = descent.motion.events.find(
    ({ name }): boolean => name === "stand0Feet",
  )?.time;
  assert.ok(transfer !== undefined, "descent reaches its folded transfer");
  const share: number = transfer / descent.motion.end;
  const active: readonly IAutoMovieMotionHumanPreparedContact[] =
    descent.motion.contacts.filter(
      ({ start, end }): boolean => start <= share && share <= end,
    );
  const transferBones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    take.pose(subject)(descent.offset + transfer),
  );
  // The branch starts at z = 0.3 and runs toward -Z, 1.4 m above ground.
  // The left grip lies 0.45 m from the trunk face and the right lies 0.15 m out.
  for (const [side, entered, gripZ] of [
    ["left", left, -0.15],
    ["right", right, 0.15],
  ] as const) {
    const foot: IAutoMovieMotionHumanPreparedContact = branch.find(
      ({ part }): boolean => part === `${side}Foot`,
    )!;
    const placed: IAutoMovieMotionHumanPreparedContact | undefined = active.find(
      ({ part, kind }): boolean => part === `${side}Foot` && kind === "plant",
    );
    assert.deepEqual(placed?.support, foot.support);
    assert.ok(
      active.some(
        ({ part, kind, support }): boolean =>
          part === `${side}Hand` &&
          kind === "grip" &&
          support.kind === "prop" &&
          support.subject === tree.subject,
      ),
    );
    const toe: IAutoMovieVector3 =
      transferBones[AutoMovieEngineBoneIndex[`${side}Toes`]]!.worldPosition;
    const grip: IAutoMovieVector3 = AutoMovieMotionHumanObject.prepareGrip(
      body,
      { side },
    )(transferBones).position;
    const toeMiss: number = AutoMovieEngineVector3.distance(toe, entered);
    const gripMiss: number = AutoMovieEngineVector3.distance(grip, {
      x: 0,
      y: 1.4,
      z: gripZ,
    });
    assert.ok(
      toeMiss <= AutoMovieEngineFilmTolerance.SELF,
      `${side} toe misses its retained branch placement by ${toeMiss} m`,
    );
    assert.ok(
      gripMiss <= AutoMovieEngineFilmTolerance.SELF,
      `${side} grip misses its branch station by ${gripMiss} m`,
    );
  }

  const floor: IAutoMovieMotionHumanPreparedContact[] = terminalPlants(
    descent.motion,
  );
  assert.deepEqual(
    floor.map(({ part }) => part).sort((a, b): number => a.localeCompare(b)),
    ["leftFoot", "rightFoot"],
  );
  assert.ok(floor.every(({ support }) => support.kind === "ground"));
  assert.equal(descent.motion.ends?.kind, "standing");

  const context: IAutoMovieMotionHumanActionContext = descent.context;
  const changed: IAutoMovieMotionHumanEntryState["supports"] = context.entry.supports;
  function useOtherSite(
    part: IAutoMovieMotionHumanEntryState.ISupport,
    affordance: string,
  ): IAutoMovieMotionHumanEntryState.ISupport {
    return part.support.kind === "prop"
      ? { ...part, support: { ...part.support, affordance } }
      : part;
  }
  refuses(
    down,
    changed.map((part) =>
      part.part === "rightFoot" ? useOtherSite(part, "branch1") : part,
    ),
  );
  refuses(
    down,
    changed.map((part) => useOtherSite(part, "seat0")),
  );
  refuses({ ...down, tree: "other-oak" }, changed);

  /** Measure against the exact prepared entry with the specified support change. */
  function refuses(
    route: IAutoMovieMotionHumanBaseClimbBranches,
    supports: IAutoMovieMotionHumanEntryState["supports"],
  ): void {
    const measured = AutoMovieMotionHumanBase.measureClimb(
      { ...context, entry: { ...context.entry, supports } },
      { route },
    );
    assert.ok(!measured.success);
    assert.equal(measured.kind, "affordance");
    assert.equal(measured.axis, "route.to");
  }
}

/** Compose one fixed window around the public climb base. */
function climb(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBaseClimbBranches>,
): IAutoMovieMotionHumanPrepared {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "course", length: 8, fixed: true, event: false }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.climb(context, {
      route: context.params,
      phases,
      start: "start",
      end: "end",
    }),
    parts: [],
  });
}

/** Read the plants carried from the end of a prepared course. */
function terminalPlants(
  motion: IAutoMovieMotionHumanPrepared,
): IAutoMovieMotionHumanPreparedContact[] {
  return motion.contacts.filter(
    ({ kind, end }): boolean => kind === "plant" && end === 1,
  );
}
