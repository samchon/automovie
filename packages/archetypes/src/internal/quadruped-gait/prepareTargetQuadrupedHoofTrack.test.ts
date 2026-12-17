import { qclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { planArchetypeTrajectoryTimed } from "../trajectory/planArchetypeTrajectoryTimed";
import type { IQuadrupedHoofTrackStraightAnchor } from "./IQuadrupedHoofTrackStraightAnchor";
import type { IQuadrupedHoofTrackWorldAnchor } from "./IQuadrupedHoofTrackWorldAnchor";
import { prepareTargetQuadrupedHoofTrack } from "./prepareTargetQuadrupedHoofTrack";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

const IDENTITY: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("prepareTargetQuadrupedHoofTrack", (): void => {
  // A 1 m/s walk down 10 m: a state at a chosen progress.
  const plan = requireArchetypeFixture(planArchetypeTrajectoryTimed("horse", [
    { time: 0, x: 0, z: 0 },
    { time: 10, x: 0, z: 10 },
  ]));
  const at = (progress: number) => ({ ...plan.at(1), progress });
  // A hoof planted 0.2 m ahead of its hip, covering 0.6 m of travel, then the next one 1.5 m on.
  const planted: IQuadrupedHoofTrackStraightAnchor = { kind: "straight", local: 0.2, progress: 1, travel: 0.6 };
  const next: IQuadrupedHoofTrackStraightAnchor = { kind: "straight", local: 0.25, progress: 2.5, travel: 0.5 };

  test("holds a planted hoof still on the ground while the body travels over it", (): void => {
    const aim = requireArchetypeFixture(prepareTargetQuadrupedHoofTrack(planted, undefined, undefined));
    for (const moved of [0, 0.3, 0.6]) assert.ok(Math.abs(aim(at(1 + moved), 0).z - (0.5 - moved)) <= 1e-12, `${moved} m`);
  });

  test("lifts where the stance released it, lands where the next stance holds it, and swings in the body's frame between", (): void => {
    const aim = requireArchetypeFixture(prepareTargetQuadrupedHoofTrack(planted, next, undefined));
    // Lift-off, 0.6 m on: where the planted hoof's own aim has carried it, 0.5 - 0.6.
    assert.ok(Math.abs(aim(at(1.6), 0).z - -0.1) <= 1e-12);
    // Landing: the next stance's aim at its start, 0.25 + 0.5 / 2.
    assert.ok(Math.abs(aim(at(2.5), 1).z - 0.5) <= 1e-12);
    // Mid-swing the chord weight is whole: the body-frame line from -0.1 to 0.5, halfway.
    assert.ok(Math.abs(aim(at(2.05), 0.5).z - 0.2) <= 1e-12);
    // A weight of zero keeps the ground line, from 1.5 m to 3 m of progress, halfway, less the progress.
    assert.ok(Math.abs(aim(at(2.05), 0.5, 0).z - (2.25 - 2.05)) <= 1e-12);
  });

  test("the straight chord weights eased distance unless the swing supplies a clock weight", (): void => {
    const aim = requireArchetypeFixture(prepareTargetQuadrupedHoofTrack(planted, next, undefined));
    // Halfway in time but a quarter along the chord. The ground point
    // is 1.875 m, 0.175 m behind the body. The local point is 0.05 m.
    const state = at(2.05);
    const eased: number = -0.175 + 0.225 * (Math.SQRT2 - 0.5);
    assert.ok(Math.abs(aim(state, 0.25).z - eased) <= 1e-12);
    assert.ok(Math.abs(aim(state, 0.25, 1).z - 0.05) <= 1e-12);
  });

  test("retains the missing foothold's original finding at either end", (): void => {
    const refusal = createArchetypeError({
      kind: "parameter",
      archetype: "horse",
      axis: "footing",
      value: 3,
      feasible: null,
      reason: "no surface under the hoof",
      fix: "cover the path",
    });
    for (const result of [
      prepareTargetQuadrupedHoofTrack({ kind: "uncovered", errors: [refusal] }, next, undefined),
      prepareTargetQuadrupedHoofTrack(planted, { kind: "uncovered", errors: [refusal] }, undefined),
    ]) {
      assert.equal(result.success, false);
      assert.equal(result.value, null);
      assert.deepEqual(result.errors, [refusal]);
    }
  });

  test("aims a world foothold through the body's placement, with no surface on level ground", (): void => {
    const foothold: IQuadrupedHoofTrackWorldAnchor = {
      kind: "world",
      point: { x: 0.3, y: 0, z: 2.4 },
      rotation: IDENTITY.rotation,
      landed: IDENTITY,
      released: IDENTITY,
      ground: undefined,
    };
    const aim = requireArchetypeFixture(prepareTargetQuadrupedHoofTrack(foothold, undefined, undefined));
    const state = { ...at(2), placement: { ...IDENTITY, translation: { x: 0, y: 0, z: 2 } } };
    const local = aim(state, 0);
    assert.ok(Math.abs((local.x ?? Number.NaN) - 0.3) <= 1e-12 && Math.abs(local.z - 0.4) <= 1e-12);
    assert.equal(local.surface, undefined);
    assert.ok(local.orientation !== undefined && qclose(local.orientation, IDENTITY.rotation, 1e-12));
  });

  // Work-count guard after Jolt's closest-hit collector tests: the planted
  // hoof needs no terrain query, a swinging hoof exactly one surface query per
  // sample, and neither aim lands a hoof again after its anchor was prepared.
  test("queries the surface once per swing sample, never for a planted hoof, and never lands again", (): void => {
    const UP_NORMAL: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const TILT: IAutoMovieVector3 = { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 };
    const ground = (z: number): AutoMovieArchetypeQuadrupedFooting.ILanding => ({
      surface: "floor",
      point: { x: 0, y: 0, z },
      normal: UP_NORMAL,
      rotation: IDENTITY.rotation,
      depth: 0,
    });
    const anchor = (z: number): IQuadrupedHoofTrackWorldAnchor => ({
      kind: "world",
      point: { x: 0, y: 0, z },
      rotation: IDENTITY.rotation,
      landed: IDENTITY,
      released: IDENTITY,
      ground: ground(z),
    });
    const queries = { surface: 0, landing: 0 };
    /** A flat floor, with a 0.3 m tilted crest from 0.8 m to 1.2 m when asked. */
    const footing = (crest: boolean): AutoMovieArchetypeQuadrupedFooting.IPlan => ({
      swingLift: 0,
      poles: [],
      surfaceAt: (point: IAutoMovieVector3): AutoMovieArchetypeQuadrupedFooting.ISurface | undefined => {
        ++queries.surface;
        return crest && point.z >= 0.8 && point.z <= 1.2
          ? { point: { x: point.x, y: 0.3, z: point.z }, normal: TILT }
          : undefined;
      },
      landing: (point: IAutoMovieVector3): ReturnType<AutoMovieArchetypeQuadrupedFooting.IPlan["landing"]> => {
        ++queries.landing;
        return { success: true, value: ground(point.z) };
      },
      verify: (): ReturnType<AutoMovieArchetypeQuadrupedFooting.IPlan["verify"]> => ({ success: true, value: null }),
    });
    const crested = footing(true);
    const flat = footing(false);
    const aims = [
      { crest: true, swing: requireArchetypeFixture(prepareTargetQuadrupedHoofTrack(anchor(0), anchor(2), crested)) },
      { crest: false, swing: requireArchetypeFixture(prepareTargetQuadrupedHoofTrack(anchor(0), anchor(2), flat)) },
    ];
    const planted = requireArchetypeFixture(prepareTargetQuadrupedHoofTrack(anchor(0), undefined, crested));
    assert.deepEqual(queries, { surface: 0, landing: 0 });

    const state = { ...at(1), placement: IDENTITY };
    const amounts: readonly number[] = [0.5, 0, 1, 0.45, 0.6, 0.25, 0.75];
    let swings: number = 0;
    for (const amount of [...amounts, ...[...amounts].reverse(), 0.6, 0, 0.5])
      for (const { crest, swing } of amount < 0.5 ? aims : [...aims].reverse()) {
        const before: number = queries.surface;
        const still = planted(state, amount);
        assert.equal(queries.surface, before);
        assert.ok(still.surface !== undefined && Math.hypot(still.surface.point.x, still.surface.point.y, still.surface.point.z) <= 1e-12);
        assert.ok(Math.abs(still.z) <= 1e-12);

        const aim = swing(state, amount);
        ++swings;
        assert.equal(queries.surface, before + 1);
        // On the identity body the chord runs straight from 0 to 2 m.
        const z: number = 2 * amount;
        const raised: boolean = crest && z >= 0.8 && z <= 1.2;
        assert.ok(Math.abs((aim.x ?? Number.NaN) - 0) <= 1e-12 && Math.abs(aim.z - z) <= 1e-12, `${amount}`);
        assert.ok(aim.surface !== undefined, `${amount}`);
        assert.ok(Math.abs(aim.surface.point.y - (raised ? 0.3 : 0)) <= 1e-12, `${amount}`);
        const normal: IAutoMovieVector3 = raised ? TILT : UP_NORMAL;
        assert.ok(Math.hypot(aim.surface.normal.x - normal.x, aim.surface.normal.y - normal.y, aim.surface.normal.z - normal.z) <= 1e-12, `${amount}`);
        assert.ok(aim.orientation !== undefined && qclose(aim.orientation, IDENTITY.rotation, 1e-12));
      }
    assert.deepEqual(queries, { surface: swings, landing: 0 });
  });
});
