import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieResolvedContact, IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { acceptStaged } from "../test/acceptStaged";
import type { IBearingReader } from "./IBearingReader";
import type { IMassLoad } from "./IMassLoad";
import type { IMassMargin } from "./IMassMargin";
import { borrowMassMargin } from "./borrowMassMargin";
import { findMassMargin } from "./findMassMargin";
import { prepareBearingReader } from "./prepareBearingReader";

const GRAVITY: Vector = { x: 0, y: -9.81, z: 0 };
const ZERO: Vector = { x: 0, y: 0, z: 0 };

describe("The reserve of a load out of a margin", (): void => {
  /** A square contact with its middle at a place, leaning about Z. */
  const patch = (middle: Vector, half: number, lean: number, friction: number | null): IAutoMovieResolvedContact => {
    const [across, normal]: readonly [Vector, Vector] = [{ x: Math.cos(lean), y: Math.sin(lean), z: 0 }, { x: -Math.sin(lean), y: Math.cos(lean), z: 0 }];
    return {
      relation: 0, habit: null, normal: friction === null ? null : normal, friction, most: null, pull: friction === null ? null : 0, share: null, force: null,
      corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => V.add(V.addScaled(middle, across, x! * half), { x: 0, y: 0, z: z! * half })),
    };
  };
  const cases: Readonly<Record<string, (size: number) => readonly IAutoMovieResolvedContact[]>> = {
    "one level plane": (size) => [patch(ZERO, 0.3 * size, 0, 0.8)],
    "two planes that lean": (size) => [patch({ x: -0.4 * size, y: 0, z: 0 }, 0.1 * size, -0.35, 0.6), patch({ x: 0.4 * size, y: 0, z: 0 }, 0.1 * size, 0.35, 0.6)],
    "a level plane beside a grip": (size) => [patch(ZERO, 0.2 * size, 0, 0.6), patch({ x: 0.5 * size, y: 0.8 * size, z: 0 }, 0.05 * size, 0, null)],
  };

  test.each(Object.keys(cases))("it is never above what the contacts bear anywhere within the error: %s", (name): void => {
    let state: number = 7;
    const next = (): number => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32 - 0.5;
    const draw = (length: number): Vector => ({ x: 2 * length * next(), y: 2 * length * next(), z: 2 * length * next() });
    let [said, near]: [number, number] = [0, 0];
    for (const size of [0.1, 1, 10])
      for (const weight of [5, 5000]) {
        const contacts: readonly IAutoMovieResolvedContact[] = cases[name]!(size);
        const tolerance: number = 1e-4 * size;
        const bearing: IBearingReader = prepareBearingReader(contacts, GRAVITY, tolerance);
        const margin: IMassMargin | null = findMassMargin(bearing, contacts, { x: 0, y: weight, z: 0 });
        assert.ok(margin !== null && margin.reserve >= 0);
        const truth = ({ force, moment }: IMassLoad, about: Vector): number => acceptStaged(AutoMovieKinematicsMassSupport.measure({
          mass: 1, gravity: GRAVITY, centre: about, acceleration: V.add(force, GRAVITY), turning: moment, force: ZERO, moment: ZERO, contacts, tolerance, loads: false,
        })).reserve;
        for (let one: number = 0; one < 6; ++one) {
          const about: Vector = { x: 0.3 * size * next(), y: size, z: 0.2 * size * next() };
          const load: IMassLoad = { force: V.add({ x: 0, y: weight, z: 0 }, draw(0.05 * weight)), moment: draw(0.05 * weight * size) };
          const [push, turn]: readonly [number, number] = [1e-3 * weight, 1e-3 * weight * size];
          const least: number = borrowMassMargin(bearing, margin, load, about, push, turn);
          if (least === -Infinity) continue;
          ++said;
          if (truth(load, about) - least < 0.1 * size) ++near;
          for (let error: number = 0; error < 4; ++error) {
            const [force, moment] = [V.scale(V.normalize(draw(1)), push), V.scale(V.normalize(draw(1)), turn)];
            const found: number = truth({ force: V.add(load.force, force), moment: V.add(load.moment, moment) }, about);
            assert.ok(least <= found + 2 * tolerance, `${name}, size ${size}, weight ${weight}: ${least} above ${found}`);
          }
        }
      }
    assert.ok(said >= 12 && near >= said / 2, `${said} answers, ${near} of them near`);
  });

  test("contacts without room around the weight, and those with a stated share, have no margin", (): void => {
    const point: IAutoMovieResolvedContact = { ...patch(ZERO, 1, 0, 0.8), corners: [ZERO] };
    const shared: IAutoMovieResolvedContact = { ...patch(ZERO, 1, 0, 0.8), share: 1 };
    const smooth: IAutoMovieResolvedContact = patch(ZERO, 1, 0, 0);
    for (const contacts of [[point], [shared], [smooth]])
      assert.equal(findMassMargin(prepareBearingReader(contacts, GRAVITY, 1e-3), contacts, { x: 0, y: 100, z: 0 }), null);
  });
});
