import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelCoupling,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFrame,
  IAutoMoviePartLeaf,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";

/** Turned a quarter about +Z, so that +Y points along the +X of what holds it. */
const ASIDE = [0, 0, -Math.SQRT1_2, Math.SQRT1_2] as const;
const at = (x: number, y: number, z: number, xyzw: IAutoMoviePartFrame["xyzw"] = [0, 0, 0, 1]): IAutoMoviePartFrame => ({ xyz: [x, y, z], xyzw });

const block = (
  ports: Readonly<Record<string, IAutoMoviePartFrame>>,
  tip?: IAutoMoviePartFrame,
): IAutoMoviePartLeaf => ({
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
    weight: { type: "measured", kg: 1 },
    color: "#808080",
    roughness: 0.5,
  },
  ports: Object.fromEntries(Object.entries(ports).map(([name, frame]) => [name, { frame, accepts: "both" }])),
  ...(tip && { sites: { tip: { frame: tip, surface: { type: "point" } } } }),
});

const joint = (
  type: "hinge" | "slide",
  use: string,
  from: string,
  range: readonly [number, number],
  home: number = 0,
  key?: string,
): IAutoMoviePartAxis => ({
  type,
  from: { use: "bed", name: from },
  to: { use, name: "seat", ...(key !== undefined && { key }) },
  range,
  home,
});

const make = (part: IAutoMoviePartAssembly) =>
  AutoMovieGeometryModel.assemblePart({ id: "machine", root: { part } });

/** Read the follower at each value of the leader. */
const follow = (
  part: IAutoMoviePartAssembly,
  leader: string,
  follower: string,
  values: readonly number[],
): readonly number[] => {
  const made = make(part);
  assert.ok(made.success, JSON.stringify(made));
  assert.equal(made.warnings, undefined);
  const reader = AutoMovieGeometryModel.preparePart(made.value, { ports: [], controls: [leader, follower] });
  assert.ok(reader.success);
  return values.map((value) => {
    const posed = reader.value.pose({ [leader]: value });
    assert.ok(posed.success, JSON.stringify(posed));
    return posed.value.values[follower]!;
  });
};

const [CRANK, ROD] = [0.3, 0.5];

/** A crank square to the way of its piston at rest, which stands 0.4 m from the axis then. */
const engine = (
  { crank = 0, piston = 0, coupling }: { readonly crank?: number; readonly piston?: number; readonly coupling?: IAutoMovieModelCoupling },
): IAutoMoviePartAssembly => ({
  type: "assembly",
  base: "bed",
  uses: {
    bed: { part: block({ axle: at(0, 0, 0), rail: at(0.4, 0, 0, ASIDE) }) },
    crank: { part: block({ seat: at(0, 0, 0) }, at(0, 0, -CRANK)) },
    piston: { part: block({ seat: at(0, 0, 0) }) },
  },
  joins: {
    crank: joint("hinge", "crank", "axle", [crank - 60, crank + 60], crank),
    piston: joint("slide", "piston", "rail", [piston - 0.4, piston + 0.4], piston),
  },
  controls: { crank: { joint: "crank" }, piston: { joint: "piston" } },
  sites: { pin: { use: "crank", name: "tip" } },
  rig: { couplings: [coupling ?? {
    type: "linkage", id: "rod", leader: { of: "crank" }, follower: { of: "piston" },
    point: { part: "piston" }, against: { part: "crank", contact: "tip" },
  }] },
});

/** The crank's pin stands at (-r sin t, -r cos t), and the piston on the line of the axis. */
const driven = (turn: number): number => {
  const t: number = turn * (Math.PI / 180);
  const across: number = CRANK * cosBinary64(t);
  return -CRANK * sinBinary64(t) + Math.sqrt(ROD * ROD - across * across) - 0.4;
};

/** Straight rod distance between the crank pin at `turn` and the piston at displacement `slide`. */
const rodLength = (turn: number, slide: number): number => {
  const t: number = turn * (Math.PI / 180);
  return Math.hypot(slide + 0.4 + CRANK * sinBinary64(t), CRANK * cosBinary64(t));
};

test("a linkage of a part keeps its rod, from whatever value both joints rest at", (): void => {
  const turns: readonly number[] = [-60, -37, 0, 23.5, 60];
  for (const [within, pistonBound, explicit] of [
    [1e-5, 1.3e-5, false],
    [1e-6, 1.3e-6, true],
  ] as const) {
    const coupling: IAutoMovieModelCoupling | undefined = explicit
      ? {
          type: "linkage", id: "rod", leader: { of: "crank" }, follower: { of: "piston" },
          point: { part: "piston" }, against: { part: "crank", contact: "tip" }, within,
        }
      : undefined;
    for (const [crank, piston] of [[0, 0], [30, 0.2]] as const)
      for (const [index, value] of follow(engine({ crank, piston, ...(coupling !== undefined ? { coupling } : {}) }), "crank", "piston", turns.map((turn) => crank + turn)).entries()) {
        const turn: number = turns[index]!;
        const slide: number = value - piston;
        // Default linkage within is 1e-5 m (explicit within: 1e-6 m), which the slant of the rod
        // (0.5 / sqrt(0.5^2 - 0.3^2) = 5/4) amplifies to 1.25 * within <= 1.3 * within at most.
        assert.ok(nclose(value, piston + driven(turn), pistonBound), `within=${within} ${turn}: ${value}`);
        // Independently check actual rod-length error against the declared/explicit within contract.
        assert.ok(
          Math.abs(rodLength(turn, slide) - ROD) <= within + 1e-12,
          `within=${within} ${turn}: rod ${rodLength(turn, slide)} vs ${ROD}`,
        );
      }
  }
});

