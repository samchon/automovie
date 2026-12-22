import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidSurfaceJet1 } from "../solid-join/solidSurfaceJet1";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import { createConstructionSeedsMeet } from "./createConstructionSeedsMeet";

describe("createConstructionSeedsMeet", () => {
  test("uses D0 point for Armijo trials, skips out-of-domain reads, and matches jet-only bitwise", (): void => {
    // Part: curve in u at fixed phase, p(u, phi) = (u, u^4 - 1, phi); domain [-0.5, 2.5].
    // Host: plane y = 0 -> meets part at u = 1, y = 1, theta = 0.
    // Starting at u = 0.35 produces a huge Newton step (dx_u ~ +5.8) that first overshoots
    // domain [-0.5, 2.5] (rejected by scalar domain check) and then overshoots the residual
    // inside the domain (rejected by Armijo D0 check), forcing in-domain backtracking.
    const evalPart = (u: number, phi: number): IAutoMovieSolidSurface.IJet => ({
      p: [u, u * u * u * u - 1, phi],
      u: [1, 4 * u * u * u, 0],
      v: [0, 0, 1],
      uu: [0, 12 * u * u, 0],
      uv: [0, 0, 0],
      vv: [0, 0, 0],
    });
    const evalCurvedHost = (
      y: number,
      theta: number,
    ): IAutoMovieSolidSurface.IJet => ({
      p: [y, 0.05 * (y - 1) * (y - 1), theta],
      u: [1, 0.1 * (y - 1), 0],
      v: [0, 0, 1],
      uu: [0, 0.1, 0],
      uv: [0, 0, 0],
      vv: [0, 0, 0],
    });

    let partPointCalls: number = 0;
    let partJet1Calls: number = 0;
    let partJet2Calls: number = 0;
    let hostPointCalls: number = 0;
    let hostJet1Calls: number = 0;
    let hostJet2Calls: number = 0;
    let outOfDomainCalls: number = 0;

    const partDomain: [number, number] = [-0.5, 2.5];
    const hostDomain: [number, number] = [-0.5, 2.5];

    const partFast: IAutoMovieSolidSurface = {
      name: "part-fast",
      orientation: 1,
      domain: partDomain,
      point: (
        u: number,
        phi: number,
      ): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> => {
        if (u < partDomain[0] || u > partDomain[1]) ++outOfDomainCalls;
        ++partPointCalls;
        return { success: true, value: evalPart(u, phi).p };
      },
      jet: (
        u: number,
        phi: number,
      ): ReturnType<IAutoMovieSolidSurface["jet"]> => {
        if (u < partDomain[0] || u > partDomain[1]) ++outOfDomainCalls;
        ++partJet2Calls;
        return { success: true, value: evalPart(u, phi) };
      },
    };
    solidSurfaceJet1.set(
      partFast,
      (
        u: number,
        phi: number,
      ): IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> => {
        if (u < partDomain[0] || u > partDomain[1]) ++outOfDomainCalls;
        ++partJet1Calls;
        const j: IAutoMovieSolidSurface.IJet = evalPart(u, phi);
        return { success: true, value: { p: j.p, u: j.u, v: j.v } };
      },
    );

    const hostFast: IAutoMovieSolidSurface = {
      name: "host-fast",
      orientation: 1,
      domain: hostDomain,
      point: (
        y: number,
        theta: number,
      ): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> => {
        if (y < hostDomain[0] || y > hostDomain[1]) ++outOfDomainCalls;
        ++hostPointCalls;
        return { success: true, value: evalCurvedHost(y, theta).p };
      },
      jet: (
        y: number,
        theta: number,
      ): ReturnType<IAutoMovieSolidSurface["jet"]> => {
        if (y < hostDomain[0] || y > hostDomain[1]) ++outOfDomainCalls;
        ++hostJet2Calls;
        return { success: true, value: evalCurvedHost(y, theta) };
      },
    };
    solidSurfaceJet1.set(
      hostFast,
      (
        y: number,
        theta: number,
      ): IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> => {
        if (y < hostDomain[0] || y > hostDomain[1]) ++outOfDomainCalls;
        ++hostJet1Calls;
        const j: IAutoMovieSolidSurface.IJet = evalCurvedHost(y, theta);
        return { success: true, value: { p: j.p, u: j.u, v: j.v } };
      },
    );

    const partRef: IAutoMovieSolidSurface = {
      name: "part-ref",
      orientation: 1,
      domain: partDomain,
      jet: (u: number, phi: number): ReturnType<IAutoMovieSolidSurface["jet"]> => ({
        success: true,
        value: evalPart(u, phi),
      }),
    };
    const hostRef: IAutoMovieSolidSurface = {
      name: "host-ref",
      orientation: 1,
      domain: hostDomain,
      jet: (y: number, theta: number): ReturnType<IAutoMovieSolidSurface["jet"]> => ({
        success: true,
        value: evalCurvedHost(y, theta),
      }),
    };

    const start: AutoMovieVector3Tuple = [0.35, 0.35, 0.2];
    const fast: AutoMovieVector3Tuple | null = requireGeometryValue(
      createConstructionSeedsMeet(partFast, hostFast, 0, start, 1e-11),
    );
    const ref: AutoMovieVector3Tuple | null = requireGeometryValue(
      createConstructionSeedsMeet(partRef, hostRef, 0, start, 1e-11),
    );

    assert.ok(fast !== null && ref !== null);
    for (let k: number = 0; k < 3; ++k)
      assert.ok(Object.is(fast[k], ref[k]), `root[${k}]: ${fast[k]} vs ${ref[k]}`);
    assert.equal(outOfDomainCalls, 0);
    assert.equal(partJet2Calls, 0);
    assert.equal(hostJet2Calls, 0);
    // D0 point is called for every in-domain Armijo trial (including the final converging step),
    // while D1 jet1 is skipped on the final converging step and on rejected trials.
    assert.ok(partPointCalls > partJet1Calls);
    assert.ok(hostPointCalls > hostJet1Calls);
  });
});
