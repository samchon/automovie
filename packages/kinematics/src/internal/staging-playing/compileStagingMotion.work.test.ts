import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { bindPasses } from "../test/bindPasses";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { atMoment } from "../test/trial/atMoment";
import { spanOf } from "../test/trial/spanOf";
import { compileStagingMotion } from "./compileStagingMotion";

describe("Staging compilation demand-first rig opening", (): void => {
  test.each([8, 16])("skips drawnBodies statement traversal across %i meetings when all bodies use inline rigs", (count): void => {
    const base = createBarrierStaging();
    let clearanceReads = 0;
    let lawReads = 0;
    const makeMeetings = (): IAutoMovieStagingStatement[] =>
      Array.from({ length: count }, (_, i) => ({
        type: "meeting" as const,
        id: `clear-${i}`,
        during: spanOf(atMoment("closed")),
        a: { bodies: ["ball"] },
        b: { bodies: ["ball"] },
        get law() {
          ++lawReads;
          return { type: "clear" as const };
        },
      }));

    // Inline path: all bodies supply inline rigs, so drawnBodies must never traverse statements.
    const inlineStaging: IAutoMovieStaging = {
      ...base,
      statements: [...base.statements, ...makeMeetings()],
      get clearance() {
        ++clearanceReads;
        return base.clearance;
      },
    };
    const inlineResult = compileStagingMotion({
      passes: bindPasses(),
      staging: inlineStaging,
      continues: null,
      rig: () => assert.fail("All rigs are inline."),
    });
    assert.ok(inlineResult.value !== null);
    const inlineClearanceReads = clearanceReads;
    const inlineLawReads = lawReads;

    // Positive control: identical statements with reference rigs MUST run drawnBodies
    // and pass drawn: true only for bodies referenced by the clear meetings.
    clearanceReads = 0;
    lawReads = 0;
    const seen = new Map<string, boolean>();
    const refBodies = base.bodies.map((body) => ({
      ...body,
      rig: { type: "reference" as const, target: "rig" as const, id: body.id },
    }));
    const rigById = new Map(base.bodies.map((body) => [body.id, body.rig]));
    const refStaging: IAutoMovieStaging = {
      ...base,
      bodies: refBodies,
      statements: [...base.statements, ...makeMeetings()],
      get clearance() {
        ++clearanceReads;
        return base.clearance;
      },
    };
    const refResult = compileStagingMotion({
      passes: bindPasses(),
      staging: refStaging,
      continues: null,
      rig: (ref, options) => {
        seen.set(ref.id, options?.drawn ?? false);
        const found = rigById.get(ref.id);
        return found && found.type === "rig"
          ? { success: true, value: found }
          : assert.fail(`unexpected rig ${ref.id}`);
      },
    });
    assert.ok(refResult.value !== null);
    assert.equal(seen.get("ball"), true);
    assert.equal(seen.get("barrier"), false);
    // Skipping drawnBodies avoids 1 staging.clearance read AND `count` meeting.law inspections.
    assert.equal(clearanceReads - inlineClearanceReads, 1);
    assert.equal(lawReads - inlineLawReads, count);
  });

  test("skips body rig scan in compileStagingMotion when staging.clearance is non-null", (): void => {
    const base = createBarrierStaging();
    let nullClearanceRigReads = 0;
    let setClearanceRigReads = 0;
    const wrapBodies = (bump: () => void) =>
      base.bodies.map((body) => {
        const rawRig = body.rig;
        return {
          ...body,
          get rig() {
            bump();
            return rawRig;
          },
        };
      });
    const rNull = compileStagingMotion({
      passes: bindPasses(),
      staging: { ...base, clearance: null, bodies: wrapBodies(() => { ++nullClearanceRigReads; }) },
      continues: null,
      rig: () => assert.fail("All rigs are inline."),
    });
    const rSet = compileStagingMotion({
      passes: bindPasses(),
      staging: { ...base, clearance: { margin: 0.01 }, bodies: wrapBodies(() => { ++setClearanceRigReads; }) },
      continues: null,
      rig: () => assert.fail("All rigs are inline."),
    });
    assert.ok(rNull.value !== null && rSet.value !== null);
    // With non-null clearance, compileStagingMotion must not pre-scan bodies[].rig before StagingOpening.
    assert.equal(
      nullClearanceRigReads - setClearanceRigReads,
      base.bodies.length,
      `expected ${base.bodies.length} fewer rig reads when clearance !== null, got null=${nullClearanceRigReads}, set=${setClearanceRigReads}`,
    );
  });
});
