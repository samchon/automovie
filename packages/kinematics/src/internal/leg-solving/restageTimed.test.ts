import type { IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { silenceStatements } from "../staging-opening/silenceStatements";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { IPasses } from "./IPasses";
import { passesAside } from "./passesAside";
import { restageTimed } from "./restageTimed";

const [DRIVES, STANDS]: readonly [number, number] = [3, 4];
const DRIVE = createDrive([meetAt("stands", spanOf(atMoment("begin"), atMoment("end")), onBody("cart", "top"), onBody("crate", "under"))]);

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

describe("Another form of a staging at the seconds that are known", (): void => {
  test("a silent way leads nothing, and a silent contact holds nothing", (): void => {
    withTimed(DRIVE, (timed) => {
      const still = valueOf(restageTimed(timed, silenceStatements(timed.staging, new Set([DRIVES]))));
      assert.deepEqual([timed.ways.length, still.ways.length], [1, 0]);
      assert.equal(still.schedule.seconds, timed.schedule.seconds);
      const loose = valueOf(restageTimed(timed, silenceStatements(timed.staging, new Set([STANDS]))));
      assert.equal(loose.ways[0], timed.ways[0]);
      assert.notDeepEqual(loose.holders, timed.holders);
    });
  });

  test("the phases are those of a whole cut, which nobody asks for", (): void => {
    withTimed(DRIVE, (timed) => {
      const staging = silenceStatements(timed.staging, new Set([STANDS]));
      const { seconds, missed } = timed.schedule;
      const { value: whole } = timed.passes.cutPhases({ staging, seconds, missed });
      const cutPhases: IPasses["cutPhases"] = () => assert.fail("nothing reads what a cut tells here");
      const loose = valueOf(restageTimed({ ...timed, passes: { ...timed.passes, cutPhases } }, staging));
      assert.deepEqual(loose.schedule, whole);
      assert.notDeepEqual(loose.schedule.phases, timed.schedule.phases);
    });
  });

  test("the same staging gives the same answer", (): void => {
    withTimed(DRIVE, (timed) => assert.equal(valueOf(restageTimed(timed, timed.staging)), timed));
  });
});

describe("The services for a movement that nobody sees", (): void => {
  test("its answers have names of their own, and its findings go nowhere", (): void => {
    withTimed(DRIVE, ({ passes, staging }) => {
      const units: string[] = [];
      const told: unknown[] = [];
      const findReads: IPasses["findReads"] = (unit, props) => {
        units.push(unit);
        return passes.findReads(unit, props);
      };
      const aside: IPasses = passesAside({ ...passes, findReads, tell: (finding) => told.push(finding) }, "/aside");
      valueOf(aside.findReads("drive", { staging }));
      aside.tell({} as IPasses.IFinding);
      assert.deepEqual([units, told], [["drive/aside"], []]);
    });
  });
});
