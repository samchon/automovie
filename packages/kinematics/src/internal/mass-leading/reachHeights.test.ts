import type {
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBarLink } from "../test/trial/createBarLink";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { layWays } from "../way-playing/layWays";
import { findMassGroups } from "./findMassGroups";
import { ledInStep } from "./ledInStep";
import { reachHeights } from "./reachHeights";

/** A mast on one hinged foot, on which a weight of 8 of its 10 kilograms slides up. */
const createMastRig = (): IAutoMovieRig => {
  const bar = (id: string, from: number, to: number, mass: number) =>
    createBarLink({
      id, from: { x: 0, y: from, z: 0 }, to: { x: 0, y: to, z: 0 }, radius: 0.05, material: "surface", mass, centre: 0.5, gyration: 0.3,
    });
  return {
    type: "rig", id: "mast",
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [bar("trunk", 0, 0.6, 1), bar("foot", -0.1, 0, 1), bar("weight", 0.1, 0.3, 8)],
    joints: [
      {
        id: "ankle", parent: "trunk", child: "foot", frame: TRIAL_ORIGIN,
        motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -40, most: 40 }, rest: 0 }] },
      },
      {
        id: "lift", parent: "trunk", child: "weight", frame: TRIAL_ORIGIN,
        motion: { type: "axes", axes: [{ id: "rise", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 0.5 }, rest: 0 }] },
      },
    ],
    sites: [{
      id: "sole", material: "surface",
      surface: { type: "patch", outline: [{ x: -0.1, z: -0.1 }, { x: 0.1, z: -0.1 }, { x: 0.1, z: 0.1 }, { x: -0.1, z: 0.1 }] },
      on: { type: "link", id: "foot", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: turnBy("x", 180) } },
    }],
  };
};

/** The weight goes up by some metres while the mast stands. */
const lift = (rise: number): IAutoMovieStaging => {
  const during = spanOf(atMoment("begin"));
  const key = (moment: string, value: number) => ({ at: atMoment(moment), values: [{ of: "lift", axis: "rise", value, rate: 0 }] });
  return {
    ...TRIAL_SETTING, id: "lift", end: atMoment("end"),
    bodies: [
      placeGround(),
      placeBody("mast", createMastRig(), { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 2),
      meetAt("stands", during, onBody("ground", "floor"), onBody("mast", "sole")),
      baseOf("lifts", "mast", during, [key("begin", 0), key("end", rise)]),
    ],
  };
};

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** The heights that the mast allows its mass in its first phase. */
const heightsOf = (staging: IAutoMovieStaging): readonly [number, number] | null => {
  const passes: IPasses = bindPasses();
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
  const ways = valueOf(layWays({ passes, ...declared }));
  const timed: ITimed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
  const step: number = [...timed.steps.keys()].find((one) => ledInStep(timed, one).length > 0)!;
  const { pieces } = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
  const { groups } = valueOf(
    findMassGroups(timed, pieces, step, ledInStep(timed, step).map(({ body, interval }) => ({ body, interval, isLed: true }))),
  );
  return valueOf(reachHeights(timed, pieces, groups[0]!, groups[0]!.phases[0]!, { x: 0, y: 1, z: 0 }));
};

describe("The heights that the joints to the contacts allow a mass", (): void => {
  test("they hold at every second of the phase and not only at its first one", (): void => {
    // The foot is 0.1 m long. The mass lies 0.185 m above the root, and 0.8 m higher for each metre of the weight.
    for (const rise of [0, 0.4]) {
      const [least, most] = heightsOf(lift(rise))!;
      near(least, 0.185 - 0.1, 1e-3, "The least height");
      near(most, 0.185 + 0.8 * rise + 0.1, 1e-3, "The greatest height");
    }
  });

  test("a contact whose translation along up is open does not bound mass height", (): void => {
    const base: IAutoMovieStaging = lift(0);
    const openUp: IAutoMovieStaging = {
      ...base,
      statements: base.statements.map((one) =>
        one.type === "relation"
          ? { ...one, hold: { y: { type: "open" as const } } }
          : one,
      ),
    };
    assert.equal(heightsOf(openUp), null);
  });

  test("a held offset raises the reach bounds even before the site has moved", (): void => {
    const base: IAutoMovieStaging = lift(0.4);
    const raised: IAutoMovieStaging = {
      ...base,
      statements: base.statements.map((one) =>
        one.type === "relation"
          ? { ...one, hold: { x: { type: "open" }, y: { type: "held", value: 0.08 } } }
          : one,
      ),
    };
    const [least, most] = heightsOf(raised)!;
    near(least, 0.08 + 0.185 - 0.1, 1e-3, "The least height over the support");
    near(most, 0.08 + 0.185 + 0.8 * 0.4 + 0.1, 1e-3, "The greatest height over the support");
  });
});
