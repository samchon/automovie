import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import type { AutoMovieKinematicsMotionDemand } from "../../services/AutoMovieKinematicsMotionDemand";
import { layStated } from "../root-carrying/layStated";
import { acceptStaged } from "../test/acceptStaged";
import { drawRig } from "../test/drawRig";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { stageBases } from "../test/stageBases";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { IPasses } from "./IPasses";

const STILL_ROT = { x: 0, y: 0, z: 0, w: 1 };
const PLACE_0 = { position: { x: 0, y: 0, z: 0 }, rotation: STILL_ROT };

function demandFor(bodies: readonly number[]): AutoMovieKinematicsMotionDemand.IDemand {
  return {
    unknowns: bodies.map((body) => ({
      unknown: { body, root: true, coordinates: new Int32Array(0) },
      from: 0,
      to: 1,
    })),
    statements: new Int32Array(0),
    unread: new Int32Array(0),
  };
}

function buildIndependentRootStaging(count: number): IAutoMovieStaging {
  const rig = drawRig([-1]);
  return {
    ...TRIAL_SETTING,
    id: `demand-roots-${count}`,
    end: atMoment("end"),
    bodies: Array.from({ length: count }, (_, i) =>
      placeBody(`body-${i}`, { ...rig, id: `body-${i}` }, { place: PLACE_0 }, false)),
    statements: [
      momentAt("begin", 0),
      momentAt("end", 1),
      ...Array.from({ length: count }, (_, i) => ({
        type: "base" as const,
        id: `move-${i}`,
        body: `body-${i}`,
        during: spanOf(atMoment("begin"), atMoment("end")),
        pace: { type: "keyed" as const },
        keys: [],
        root: {
          in: { type: "world" as const },
          keys: [
            { at: atMoment("begin"), place: PLACE_0 },
            {
              at: atMoment("end"),
              place: { position: { x: i + 1, y: 0, z: 0 }, rotation: STILL_ROT },
            },
          ],
        },
      })),
    ],
  };
}

