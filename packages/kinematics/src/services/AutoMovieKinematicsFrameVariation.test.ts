import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { raiseBoom } from "../internal/test/raiseBoom";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsFrameVariation } from "./AutoMovieKinematicsFrameVariation";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";

describe("How much a frame can change", (): void => {
  const bound = (link: string, seen: string | null): AutoMovieKinematicsFrameVariation.IVariation => {
    const { staging, pieces } = raiseBoom(40);
    const frame = (id: string): IAutoMovieResolvedFrame => ({
      type: "fixed", body: 1, link: staging.bodies[1]?.rig.links.findIndex((one) => one.id === id) ?? -1, site: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    return acceptStaged(AutoMovieKinematicsFrameVariation.bound({
      staging, pieces, interval: { start: 0.5, end: 1.5 }, frame: frame(link), in: seen === null ? null : frame(seen),
    }));
  };

  test("the bound of a speed holds and is not far above it", (): void => {
    const { place, axes } = bound("stick", null);
    // The stick's joint is 5 metres from the hinge that turns with 40 - (40 / 3) t degrees per second.
    const rate: number = ((40 - (40 / 3) * 0.5) * Math.PI) / 180;
    assert.ok((place[0] ?? 0) >= 5 * rate - 1e-9 && (place[0] ?? Infinity) < 5 * rate * 1.2);
    assert.ok((axes[0] ?? 0) >= rate - 1e-9);
  });

  test("what moves both frames together adds nothing", (): void => {
    const { place, axes } = bound("bucket", "stick");
    for (const value of [...place, ...axes]) assert.ok(value < 1e-9);
  });
});

describe("The bounds of one moving coordinate", (): void => {
  const curve = (kind: IAutoMovieStagedCurve["kind"], rows: readonly (readonly number[])[], end: number = 4): IAutoMovieStagedCurve => ({
    kind, width: rows.length as IAutoMovieStagedCurve["width"], times: Float64Array.of(0, end), coefficients: Float64Array.from(rows.flat()),
  });
  /** Every rig once, with its root at rest at a distance from the origin and all coordinates at rest. */
  const stand = (rigs: readonly IAutoMovieRig[], distance: number): Pick<AutoMovieKinematicsFrameVariation.IProps, "staging" | "pieces"> => {
    const admitted: readonly IAutoMovieResolvedRig[] = rigs.map((rig) => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig })));
    const staging: IAutoMovieResolvedStaging = {
      staging: EXCAVATOR_DIGS_STAGING, moments: [], durations: [], statements: [], choices: [], cycles: [],
      bodies: admitted.map((rig, index) => ({ id: `body-${index}`, rig, fixed: false, start: null, from: 0, to: 1 })),
    };
    const pieces: readonly IAutoMovieResolvedPieces[] = admitted.map((rig, body) => ({
      body, interval: { start: 0, end: 4 }, holder: -1,
      place: curve("place", [[distance + 3 * body, 0, 0, 0], [0, 0, 0, 0], [distance, 0, 0, 0]]),
      attitude: curve("attitude", [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]]),
      still: Float64Array.from(rig.coordinates, (one) => one.rest),
      coordinates: rig.coordinates.map(() => null),
    }));
    return { staging, pieces };
  };
  const move = (pieces: readonly IAutoMovieResolvedPieces[], body: number, moving: number, row: readonly number[], end?: number): readonly IAutoMovieResolvedPieces[] =>
    pieces.map((one) => one.body === body ? { ...one, coordinates: one.coordinates.map((_, index) => index === moving ? curve("scalar", [row], end) : null) } : one);
  const fixed = (body: number, link: number, x: number = 0): IAutoMovieResolvedFrame => ({
    type: "fixed", body, link, site: -1, transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const near = (found: Float64Array, wanted: readonly number[]): void =>
    wanted.forEach((value, order) => assert.ok(Math.abs((found[order] ?? Number.NaN) - value) <= 1e-9 * Math.max(1, value), `${found} is not ${wanted}`));
  const interval = { start: 1, end: 2 };

  test("a steady turn or slide has its closed form on a machine, on two legs and on four", (): void => {
    for (const rig of [EXCAVATOR_RIG, TWO_LEGGED_RIG, FOUR_LEGGED_RIG]) {
      const { staging, pieces } = stand([rig], 0);
      staging.bodies[0]?.rig.coordinates.forEach(({ link, motion }, index) => {
        if (link < 0) return;
        const { place, axes } = acceptStaged(AutoMovieKinematicsFrameVariation.bound({
          staging, pieces: move(pieces, 0, index, [0, motion === "slide" ? 0.3 : 90, 0, 0]), interval,
          frame: fixed(0, link, 0.7), in: fixed(0, staging.bodies[0]?.rig.links[link]?.parent ?? -1),
        }));
        const w: number = Math.PI / 2;
        near(axes, motion === "slide" ? [0, 0, 0, 0] : [w, w * w, w * w * w, w * w * w * w]);
        near(place, motion === "slide" ? [0.3, 0, 0, 0] : [0.7 * w, 0.7 * w * w, 0.7 * w * w * w, 0.7 * w * w * w * w]);
      });
    }
  });

  test("a turning frame sees another body by their distance and not by that to the origin", (): void => {
    for (const distance of [0, 500]) {
      const { staging, pieces } = stand([TWO_LEGGED_RIG, FOUR_LEGGED_RIG], distance);
      const turn: number = staging.bodies[0]?.rig.coordinates.findIndex((one) => one.motion === "turn") ?? -1;
      const link: number = staging.bodies[0]?.rig.coordinates[turn]?.link ?? -1;
      const { place } = acceptStaged(AutoMovieKinematicsFrameVariation.bound({
        staging, pieces: move(pieces, 0, turn, [0, 90, 0, 0]), interval, frame: fixed(1, 0), in: fixed(0, link),
      }));
      // The roots are 3 metres apart, and no link of the first body reaches 1.5 metres from its root.
      assert.ok((place[0] ?? 0) >= 1.5 * (Math.PI / 2) && (place[0] ?? Infinity) <= 4.5 * (Math.PI / 2));
    }
  });

  test("a knot inside the interval and a body without a place are refused", (): void => {
    const { staging, pieces } = stand([FOUR_LEGGED_RIG], 0);
    const ask = (own: readonly IAutoMovieResolvedPieces[]) =>
      AutoMovieKinematicsFrameVariation.bound({ staging, pieces: own, interval, frame: fixed(0, staging.bodies[0]?.rig.coordinates[0]?.link ?? -1), in: null });
    assert.equal(refuseStaged(ask(move(pieces, 0, 0, [0, 90, 0, 0], 1.5))).length, 1);
    assert.equal(refuseStaged(ask(pieces.map((one) => ({ ...one, place: null })))).length, 1);
    acceptStaged(ask(pieces));
  });
});
