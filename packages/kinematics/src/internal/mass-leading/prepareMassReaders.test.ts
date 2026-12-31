import type { IAutoMovieStaging, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { createContext } from "../motion-measuring/createContext";
import { layBase } from "../root-carrying/layBase";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { playSquat } from "../test/playSquat";
import { supportRig } from "../test/support/supportRig";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { layWays } from "../way-playing/layWays";
import { inertiaOf } from "./inertiaOf";
import { inertiaOfMasses } from "./inertiaOfMasses";
import { joinMasses } from "./joinMasses";
import { ledInStep } from "./ledInStep";
import { moveMasses } from "./moveMasses";
import { prepareMassReaders } from "./prepareMassReaders";
import { sweepMasses } from "./sweepMasses";

test("the same supports share mass readings only at the same signed time and side", (): void => {
  const { staging, pieces } = createContext(playSquat(), null);
  const base = bindPasses();
  let calls: number = 0;
  const passes: IPasses = {
    ...base,
    sweepTree: (props) => {
      if (props.want.mass) ++calls;
      return base.sweepTree(props);
    },
  };
  const prepare = prepareMassReaders({ staging, passes }, pieces);
  const read = prepare([1]);
  assert.equal(prepare(Int32Array.of(1)), read);
  assert.equal(prepare([1, 1]), read);
  assert.notEqual(prepare([0, 1]), prepare([1, 0]));
  for (const second of [-0, 0, 1, -0, 1, 0])
    for (const side of ["left", "right"] as const) {
      const { mass } = valueOf(read(second, side));
      assert.equal(mass.mass, 3);
      assert.equal(mass.centre.y, second === 1 ? -0.125 : 0);
      assert.equal(mass.velocity.y, 0);
    }
  assert.equal(calls, 6);
  const next = prepareMassReaders({ staging, passes }, pieces);
  assert.equal(valueOf(next([1])(0.5, "right")).mass.velocity.y, -0.1875);
  assert.equal(calls, 7);
});

test("a missing root prevents a partial reading of the common mass", (): void => {
  const { staging, pieces } = createContext(playSquat(), null);
  const prepare = prepareMassReaders(
    { staging, passes: bindPasses() },
    pieces.filter(({ body }) => body !== 1),
  );
  const result = prepare([1, 0])(0.5, "right");
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.kind, "missing");
  assert.deepEqual(result.errors[0]!.segments, ["bodies", 1]);
  assert.equal(result.errors[0]!.value, 0.5);
});

test("the inertia of a common mass follows from its reading, without another sweep", (): void => {
  const { staging, pieces } = createContext(playSquat(), null);
  const base = bindPasses();
  let calls: number = 0;
  const passes: IPasses = {
    ...base,
    sweepTree: (props) => {
      if (props.want.mass) ++calls;
      return base.sweepTree(props);
    },
  };
  // The poses come in the order of the bodies asked, and so do their masses.
  for (const bodies of [[1], [0, 1], [1, 0]]) {
    calls = 0;
    const { pose, masses, mass } = valueOf(prepareMassReaders({ staging, passes }, pieces)(bodies)(0.5, "right"));
    assert.deepEqual(pose.bodies.map(({ body }) => body), bodies);
    const inertia: Float64Array = inertiaOfMasses(masses, pose.bodies, 1);
    assert.equal(calls, bodies.length);
    assert.deepEqual(inertia, valueOf(inertiaOf(passes, staging, pose, 1)));
    assert.equal(calls, 2 * bodies.length);
    const full = valueOf(sweepMasses(base, staging, pose.bodies));
    assert.deepEqual(mass, joinMasses(full, pose.bodies));
    assert.deepEqual(inertia, inertiaOfMasses(full, pose.bodies, 1));
    for (const [index, one] of masses.entries()) {
      assert.equal(one.turning.length, 9);
      assert.ok(full[index]!.turning.length + full[index]!.derivative.length > one.turning.length);
    }
  }
});

