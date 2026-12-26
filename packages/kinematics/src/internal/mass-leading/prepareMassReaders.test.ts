import type { IAutoMovieStaging, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { supportRig } from "../test/support/supportRig";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { layWays } from "../way-playing/layWays";
import { ledInStep } from "./ledInStep";
import { moveMasses } from "./moveMasses";

test("one call reads the common mass once at each second, however many supports bear it", (): void => {
  const [one, two] = [countReads(["leftSole"]), countReads(["leftSole", "rightSole"])];
  const told: string = JSON.stringify({ one, two });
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
      baseOf("bows", "pair", during, [key("begin", 0), key("low", 10), key("end", 0)]),
    ],
  };
  const passes: IPasses = bindPasses();
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
  const ways = valueOf(layWays({ passes, ...declared }));
  const timed: ITimed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
  const step: number = timed.steps.findIndex((_, index) => ledInStep(timed, index).length > 0);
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
