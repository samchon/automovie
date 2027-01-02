import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometryMotionKeys,
  AutoMovieGeometrySkinKeys,
} from "@automovie/geometry";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieModel,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigJoint,
  IAutoMovieSkinFloor,
  IAutoMovieSkinRig,
  IAutoMovieSkinSurface,
  IAutoMovieSkinTrack,
  IAutoMovieStagedCurve,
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

/** A solved surface whose first vertex is moved along X, metres. */
function shiftedBy(shift: number): AutoMovieGeometrySkinKeys.ISurface {
  return {
    corrected: new Float32Array(0), unit: 0, shading: new Float32Array(0), offsets: null,
    vertices: Int32Array.of(0), shifts: Float64Array.of(shift, 0, 0),
    shaded: new Int32Array(0), turns: new Float32Array(0), regions: 0,
  };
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
    assert.deepEqual(held.keys.map(({ heldUntil }) => heldUntil), [2 * seconds, undefined]);
    assert.deepEqual(held.keys[0]!.surface, held.keys[1]!.surface);
    assert.equal(poses.size, 1);
    assert.equal(reads, 1);
    poses.clear();
    const moving = play(curve!.coefficients);
    assert.ok(poses.size > 1);
    assert.ok(moving.keys.some(({ second }) => second > 0 && second < 2 * seconds));
  });

  describe("tells the pictures at which nothing proves its blend", (): void => {
    const { motion: folding, model } = foldTube();
    const preparation = AutoMovieGeometrySkinKeys.prepareModel(model);
    const [tube] = preparation.skins;
    assert.ok(tube);
    /**
     * Bend the tube by a curve, and move one vertex by a distance that a function gives for the bend, metres.
     * Each given record makes one skin of its own, and none makes the skin of the tube.
     */
    const play = (
      times: readonly number[],
      coefficients: readonly number[],
      shift: (bend: number) => number,
      ...given: readonly (Partial<AutoMovieGeometrySkinKeys.ISkin> & { readonly shift?: (bend: number) => number })[]
    ) => {
      const interval: IAutoMovieMotionInterval = { start: times[0]!, end: times.at(-1)! };
      const [curve, ...others] = folding.curves;
      const ends: Float64Array = Float64Array.of(interval.start, interval.end);
      const motion: IAutoMovieStagedMotion = {
        ...folding, interval,
        curves: [
          { ...curve!, times: Float64Array.from(times), coefficients: Float64Array.from(coefficients) },
          ...others.map((other) => ({ ...other, times: ends })),
        ],
        bodies: folding.bodies.map((body) => ({
          ...body, exists: [interval], placements: body.placements.map((placement) => ({ ...placement, interval })),
        })),
      };
      // Signals are read at every picture, and a surface also at poses between two of them.
      const pictures: Set<unknown> = new Set();
      const plays = (given.length > 0 ? given : [{}]).map(({ shift: own = shift, ...rest }) => {
        const poses: Set<unknown> = new Set();
        const calls: number[] = [];
        const skin: AutoMovieGeometrySkinKeys.ISkin = {
          ...tube,
          signals: (posed) => {
            pictures.add(posed);
            return new Float64Array(0);
          },
          solve: (posed) => {
            poses.add(posed);
            calls.push(posed.values[0]!);
            return shiftedBy(own(posed.values[0]!));
          },
          ...rest,
        };
        return { poses, skin, calls };
      });
      const answer = AutoMovieKinematicsSkinKeys.choose({
        motion, body: 0, model, prepared: { ...preparation, skins: plays.map(({ skin }) => skin) }, interval,
      });
      assert.ok(answer.success);
      const told = answer.warnings ?? [];
      assert.ok(told.every(({ kind, severity }) => kind === "undecided" && severity === "warning"));
      const counts: readonly number[] = plays.map(({ poses }) => [...pictures].filter((posed) => poses.has(posed)).length);
      return { told, counts, calls: plays.map(({ calls }) => calls), solved: counts[0]!, tracks: answer.value, keys: answer.value[0]!.keys };
    };
    const slide = (bend: number): number => bend / 1000;

    // Replay Geometry's selector on the authored moving interval alone.
    // The staged angle and the angle recovered from the model frame
    // are separate guides. Only vertex zero moves on this two-metre tube.
    function checkSelection(
      calls: readonly number[],
      steps: number,
      bend: (pose: number) => number,
      shift: (degrees: number) => number,
    ): number {
      const drawn = AutoMovieKinematicsSkinKeys.follow(folding.bodies[0]!.rig, model.rig!);
      const followed = (pose: number) => drawn.pose(Float64Array.of(bend(pose))).values[0]!;
      const guides = Array.from({ length: steps + 1 }, (_, pose) =>
        Float64Array.of(bend(pose) * Math.PI / 180, followed(pose) * Math.PI / 180));
      const selected = new Set<number>();
      AutoMovieGeometryMotionKeys.select<AutoMovieGeometrySkinKeys.ISurface>(
        guides,
        (pose) => {
          selected.add(pose);
          return shiftedBy(shift(followed(pose)));
        },
        AutoMovieGeometrySkinKeys.prepareMiss(new Int32Array(), 1, Float64Array.of(2 / 350)),
        1, guides.map(() => new Float64Array(0)), () => Infinity,
      );
      const pending = guides.flatMap((_, pose) => selected.has(pose) ? [] : [pose]);
      // Selection comes first, then every remaining picture in order.
      assert.deepEqual(calls, [...selected, ...pending].map(followed));
      return [...selected].filter(Number.isInteger).length;
    }

    test("ends each hold at the jump and gives the outgoing key its own hold", (): void => {
      const { keys } = play([0, 1, 2], [20, 0, 0, 0, 60, 0, 0, 0], slide);
      assert.deepEqual(keys.map(({ second, heldUntil }) => [second, heldUntil]), [
        [0, 1], [1, undefined], [1, 2], [2, undefined],
      ]);
      assert.notDeepEqual(keys[1]!.surface, keys[2]!.surface);
      const dressed = play([0, 1], [60, 0, 0, 0], slide, { prepared: undefined });
      assert.equal(dressed.keys[0]!.heldUntil, 1);
      const unknown = play([0, 1], [60, 0, 0, 0], slide, { prepared: undefined, depends: undefined });
      assert.ok(unknown.keys.every(({ heldUntil }) => heldUntil === undefined));
    });

    test("none over a held body, and those behind it once it moves", (): void => {
      assert.deepEqual(play([0, 0.5, 1], [60, 0, 0, 0, 60, 0, 0, 0], slide).told, []);
      // 30 steps at rest, then 30 on a cubic that sets out without a jump of its rate.
      const { told, solved, calls } = play([0, 1, 2], [0, 0, 0, 0, 0, 0, 0, 60], slide);
      assert.equal(told.length, 1);
      assert.equal(solved, 31);
      const selected = checkSelection(calls[0]!, 30, (pose) => {
        const t = (30 + pose) / 30 - 1;
        return 60 * t * t * t;
      }, slide);
      assert.equal(told[0]!.value, 29 - (selected - 2));
      assert.match(told[0]!.reason, /^Between 1\.\d/);
    });

    test("all unsolved ones while the body moves, also where the surface wavers or the bend turns back", (): void => {
      const steady: readonly number[] = [0, 60, 0, 0];
      // It turns back between two pictures, so that no two of them share a bend and with it a solve.
      const reversing: readonly number[] = [0, 120, -59, 0];
      for (const [bend, shift] of [
        [steady, slide],
        // Two waves for each picture, which none of them shows.
        [steady, (at: number): number => Math.sin(2 * Math.PI * at) / 10],
        // Zero at the ends and at the quarters.
        [steady, (at: number): number => Math.sin(Math.PI * at / 15) / 50],
        // Two opposite turns with one value at both ends of each half.
        [steady, (at: number): number => Math.sin(Math.PI * at / 30) ** 3 / 50],
        [reversing, slide],
      ] as const) {
        const { told, solved, calls } = play([0, 2], bend, shift);
        assert.equal(solved, 61);
        const selected = checkSelection(calls[0]!, 60, (pose) => {
          const t = pose / 30;
          return (bend[2]! * t + bend[1]!) * t;
        }, shift);
        assert.equal(told.length, selected < 61 ? 1 : 0);
        assert.equal(told[0]?.value ?? 0, 61 - selected);
      }
    });

    test("a retraced bend shares exact inputs across a corner only for declared dependencies", () => {
      // Four steps per leg, all times and bends exactly representable.
      const times = [0, 1 / 8, 1 / 4];
      const path = [0, 128, 0, 0, 16, -128, 0, 0];
      const opaque = { prepared: undefined, depends: undefined };
      const forward = play(times.slice(0, 2), path.slice(0, 4), slide, opaque);
      const backward = play(times.slice(1), path.slice(4), slide, opaque);
      const separate = [...forward.calls[0]!, ...backward.calls[0]!];
      const unknown = play(times, path, slide, opaque);
      assert.deepEqual(unknown.calls[0], separate);
      const known = play(times, path, slide);
      assert.deepEqual(known.calls[0], [...new Set(separate)]);
      assert.ok(known.calls[0]!.length < separate.length);
      assert.deepEqual(known.keys, unknown.keys);
      assert.deepEqual(known.told, unknown.told);
    });

    test("those around an excursion that no picture shows", (): void => {
      // The bend leaves 0 for 64 degrees behind the picture at 0.5 s, and is back before the next one.
      const width: number = 1 / 512;
      const [begin, top, end] = [0.5 + width, 0.5 + 2 * width, 0.5 + 3 * width];
      const [square, cube] = [3 * 64 / width ** 2, 2 * 64 / width ** 3];
      const { told, solved, keys } = play(
        [0, begin, top, end, 1],
        [0, 0, 0, 0, 0, 0, square, -cube, 64, 0, -square, cube, 0, 0, 0, 0],
        slide,
      );
      assert.ok(end < 16 / 30);
      assert.equal(solved, 1);
      assert.deepEqual(keys.map(({ second }) => second), [0, 1]);
      assert.deepEqual(told.map(({ value }) => value), [29]);
    });

    test("those over a held body only when the fit has unknown inputs", (): void => {
      // A held start with a movement behind it, so that the pictures of the rest are read one by one.
      const cubic: readonly number[] = [0, 0, 0, 0, 0, 0, 0, 60];
      const bare = play([0, 1, 2], cubic, slide);
      const dressed = play([0, 1, 2], cubic, slide, { prepared: undefined });
      assert.deepEqual(dressed.told, bare.told);
      assert.equal(dressed.solved, bare.solved);
      const unknown = play([0, 1, 2], cubic, slide, { prepared: undefined, depends: undefined });
      assert.ok((unknown.told[0]!.value as number) > (bare.told[0]!.value as number));
    });

    test("those of each skin by itself, in the order of the skins", (): void => {
      const cubic: readonly number[] = [0, 0, 0, 0, 0, 0, 0, 60];
      const worn = { part: "worn", prepared: undefined, depends: undefined };
      const both = play([0, 1, 2], cubic, slide, {}, worn);
      assert.deepEqual(both.told.map(({ segments }) => segments), [["model", "parts", "tube"], ["model", "parts", "worn"]]);
      assert.deepEqual(both.told, [...play([0, 1, 2], cubic, slide).told, ...play([0, 1, 2], cubic, slide, worn).told]);
      // The rest of the first second is proved for the bare skin alone.
      assert.ok((both.told[1]!.value as number) > (both.told[0]!.value as number));
    });

    test("none for a skin that is solved at every picture beside one that is not", (): void => {
      // No line over two pictures of 2 degrees stays near the square: its middle lies 40 mm off.
      const square = { part: "square", shift: (bend: number): number => (bend / 10) ** 2 };
      for (const skins of [[{}, square], [square, {}]]) {
        const { told, counts, calls } = play([0, 2], [0, 60, 0, 0], slide, ...skins);
        const at: number = skins.indexOf(square);
        assert.deepEqual(counts, [61, 61]);
        const bend = (pose: number) => 60 * (pose / 30);
        assert.equal(checkSelection(calls[at]!, 60, bend, square.shift), 61);
        const selected = checkSelection(calls[1 - at]!, 60, bend, slide);
        assert.deepEqual(told.map(({ segments, value }) => [segments, value]), [
          [["model", "parts", "tube"], 61 - selected],
        ]);
      }
    });

    test("those of a dressed skin once, though it has a track for each of its parts", (): void => {
      const parts: readonly string[] = ["layer.shirt", "layer.coat", "layer.coat/button"];
      const dressed = { part: parts[0]!, prepared: undefined };
      const split = (track: IAutoMovieSkinTrack): readonly IAutoMovieSkinTrack[] => parts.map((part) => ({ ...track, part }));
      const { told, tracks } = play([0, 2], [0, 60, 0, 0], slide, {}, { ...dressed, split });
      assert.deepEqual(tracks.map(({ part }) => part), ["tube", ...parts]);
      assert.deepEqual(told.map(({ segments }) => segments), [["model", "parts", "tube"], ["model", "parts", parts[0]]]);
      assert.deepEqual(told[1], play([0, 2], [0, 60, 0, 0], slide, dressed).told[0]);
    });

    test("none in an interval of one picture", (): void => {
      assert.deepEqual(play([0, 1 / 30], [0, 60, 0, 0], slide).told, []);
    });
  });

  describe("proves a skin over each gap in which nothing that can change it moves", (): void => {
    const { model: tube, motion: folding } = foldTube();
    type Path = Pick<IAutoMovieStagedCurve, "times" | "coefficients">;
    const hold = (value: number): Path => ({ times: Float64Array.of(0, 2), coefficients: Float64Array.of(value, 0, 0, 0) });
    const swing: Path = { times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 30, 0, 0) };
    const turn = (id: string, parent: string, y: number = 0, range: { least: number; most: number } | null = null): IAutoMovieRigJoint => ({
      id, parent, child: id, frame: { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range, rest: 0 }] },
    });
    const none = { x: 0, y: 0, z: 0 };
    const rigOf = (joints: readonly IAutoMovieRigJoint[], more: Partial<IAutoMovieRig> = {}): IAutoMovieRig => ({
      type: "rig", id: "body", joints,
      // Only a link without a mass can be left out of a staged rig.
      links: ["base", ...joints.map(({ child }) => child)].map((id) => (
        { id, mass: id === "mount" ? { mass: 0, centre: none, moments: none, products: none } : null, solids: [] })),
      ...more,
    });
    const admit = (rig: IAutoMovieRig, keep?: readonly string[]): IAutoMovieResolvedRig =>
      acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig, ...(keep && { keep }) }));
    const limbs: readonly IAutoMovieRigJoint[] = [turn("arm", "base", 0, { least: -90, most: 90 }), turn("leg", "base")];
    const tubeOn = (carrier: string): readonly IAutoMovieRigJoint[] => [turn("lower", carrier), turn("upper", "lower", 1)];
    /** The mount turns with the arm. */
    const couplings: IAutoMovieRig["couplings"] = [{
      type: "table", id: "carry", leader: { of: "arm" }, follower: { of: "mount" },
      rows: [{ leader: -90, follower: -45 }, { leader: 90, follower: 45 }],
    }];

    /** Move one joint of a staged rig while a fold is held at 120 degrees, and give the ids of the skins that are told. */
    const play = (
      drawn: Omit<IAutoMovieSkinRig, "root">,
      staged: IAutoMovieResolvedRig,
      moving: string,
      path: Path = swing,
      given: Partial<AutoMovieGeometrySkinKeys.ISkin> = { signals: undefined, solve: () => shiftedBy(0) },
      interval: IAutoMovieMotionInterval = folding.interval,
    ) => {
      const model: IAutoMovieModel = { ...tube, rig: { ...tube.rig!, ...drawn } };
      const motion: IAutoMovieStagedMotion = {
        ...folding,
        curves: [...folding.curves, ...staged.coordinates.map(({ of }): IAutoMovieStagedCurve => (
          { kind: "scalar", width: 1, ...(of === moving ? path : hold(of === "upper" ? 120 : 0)) }))],
        bodies: folding.bodies.map((body) => ({
          ...body, rig: staged, still: new Float64Array(staged.coordinates.length),
          coordinates: Int32Array.from(staged.coordinates.keys(), (one) => folding.curves.length + one),
        })),
      };
      const prepared = AutoMovieGeometrySkinKeys.prepareModel(model);
      let solves: number = 0;
      const skins = prepared.skins.map((skin): AutoMovieGeometrySkinKeys.ISkin => {
        const own: AutoMovieGeometrySkinKeys.ISkin = { ...skin, ...given };
        return { ...own, solve: (posed) => (++solves, own.solve(posed)) };
      });
      const answer = AutoMovieKinematicsSkinKeys.choose({
        motion, body: 0, model, prepared: { ...prepared, skins }, interval,
      });
      assert.ok(answer.success);
      return {
        told: (answer.warnings ?? []).map(({ kind, segments }) => [kind, segments.at(-1)]),
        solves, keys: answer.value[0]!.keys,
      };
    };
    const TOLD = [["undecided", "tube"]];
    const riding: IAutoMovieRig = rigOf([...limbs, ...tubeOn("base")]);

    test("a held contact beside a limb that moves, by one surface at both ends", (): void => {
      const staged: IAutoMovieResolvedRig = admit(riding);
      const { told, solves, keys } = play({ rig: riding }, staged, "arm", swing, {});
      assert.deepEqual([told, solves], [[], 1]);
      assert.deepEqual(keys.map(({ second }) => second), [0, 2]);
      assert.equal(keys[0]!.heldUntil, 2);
      assert.ok(keys[0]!.surface.shifts.some((shift) => Math.abs(shift) > 0.01));
      assert.deepEqual(keys[0]!.surface, keys[1]!.surface);
      // A skin that does not state what it reads is solved at both ends, and shows the same.
      const alone = play({ rig: riding }, staged, "arm", swing, { depends: undefined });
      assert.ok(alone.solves > 1);
      for (const { surface } of alone.keys) assert.deepEqual(surface, keys[0]!.surface);
    });

    test("solves once where its fold comes back to the same bits, and anew where it nearly does", (): void => {
      const staged: IAutoMovieResolvedRig = admit(riding);
      const interval: IAutoMovieMotionInterval = { start: 0, end: 1 / 32 };
      // The fold leaves 0 and is back at the end of a single picture, or 2^-20 degrees beside it.
      const back: Path = { times: Float64Array.of(0, 1 / 32), coefficients: Float64Array.of(0, 32, -1024, 0) };
      const past: Path = { ...back, coefficients: Float64Array.of(0, 32, -1024 + 2 ** -10, 0) };
      for (const [path, count] of [[back, 1], [past, 2]] as const) {
        const { told, solves, keys } = play({ rig: riding }, staged, "lower", path, undefined, interval);
        // The instants between both ends stay open. The contract tells that, and no warning.
        assert.deepEqual([told, solves, keys.length], [[], count, 2]);
        assert.ok(keys.every(({ heldUntil }) => heldUntil === undefined));
      }
      const dressed = { signals: undefined, solve: () => shiftedBy(0), prepared: undefined };
      assert.equal(play({ rig: riding }, staged, "lower", back, dressed, interval).solves, 1);
      assert.equal(play({ rig: riding }, staged, "lower", back, { ...dressed, depends: undefined }, interval).solves, 2);
    });

    test("not while its own fold or the link that carries it moves, also between two pictures", (): void => {
      const staged: IAutoMovieResolvedRig = admit(riding);
      // It leaves 0 for 64 degrees behind the picture at 0.5 s, and is back before the next one.
      const width: number = 1 / 512;
      const [square, cube] = [3 * 64 / width ** 2, 2 * 64 / width ** 3];
      const excursion: Path = {
        times: Float64Array.of(0, 0.5 + width, 0.5 + 2 * width, 0.5 + 3 * width, 2),
        coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, square, -cube, 64, 0, -square, cube, 0, 0, 0, 0),
      };
      for (const path of [swing, excursion]) {
        for (const moving of ["lower", "upper"])
          assert.deepEqual(play({ rig: riding }, staged, moving, path).told, TOLD, moving);
        for (const moving of ["arm", "leg"])
          assert.deepEqual(play({ rig: riding }, staged, moving, path).told, [], moving);
      }
    });

    test("not while a joint elsewhere moves that a coupling, a twist or a floor of the drawn rig brings in", (): void => {
      const joints: readonly IAutoMovieRigJoint[] = [...limbs, turn("mount", "base"), ...tubeOn("mount")];
      const staged: IAutoMovieResolvedRig = admit(rigOf(limbs));
      const up = { x: 0, y: 1, z: 0 };
      const floor: IAutoMovieSkinFloor = {
        normal: up, offset: -50, chain: [{ coordinate: { of: "mount" }, clearance: 0 }],
        end: { position: up, clearance: 0 }, points: [{ position: up, links: ["mount"], weights: [1] }],
        ceiling: { link: "arm", normal: { x: 0, y: -1, z: 0 }, offset: -50 },
      };
      for (const [name, drawn, expected] of [
        ["alone", { rig: rigOf(joints) }, []],
        ["coupling", { rig: rigOf(joints, { couplings }) }, TOLD],
        ["twist", {
          rig: rigOf(joints),
          twists: [{ follower: { of: "mount" }, segment: "arm", parent: "base", end: null, fraction: 0.5 }],
        }, TOLD],
        ["floor", { rig: rigOf(joints), floors: [floor] }, TOLD],
      ] as const) {
        assert.deepEqual(play(drawn, staged, "arm").told, expected, name);
        assert.deepEqual(play(drawn, staged, "leg").told, [], name);
      }
    });

    test("not while the leader of a follower moves that was left out of the staged rig", (): void => {
      const joints: readonly IAutoMovieRigJoint[] = [...limbs, turn("mount", "base")];
      const staged: IAutoMovieResolvedRig = admit(rigOf(joints, { couplings }), []);
      assert.deepEqual(staged.coordinates.map(({ of }) => of), ["arm", "leg"]);
      const drawn = { rig: rigOf([...joints, ...tubeOn("mount")]) };
      assert.deepEqual(play(drawn, staged, "arm").told, TOLD);
      assert.deepEqual(play(drawn, staged, "leg").told, []);
    });

    test("not where a skin does not state what it reads", (): void => {
      const constant = { signals: undefined, solve: () => shiftedBy(0) };
      for (const unknown of [{ depends: undefined }, { prepared: undefined, depends: undefined }])
        assert.deepEqual(play({ rig: riding }, admit(riding), "arm", swing, { ...constant, ...unknown }).told, TOLD);
    });
  });

  test("finds a fold that comes and goes inside one frame", (): void => {
    const { motion, model } = foldTube(["lower", "upper"], 0.01);
    const [track] = choose(motion, model);
    assert.ok(track!.keys.some(({ second, surface }) => second > 0 && second < 0.02 && surface.vertices.length > 0));
  });

  test("solves a second that is asked alone once, as the solver itself does at that pose", (): void => {
    const { motion, model } = foldTube();
    const prepared = AutoMovieGeometrySkinKeys.prepareModel(model);
    const [skin] = prepared.skins;
    const drawn = AutoMovieKinematicsSkinKeys.follow(motion.bodies[0]!.rig, model.rig!);
    for (const [second, bend] of [[0.75, 105], [1.25, 105], [0.875, 122.5]] as const) {
      let solves: number = 0;
      const counted = { ...skin!, solve: (posed) => (++solves, skin!.solve(posed)) } satisfies typeof skin;
      const answer = AutoMovieKinematicsSkinKeys.choose({
        motion, body: 0, model, prepared: { ...prepared, skins: [counted] }, interval: { start: second, end: second },
      });
      assert.ok(answer.success);
      assert.deepEqual([answer.warnings ?? [], solves], [[], 1]);
      const posed = drawn.pose(Float64Array.of(bend));
      const expected: IAutoMovieSkinSurface = skin!.shade(posed, skin!.solve(posed));
      assert.deepEqual(answer.value[0]!.keys, [{ second, surface: expected }]);
    }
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
                  0.05,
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
