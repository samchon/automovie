import type {
  IAutoMovieHumanMouthConstruction,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanMouthCreate } from "./humanMouthCreate";

/** Synthetic adult mouth inputs with configurable `front` offset and call counter. */
function makeSyntheticInputs(state: {
  frontCalls: number;
  frontOffset: number;
  failAtCall?: number;
}): IAutoMovieHumanMouthConstruction.IInputs {
  return {
    stomion: 0,
    width: 25,
    upper: 8,
    lower: 10,
    gap: 0,
    subnasale: 20,
    menton: [65, -45],
    cervical: [40, -45],
    sex: 0,
    gonion: 0,
    jaw: [-90, 20],
    contact: (u: number): number => -1.5 * u * u,
    front: (y: number, z: number): number => {
      state.frontCalls += 1;
      if (state.failAtCall !== undefined && state.frontCalls === state.failAtCall)
        throw new Error(`front failed at call ${state.frontCalls}`);
      return state.frontOffset - (z * z) / 60 - (y * y) / 200;
    },
  };
}

describe("humanMouthCreate eager public contract and internal anatomy-only demand path", (): void => {
  test("default call preserves eager 512-point aperture, plain data descriptors, mutability, snapshot, and eager failure", (): void => {
    const state: { frontCalls: number; frontOffset: number } = {
      frontCalls: 0,
      frontOffset: 90,
    };
    const full: IAutoMovieHumanMouthConstruction.IOutput = humanMouthCreate(
      makeSyntheticInputs(state),
    );

    // 2 midline reads (stomion, labrale) + 4 * 128 = 512 aperture stadium points.
    assert.equal(state.frontCalls, 514);
    const descriptor: PropertyDescriptor | undefined =
      Object.getOwnPropertyDescriptor(full, "aperture");
    assert.ok(descriptor !== undefined);
    assert.equal(descriptor.get, undefined);
    assert.equal(descriptor.writable, true);
    assert.equal(descriptor.enumerable, true);
    assert.equal(full.aperture.order, 128);
    assert.equal(full.aperture.coefficients.length, 3 * (1 + 2 * 128));

    // Mutating external inputs or `full.mouth` after return must not alter snapshot aperture.
    const snapshot: string = JSON.stringify(full.aperture);
    const cloned: IAutoMovieHumanMouthConstruction.IOutput =
      structuredClone(full);
    assert.deepEqual(cloned, full);
    state.frontOffset = 140;
    full.mouth.stomion = 99;
    assert.equal(JSON.stringify(full.aperture), snapshot);

    // Writable plain property remains assignable.
    full.aperture = cloned.aperture;
    assert.equal(full.aperture, cloned.aperture);

    // Failure on an aperture stadium point must throw eagerly at call time.
    const failingState: {
      frontCalls: number;
      frontOffset: number;
      failAtCall: number;
    } = {
      frontCalls: 0,
      frontOffset: 90,
      failAtCall: 10,
    };
    assert.throws(
      (): IAutoMovieHumanMouthConstruction.IOutput =>
        humanMouthCreate(makeSyntheticInputs(failingState)),
      /front failed at call 10/,
    );
  });

  test("internal { aperture: false } demand path skips all 512 aperture solves with bit-identical oral anatomy", (): void => {
    const eagerState: { frontCalls: number; frontOffset: number } = {
      frontCalls: 0,
      frontOffset: 90,
    };
    const demandState: { frontCalls: number; frontOffset: number } = {
      frontCalls: 0,
      frontOffset: 90,
    };

    const eager: IAutoMovieHumanMouthConstruction.IOutput = humanMouthCreate(
      makeSyntheticInputs(eagerState),
    );
    const demand: { readonly mouth: IAutoMovieHumanOralAnatomy } =
      humanMouthCreate(makeSyntheticInputs(demandState), { aperture: false });

    assert.equal(eagerState.frontCalls, 514);
    assert.equal(demandState.frontCalls, 2);
    assert.equal("aperture" in demand, false);
    assert.deepEqual(demand.mouth, eager.mouth);
  });
});
