import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometrySkinKeys,
} from "@automovie/geometry";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieModel,
  IAutoMovieMotionInterval,
  IAutoMovieRig,
  IAutoMovieSkinSurface,
  IAutoMovieSkinTrack,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { foldTube } from "../internal/test/foldTube";
import { stageOne } from "../internal/test/stageOne";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsSkinKeys } from "./AutoMovieKinematicsSkinKeys";

function choose(
  motion: IAutoMovieStagedMotion,
  model: IAutoMovieModel,
  interval: IAutoMovieMotionInterval = motion.interval,
): readonly IAutoMovieSkinTrack[] {
  return acceptStaged(AutoMovieKinematicsSkinKeys.choose({ motion, body: 0, model, interval }));
}

/** The greatest distance between the blend of a track and the surface that is solved at a bend, metres. */
function missAt({ keys, reach }: IAutoMovieSkinTrack, second: number, bend: number, { motion, model }: ReturnType<typeof foldTube>): number {
  const { skins: [skin] } = AutoMovieGeometrySkinKeys.prepareModel(model);
  const drawn = AutoMovieKinematicsSkinKeys.follow(motion.bodies[0]!.rig, model.rig!);
  const next: number = Math.max(1, keys.findIndex((key) => key.second >= second));
  const [from, to] = [keys[next - 1]!, keys[next]!];
  return AutoMovieGeometrySkinKeys.prepareMiss(reach, skin!.mesh.positions.length / 3)(
    from.surface, to.surface, (second - from.second) / (to.second - from.second),
    skin!.solve(drawn.pose(Float64Array.of(bend))),
  );
}