describe("layStated demand forwarding", (): void => {
  test.each([8, 16])("forwards timed.demand to passes.layBase across %i independent bodies", (count): void => {
    const timed = timeStaging(buildIndependentRootStaging(count));
    const full = layStated(timed);
    assert.equal(full.stated.filter((piece) => piece.place !== null).length, count);

    const seenDemands: (AutoMovieKinematicsMotionDemand.IDemand | null | undefined)[] = [];
    const countingPasses: IPasses = {
      ...timed.passes,
      layBase: (unit, props) => {
        seenDemands.push((props as { readonly demand?: AutoMovieKinematicsMotionDemand.IDemand | null }).demand);
        return timed.passes.layBase(unit, props);
      },
    };
    const oneDemand = demandFor([0]);
    const filtered = layStated({
      ...timed,
      passes: countingPasses,
      demand: oneDemand,
    });

    assert.equal(seenDemands.length, 1);
    assert.equal(seenDemands[0], oneDemand);
    assert.equal(filtered.stated.length, count);
    assert.deepEqual(filtered.stated[0], full.stated[0]);
    assert.ok(filtered.stated[0]!.place !== null);
    assert.equal(evaluateStagedCurve(filtered.stated[0]!.place, 1)[0], 1);
    const laidCount = filtered.stated.filter((piece) => piece.place !== null).length;
    assert.equal(laidCount, 1, `expected only 1 laid root among ${count}, got ${laidCount}`);

    // Positive control: demanding two bodies lays exactly those two with full parity.
    const twoDemand = demandFor([0, count - 1]);
    const pair = layStated({
      ...timed,
      passes: countingPasses,
      demand: twoDemand,
    });
    assert.equal(seenDemands[1], twoDemand);
    assert.equal(pair.stated.filter((piece) => piece.place !== null).length, 2);
    assert.deepEqual(pair.stated[0], full.stated[0]);
    assert.deepEqual(pair.stated[count - 1], full.stated[count - 1]);
  });

  test.each([8, 16])("public AutoMovieKinematicsBaseLaying.lay and revise filter and reuse demanded work across %i bodies", (count): void => {
    const rig = drawRig([-1]);
    const build = (unreadX: number) =>
      stageBases(
        Array.from({ length: count }, (_, i) => ({ ...rig, id: `body-${i}` })),
        Array.from({ length: count }, () => []),
        Array.from({ length: count }, (_, i) => ({
          body: i,
          from: 0,
          to: 1,
          keys: [],
          pace: { type: "keyed" as const },
          root: [
            [0, PLACE_0],
            [1, { position: { x: i === 1 ? unreadX : i + 1, y: 0, z: 0 }, rotation: STILL_ROT }],
          ],
        })),
        1,
      );

    const declared = build(2);
    const full = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...declared, carried: [] }));
    const oneDemand = demandFor([0]);

    const cold = acceptStaged(
      AutoMovieKinematicsBaseLaying.revise({ ...declared, carried: [], demand: oneDemand }, undefined),
    );
    assert.equal(cold.pieces.filter((piece) => piece.place !== null).length, 1);
    assert.equal(cold.curves.length, 2);
    assert.deepEqual(cold.pieces[0], full[0]);

    // Warm repeat reuses the exact curve instances stored in edition.curves.
    const warm = acceptStaged(
      AutoMovieKinematicsBaseLaying.revise({ ...declared, carried: [], demand: oneDemand }, cold),
    );
    assert.equal(warm.pieces[0]!.place, cold.pieces[0]!.place);
    assert.deepEqual(warm.pieces[0]!.attitude, cold.pieces[0]!.attitude);
    assert.equal(warm.curves.length, 2);
    assert.equal(warm.curves[0]!.curve, cold.curves[0]!.curve);
    assert.equal(warm.curves[1]!.curve, cold.curves[1]!.curve);

    // Local edit of an unread body and undo leave the demanded curves untouched and unread body unlaid.
    const edited = acceptStaged(
      AutoMovieKinematicsBaseLaying.revise({ ...build(9), carried: [], demand: oneDemand }, warm),
    );
    assert.equal(edited.pieces[0]!.place, cold.pieces[0]!.place);
    assert.equal(edited.pieces[1]!.place, null);
    assert.equal(edited.curves.length, 2);

    const undone = acceptStaged(
      AutoMovieKinematicsBaseLaying.revise({ ...declared, carried: [], demand: oneDemand }, edited),
    );
    assert.equal(undone.pieces[0]!.place, cold.pieces[0]!.place);
    assert.deepEqual(undone.pieces, cold.pieces);

    // Positive control & reorder: demanding two bodies in either order lays both with exact parity.
    const pairA = acceptStaged(
      AutoMovieKinematicsBaseLaying.revise({ ...declared, carried: [], demand: demandFor([0, count - 1]) }, undefined),
    );
    const pairB = acceptStaged(
      AutoMovieKinematicsBaseLaying.lay({ ...declared, carried: [], demand: demandFor([count - 1, 0]) }),
    );
    assert.equal(pairA.pieces.filter((piece) => piece.place !== null).length, 2);
    assert.equal(pairA.curves.length, 4);
    assert.deepEqual(pairA.pieces, pairB);
    assert.deepEqual(pairA.pieces[0], full[0]);
    assert.deepEqual(pairA.pieces[count - 1], full[count - 1]);
  });

  test("public AutoMovieKinematicsBaseLaying.lay transitively lays upstream frame owners and skips unrelated siblings", (): void => {
    const rig = drawRig([-1]);
    const place1 = { position: { x: 1, y: 0, z: 0 }, rotation: STILL_ROT };
    const bases: readonly stageBases.IPlainBase[] = [
      {
        body: 0,
        from: 0,
        to: 1,
        keys: [],
        pace: { type: "keyed" },
        root: [[0, PLACE_0], [1, place1]],
        in: { type: "fixed", body: 1, link: 0, site: -1, transform: PLACE_0 },
      },
      ...Array.from({ length: 5 }, (_, k): stageBases.IPlainBase => ({
        body: k + 1,
        from: 0,
        to: 1,
        keys: [],
        pace: { type: "keyed" },
        root: [[0, PLACE_0], [1, { position: { x: 2, y: 0, z: 0 }, rotation: STILL_ROT }]],
      })),
    ];
    const declared = stageBases(
      Array.from({ length: 6 }, (_, i) => ({ ...rig, id: `b-${i}` })),
      Array.from({ length: 6 }, () => []),
      bases,
      1,
    );
    const full = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...declared, carried: [] }));
    const filtered = acceptStaged(
      AutoMovieKinematicsBaseLaying.lay({ ...declared, carried: [], demand: demandFor([0]) }),
    );
    assert.equal(filtered.filter((piece) => piece.place !== null).length, 2);
    assert.deepEqual(filtered[0], full[0]);
    assert.deepEqual(filtered[1], full[1]);
    assert.equal(evaluateStagedCurve(filtered[0]!.place!, 1)[0], 3);
    for (let b = 2; b < 6; ++b) assert.equal(filtered[b]!.place, null);
  });
});
