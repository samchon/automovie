import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type { IAutoMovieModel, IAutoMovieMotionInterval, IAutoMovieSkinSurface, IAutoMovieSkinTrack, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { foldTube } from "../internal/test/foldTube";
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
});