test("the slides reverse at one position and give two different velocities at the same second", (): void => {
  const { staging, pieces } = createContext(playSquat(), null);
  const base = bindPasses();
  let calls = 0;
  const passes: IPasses = {
    ...base,
    sweepTree: (props) => {
      if (props.want.mass) ++calls;
      return base.sweepTree(props);
    },
  };
  const moving = pieces.map((piece) => piece.body !== 1 ? piece : {
    ...piece,
    coordinates: piece.coordinates.map((curve) => curve && ({
      ...curve, coefficients: Float64Array.of(0, -0.125, 0, 0, -0.125, 0.125, 0, 0),
    })),
  });
  const prepare = prepareMassReaders({ staging, passes }, moving);
  for (const side of ["right", "left", "right", "left"] as const) {
    const { mass, pose } = valueOf(prepare([1])(1, side));
    const rate = side === "right" ? 0.125 : -0.125;
    assert.equal(mass.mass, 3);
    assert.equal(mass.centre.y, -0.125);
    assert.equal(mass.velocity.y, rate);
    const rates = pose.bodies.find(({ body }) => body === 1)!.rates;
    assert.equal(rates?.length, 2);
    for (const value of rates!) near(value, rate, 1e-12, "slide velocity at reversal");
  }
  assert.equal(calls, 2);
});

test("a root kept on its stated way without any bearing asks for no common mass", (): void => {
  assert.deepEqual(countReads([]), { reads: 0, distinct: 0 });
});

test("one call reads the common mass once at each second, however many supports bear it", (): void => {
  const [one, two] = [countReads(["leftSole"]), countReads(["leftSole", "rightSole"])];
  const told: string = JSON.stringify({ one, two });
  assert.ok(one.distinct > 0, told);
  assert.ok(two.distinct > 10, told);
  assert.ok(two.reads - two.distinct <= 4, told);
});

/** Move the mass of a body that bows and rises over its soles, and count how often its mass is read. */
function countReads(soles: readonly string[]): { readonly reads: number; readonly distinct: number } {
  const during = spanOf(atMoment("begin"));
  const key = (moment: string, value: number) => ({ at: atMoment(moment), values: [{ of: "spine", axis: "x", value, rate: 0 }] });
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "bows", end: atMoment("end"),
    bodies: [placeGround(), placeBody("pair", supportRig(), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } } })],
    statements: [
      momentAt("begin", 0), momentAt("low", 0.4), momentAt("end", 1),
      ...soles.map((site) => meetAt(
        site, during, offsetFrom(onBody("ground", "floor"), { x: site === "leftSole" ? 0.125 : -0.125, y: 0, z: 0 }, turnBy("y", 0)), onBody("pair", site),
      )),
      baseOf("bows", "pair", during, [key("begin", 0), key("low", 10), key("end", 0)], soles.length === 0 ? {
        root: { keys: [{ at: atMoment("begin"), place: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } } }] },
      } : {}),
    ],
  };
  const passes: IPasses = bindPasses();
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
  const ways = valueOf(layWays({ passes, ...declared }));
  const timed: ITimed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
  const step: number = soles.length === 0
    ? timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 1))
    : timed.steps.findIndex((_, index) => ledInStep(timed, index).length > 0);
  assert.ok(step >= 0);
  const first = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
  const seen: string[] = [];
  const counted: ITimed = {
    ...timed,
    passes: {
      ...passes,
      sweepTree: (props) => {
        const { root, velocity, values, rates } = props.pose;
        if (props.want.mass) seen.push(JSON.stringify([root, velocity, [...values], [...rates ?? []]]));
        return passes.sweepTree(props);
      },
    },
  };
  valueOf(moveMasses(counted, first, first.pieces, step, [], [], ""));
  return { reads: seen.length, distinct: new Set(seen).size };
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