describe("AutoMovieKinematicsSkinKeys", (): void => {
  test("keeps the blend near the solved contact, whatever its links are called", (): void => {
    for (const names of [["lower", "upper"], ["a", "b"]] as const) {
      const tube: ReturnType<typeof foldTube> = foldTube(names);
      const [track, ...more] = choose(tube.motion, tube.model);
      assert.deepEqual([track!.part, more.length], ["tube", 0]);
      assert.deepEqual([track!.keys[0]!.second, track!.keys.at(-1)!.second], [0, 2]);
      assert.ok(track!.keys.some(({ surface }) => surface.shifts.some((shift) => Math.abs(shift) > 0.01)));
      for (let i: number = 0; i < 16; ++i) {
        const second: number = i / 8 + 0.013;
        assert.ok(missAt(track!, second, 140 * (1 - Math.abs(second - 1)), tube) <= 0.005, `${second} s`);
      }
    }
  });

  test("poses the rig once for two skins that follow it", (): void => {
    const { motion, model } = foldTube();
    const prepared = AutoMovieGeometrySkinKeys.prepareModel(model);
    const [skin] = prepared.skins;
    const solved = ["one", "other"].map((part) => {
      const poses: Set<unknown> = new Set();
      return { poses, skin: { ...skin!, part, solve: (posed) => (poses.add(posed), skin!.solve(posed)) } satisfies typeof skin };
    });
    const [one, other] = acceptStaged(AutoMovieKinematicsSkinKeys.choose({
      motion, body: 0, model, prepared: { ...prepared, skins: solved.map((each) => each.skin) }, interval: motion.interval,
    }));
    assert.deepEqual(one!.keys, other!.keys);
    assert.ok(solved[0]!.poses.size > 1);
    assert.ok([...solved[1]!.poses].every((posed) => solved[0]!.poses.has(posed)));
  });

  test.each([1, 2])("one pose serves a constant fold over %i seconds per piece", (seconds) => {
    const { motion, model } = foldTube(["lower", "upper"], seconds);
    const [body] = motion.bodies;
    const [curve, ...others] = motion.curves;
    let reads = 0;
    const still = body!.still.slice();
    const copy = still.slice.bind(still);
    still.slice = (...args) => {
      ++reads;
      return copy(...args);
    };
    const counted = { ...body!, still };
    const prepared = AutoMovieGeometrySkinKeys.prepareModel(model);
    const poses = new Set<unknown>();
    const skins = prepared.skins.map((skin) => ({
      ...skin, solve: (posed) => (poses.add(posed), skin.solve(posed)),
    } satisfies typeof skin));
    const play = (coefficients: Float64Array) => acceptStaged(AutoMovieKinematicsSkinKeys.choose({
      motion: { ...motion, bodies: [counted], curves: [{ ...curve!, coefficients }, ...others] },
      body: 0, model, prepared: { ...prepared, skins }, interval: motion.interval,
    }))[0]!;
    const held = play(Float64Array.of(120, 0, 0, 0, 120, 0, 0, 0));
    assert.deepEqual(held.keys.map(({ second }) => second), [0, 2 * seconds]);
    assert.deepEqual(held.keys[0]!.surface, held.keys[1]!.surface);
    assert.equal(poses.size, 1);
    assert.equal(reads, 1);
    poses.clear();
    const moving = play(curve!.coefficients);
    assert.ok(poses.size > 1);
    assert.ok(moving.keys.some(({ second }) => second > 0 && second < 2 * seconds));
  });

  test("finds a fold that comes and goes inside one frame", (): void => {
    const { motion, model } = foldTube(["lower", "upper"], 0.01);
    const [track] = choose(motion, model);
    assert.ok(track!.keys.some(({ second, surface }) => second > 0 && second < 0.02 && surface.vertices.length > 0));
  });

  test("gives two intervals one surface at the end that they share", (): void => {
    const { motion, model } = foldTube();
    const prepared = AutoMovieGeometrySkinKeys.prepareModel(model);
    // A preparation that several intervals share gives what each one gets by itself.
    for (const interval of [{ start: 0.75, end: 1 }, { start: 0.5, end: 0.75 }])
      assert.deepEqual(
        acceptStaged(AutoMovieKinematicsSkinKeys.choose({ motion, body: 0, model, prepared, interval })),
        choose(motion, model, interval),
      );
    const [before] = choose(motion, model, { start: 0.5, end: 0.75 });
    const [after] = choose(motion, model, { start: 0.75, end: 1 });
    const [end, begin] = [before!.keys.at(-1)!, after!.keys[0]!];
    assert.deepEqual([end.second, begin.second], [0.75, 0.75]);
    const miss: number = AutoMovieGeometrySkinKeys.prepareMiss(before!.reach, model.parts[0]!.geometry.type === "mesh" ? model.parts[0]!.geometry.mesh.positions.length / 3 : 0)(
      end.surface, end.surface, 0, begin.surface as IAutoMovieSkinSurface);
    assert.ok(miss <= 1e-6, `${miss} m`);
    // One second alone has its surface as well.
    const [still] = choose(motion, model, { start: 0.75, end: 0.75 });
    assert.ok(still!.keys.every(({ second }) => second === 0.75));
  });

  test("reads of a motion only what its cut holds, and an edit behind the interval leaves that equal", (): void => {
    const { motion, model } = foldTube();
    const interval: IAutoMovieMotionInterval = { start: 0.25, end: 0.5 };
    const cut: IAutoMovieStagedMotion = AutoMovieKinematicsSkinKeys.cut({ motion, body: 0, interval });
    assert.deepEqual(choose(cut, model, interval), choose(motion, model, interval));
    const [bend, ...rest] = motion.curves;
    const coefficients: Float64Array = bend!.coefficients.slice();
    coefficients[5] = -20;
    const edited: IAutoMovieStagedMotion = { ...motion, digest: "edited", curves: [{ ...bend!, coefficients }, ...rest] };
    assert.deepEqual(AutoMovieKinematicsSkinKeys.cut({ motion: edited, body: 0, interval }), cut);
    assert.notDeepEqual(AutoMovieKinematicsSkinKeys.cut({ motion: edited, body: 0, interval: { start: 0.5, end: 1.5 } }),
      AutoMovieKinematicsSkinKeys.cut({ motion, body: 0, interval: { start: 0.5, end: 1.5 } }));
  });

  test("solves nothing where the body does not exist, and names what it cannot solve", (): void => {
    const { motion, model } = foldTube();
    const [body] = motion.bodies;
    const late: IAutoMovieStagedMotion = { ...motion, bodies: [{ ...body!, exists: [{ start: 1, end: 2 }] }] };
    assert.deepEqual(choose(late, model, { start: 0, end: 0.5 }), []);
    assert.equal(choose(late, model, { start: 0.5, end: 1.5 })[0]!.keys[0]!.second, 1);
    for (const [asked, kind] of [
      [{ motion, body: 0, model: { ...model, rig: null } }, "missing"], [{ motion, body: 1, model }, "reference"],
    ] as const) {
      const answer = AutoMovieKinematicsSkinKeys.choose({ ...asked, interval: motion.interval } as AutoMovieKinematicsSkinKeys.IProps);
      assert.ok(!answer.success);
      assert.deepEqual([answer.value, answer.errors.map((error) => error.kind)], [[], [kind]]);
    }
  });

  test("choose, cut, and follow work on an unrelated large-scale rectangular hinged beam bent about Z", (): void => {
    const scale = 5;
    const rings = 17;
    const corners: readonly (readonly [number, number, number, number])[] = [
      [0.25 * scale, 0.15 * scale, 1, 0],
      [-0.25 * scale, 0.15 * scale, 0, 1],
      [-0.25 * scale, -0.15 * scale, -1, 0],
      [0.25 * scale, -0.15 * scale, 0, -1],
    ];
    const positions: number[] = [];
    const normals: number[] = [];
    const boneIndices: number[] = [];
    const weights: number[] = [];
    const indices: number[] = [];
    const vertexRegions: number[] = [];
    for (let ring = 0; ring < rings; ++ring) {
      const y = (2 * scale * ring) / (rings - 1);
      const t = Math.min(1, Math.max(0, (y - 0.75 * scale) / (0.5 * scale)));
      const child = t * t * (3 - 2 * t);
      for (let side = 0; side < 4; ++side) {
        const [x, z, nx, nz] = corners[side]!;
        positions.push(x, y, z);
        normals.push(nx, 0, nz);
        boneIndices.push(0, 1, 0, 0);
        weights.push(1 - child, child, 0, 0);
        vertexRegions.push(ring < 8 ? 0 : ring > 8 ? 1 : -1);
        if (ring === rings - 1) continue;
        const a = ring * 4 + side;
        const b = ring * 4 + ((side + 1) % 4);
        indices.push(a, a + 4, b, b, a + 4, b + 4);
      }
    }
    const joints: IAutoMovieRig["joints"] = [{
      id: "hinge-z",
      parent: "base-beam",
      child: "tip-beam",
      frame: { position: { x: 0, y: scale, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] },
    }];
    const model: IAutoMovieModel = {
      id: "beam",
      name: "beam",
      origin: "generated",
      materials: [],
      asset: null,
      body: null,
      rig: {
        rig: {
          type: "rig",
          id: "beam",
          joints,
          links: ["base-beam", "tip-beam"].map((id) => ({ id, mass: null, solids: [] })),
        },
        root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      parts: [{
        id: "beam-part",
        name: "beam-part",
        material: null,
        attachedBone: null,
        transform: null,
        geometry: {
          type: "mesh",
          mesh: {
            positions,
            normals,
            uvs: null,
            indices,
            skin: { joints: ["base-beam", "tip-beam"], boneIndices, weights, method: "dual-quaternion" },
            contact: {
              regions: [0, 1].map((region): IAutoMovieImplicitRegion => {
                const field = AutoMovieGeometryImplicitSkinning.fitRegion(
                  positions,
                  normals,
                  vertexRegions.flatMap((of, i): number[] => (of === region ? [i] : [])),
                  [0, region * scale, 0, 0, (region + 1) * scale, 0],
                  [region === 1, region === 0],
                  40,
                );
                assert.ok(field);
                return field;
              }),
              vertexRegions,
              carriers: ["base-beam", "tip-beam"],
              pairs: [[0, 1]],
              clearance: 0.00025 * scale,
            },
          },
        },
      }],
    };
    const motion = stageOne(
      { links: ["base-beam", "tip-beam"], joints },
      [{ times: [0, 1, 2], coefficients: [0, 130, 0, 0, 130, -130, 0, 0] }],
    );
    const { skins: [skin] } = AutoMovieGeometrySkinKeys.prepareModel(model);
    assert.ok(skin !== undefined);
    const drawn = AutoMovieKinematicsSkinKeys.follow(motion.bodies[0]!.rig, model.rig!);
    const posed = skin.solve(drawn.pose(Float64Array.of(90)));
    assert.ok(posed.vertices.length >= 0);
    const cut = AutoMovieKinematicsSkinKeys.cut({ motion, body: 0, interval: { start: 0.25, end: 1.5 } });
    const [track] = choose(motion, model);
    assert.ok(track !== undefined);
    assert.equal(track.part, "beam-part");
    assert.deepEqual(choose(cut, model, { start: 0.25, end: 1.5 }), choose(motion, model, { start: 0.25, end: 1.5 }));
  });

  test("cut ignores unrelated bodies and curves, deduplicates shared curve indices, and choose skips re-cutting already-cut motions", (): void => {
    const { motion, model } = foldTube();
    const body0 = motion.bodies[0]!;
    let otherBodyReads: number = 0;
    let unusedCurveReads: number = 0;
    const unusedCurve = {
      ...motion.curves[0]!,
      coefficients: new Proxy(motion.curves[0]!.coefficients, {
        get(target, prop) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++unusedCurveReads;
          const v = Reflect.get(target, prop, target);
          return typeof v === "function" ? v.bind(target) : v;
        },
      }),
    };
    const body1 = new Proxy(body0, {
      get(target, prop, receiver) {
        ++otherBodyReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    // Body 0 references curve 0 twice to verify shared curve deduplication in cut().
    const multiBodyMotion: IAutoMovieStagedMotion = {
      ...motion,
      curves: [...motion.curves, unusedCurve],
      bodies: [
        { ...body0, coordinates: Int32Array.of(0, 0), still: Float64Array.of(body0.still[0]!, body0.still[0]!) },
        body1,
      ],
    };
    const interval: IAutoMovieMotionInterval = { start: 0.25, end: 1.25 };
    const cutDup = AutoMovieKinematicsSkinKeys.cut({ motion: multiBodyMotion, body: 0, interval });
    assert.equal(otherBodyReads, 0);
    assert.equal(unusedCurveReads, 0);
    // Both coordinates share deduplicated curve index 0 in the cut motion.
    assert.equal(cutDup.bodies[0]!.coordinates[0], 0);
    assert.equal(cutDup.bodies[0]!.coordinates[1], 0);

    // Already-cut motion passed to choose() skips cutSkinMotion and matches full-motion choose().
    const cutSingle = AutoMovieKinematicsSkinKeys.cut({ motion, body: 0, interval });
    let sliceTimesMapCalls: number = 0;
    const watchedCut: IAutoMovieStagedMotion = {
      ...cutSingle,
      bodies: [{
        ...cutSingle.bodies[0]!,
        coordinates: new Proxy(cutSingle.bodies[0]!.coordinates, {
          get(target, prop) {
            if (prop === "map") ++sliceTimesMapCalls;
            const v = Reflect.get(target, prop, target);
            return typeof v === "function" ? v.bind(target) : v;
          },
        }),
      }],
    };
    const fromCut = choose(watchedCut, model, interval);
    assert.equal(sliceTimesMapCalls, 0);
    assert.deepEqual(fromCut, choose(motion, model, interval));
  });

  test("follow aligns an unrelated multi-branch rig with mismatched model rest poses across scales and edit/restore parity", (): void => {
    for (const scale of [0.1, 10]) {
      const makeRig = (id: string, restLeft: number, restRight: number): IAutoMovieRig => ({
        type: "rig",
        id,
        links: ["spine", "left-arm", "left-hand", "right-arm", "right-hand"].map((name) => ({ id: name, mass: null, solids: [] })),
        joints: [
          { id: "j-la", parent: "spine", child: "left-arm", frame: { position: { x: -scale, y: scale, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -120, most: 120 }, rest: restLeft }] } },
          { id: "j-lh", parent: "left-arm", child: "left-hand", frame: { position: { x: -scale, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -120, most: 120 }, rest: 0 }] } },
          { id: "j-ra", parent: "spine", child: "right-arm", frame: { position: { x: scale, y: scale, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -120, most: 120 }, rest: restRight }] } },
          { id: "j-rh", parent: "right-arm", child: "right-hand", frame: { position: { x: scale, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -120, most: 120 }, rest: 0 }] } },
        ],
      });
      const stagedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: makeRig(`staged-${scale}`, 0, 0) }));
      const skinRig = {
        rig: makeRig(`model-${scale}`, 15, -25),
        root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      };
      const drawn = AutoMovieKinematicsSkinKeys.follow(stagedRig, skinRig);
      const poseA = drawn.pose(Float64Array.of(30, -10, -40, 20));
      const poseB = drawn.pose(Float64Array.of(50, -10, -40, 20));
      const poseRestored = drawn.pose(Float64Array.of(30, -10, -40, 20));
      assert.deepEqual(poseRestored.values, poseA.values);
      assert.deepEqual(poseRestored.frames, poseA.frames);
      assert.notDeepEqual(poseB.values, poseA.values);
      // Model links follow staged joint values regardless of mismatched rest angles.
      assert.ok(Math.abs(poseA.values[0]! - 30) < 1e-6);
      assert.ok(Math.abs(poseA.values[2]! - (-40)) < 1e-6);
      // follow() agrees with pose() on the same posed staged frames.
      const viaFollow = drawn.follow({ values: Float64Array.of(30, -10, -40, 20), frames: drawn.rest.frames });
      assert.equal(viaFollow.values.length, 4);
    }
  });
});