test("a linkage of a part reaches a joint inside a use by what that use publishes", (): void => {
  const inner: IAutoMoviePartAssembly = { ...engine({}), rig: {}, controls: { turn: { joint: "crank" } }, ports: { rail: { use: "bed", name: "rail" } } };
  const outer = (within?: number): IAutoMoviePartAssembly => ({
    type: "assembly",
    base: "bed",
    uses: { bed: { part: { ...inner, uses: { ...inner.uses } } }, piston: { part: block({ seat: at(0, 0, 0) }) } },
    joins: { slide: joint("slide", "piston", "rail", [-0.4, 0.4]) },
    controls: { turn: { use: "bed", name: "turn" }, slide: { joint: "slide" } },
    rig: { couplings: [{
      type: "linkage", id: "rod", leader: { of: "turn" }, follower: { of: "slide" }, point: { part: "piston" }, against: { part: "bed", contact: "pin" },
      ...(within !== undefined ? { within } : {}),
    }] },
  });
  const [value] = follow(outer(), "turn", "slide", [-37]);
  assert.ok(nclose(value!, driven(-37), 1.3e-5), `${value}`);
  assert.ok(Math.abs(rodLength(-37, value!) - ROD) <= 1e-5 + 1e-12, `default rod ${rodLength(-37, value!)}`);
  const [tightValue] = follow(outer(1e-6), "turn", "slide", [-37]);
  assert.ok(nclose(tightValue!, driven(-37), 1.3e-6), `tight ${tightValue}`);
  assert.ok(Math.abs(rodLength(-37, tightValue!) - ROD) <= 1e-6 + 1e-12, `tight rod ${rodLength(-37, tightValue!)}`);
});

test("a pickup of a part waits for the other copy and then goes along with it", (): void => {
  const blind: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "bed",
    uses: {
      bed: { part: block({ low: at(0, 0, 0), high: at(0, 0.1, 0) }) },
      slat: { part: block({ seat: at(0, 0, 0) }), copies: [{ key: "a" }, { key: "b" }] },
    },
    joins: { low: joint("slide", "slat", "low", [0, 0.5], 0, "a"), high: joint("slide", "slat", "high", [1, 1.5], 1, "b") },
    controls: { low: { joint: "low" }, high: { joint: "high" } },
    rig: { couplings: [{
      type: "pickup", id: "stack", leader: { of: "low" }, follower: { of: "high" }, point: { part: "slat[a]" }, against: { part: "slat[b]" }, gap: 0.004,
    }] },
  };
  for (const [index, value] of follow(blind, "low", "high", [0, 0.05, 0.3, 0.5]).entries())
    assert.ok(nclose(value, [1, 1, 1.204, 1.404][index]!, 1e-12), `${index}: ${value}`);
});

test("a passing of a part opens behind the slider", (): void => {
  const zipper: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "bed",
    uses: {
      bed: { part: block({ rail: at(0, 0, 0, ASIDE), hinge: at(0, 0, 0) }) },
      slider: { part: block({ seat: at(0, 0, 0) }) },
      lip: { part: block({ seat: at(0, 0, 0) }) },
    },
    joins: { slider: joint("slide", "slider", "rail", [0, 0.4]), lip: joint("hinge", "lip", "hinge", [0, 40]) },
    controls: { slider: { joint: "slider" }, lip: { joint: "lip" } },
    rig: { couplings: [{
      type: "passing", id: "teeth", leader: { of: "slider" }, follower: { of: "lip" },
      point: { part: "slider" }, plane: { part: null, offset: { x: 0.1 }, turn: { z: -90 } }, over: 0.1,
    }] },
  };
  for (const [index, value] of follow(zipper, "slider", "lip", [0.05, 0.15, 0.3]).entries())
    assert.ok(nclose(value, [0, 20, 40][index]!, 1e-9), `${index}: ${value}`);
});

test("tells a point that a part does not have, and leaves the coupling out", (): void => {
  const rod = { type: "linkage", id: "rod", leader: { of: "crank" }, follower: { of: "piston" }, point: { part: "piston" }, against: { part: "crank", contact: "tip" } } as const;
  for (const [coupling, reason] of [
    [{ ...rod, against: { part: "crank", align: { z: "min" } } }, /does not read the "align"/],
    [{ ...rod, against: { part: "crank", contact: "toe" } }, /"crank" has no port or public site "toe"/],
    [{ ...rod, against: { part: "shaft" } }, /no part "shaft"/],
    [{ ...rod, against: { part: null, contact: "toe" } }, /no public site or joint "toe"/],
    [{ ...rod, against: { part: { path: ["crank", "web"] } } }, /never what stands in it/],
    [{ ...rod, against: { part: "crank", facing: { out: { x: 0, y: 1, z: 0 }, along: { to: { part: "bed" } } } } }, /not the part "bed"/],
    // Both points ride the crank, so nothing moves the piston.
    [{ ...rod, point: { part: null, contact: "pin" } }, /must move the point/],
  ] as const) {
    const made = make(engine({ coupling: coupling as IAutoMovieModelCoupling }));
    assert.ok(!made.success && made.value !== null);
    assert.equal(made.errors.length, 1);
    assert.deepEqual(made.errors[0]!.segments, ["root", "rig", "couplings", 0]);
    assert.match(JSON.stringify(made.errors[0]).replaceAll("\\\"", "\""), reason);
    assert.equal(made.value.statedRig, null);
  }
});
