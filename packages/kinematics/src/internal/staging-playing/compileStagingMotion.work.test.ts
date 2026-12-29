import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsStagingPlaying } from "../../services/AutoMovieKinematicsStagingPlaying";
import { bindPasses } from "../test/bindPasses";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { compileStagingMotion } from "./compileStagingMotion";

describe("Staging compilation demand-first rig opening", (): void => {
  test.each([8, 16])("keys a drawn rig once for %i repeated references and matches a separate copy by scope", (count) => {
    const cube = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
    let reads = 0;
    const shared = {
      type: "reference", target: "rig", id: "box",
      get scope() {
        ++reads;
        return [{ type: "group", id: "a:b/c" }];
      },
    } as const;
    const references = [
      { ...shared },
      { ...shared, scope: [{ type: "group:a", id: "b/c" }] },
      { ...shared, scope: [{ type: "group", id: "a:b" }, { type: "group", id: "c" }] },
      ...Array.from({ length: count }, () => shared),
    ];
    const bodies = references.map((rig, i) => ({
      ...placeBody("box-" + i, cube, {
        place: { position: { x: i, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
      }, true),
      rig,
    }));
    // The independent scan for names visits every body, including its reference.
    const { named } = AutoMovieKinematicsRigAdmission;
    let nameReads = 0;
    using names = vi.spyOn(AutoMovieKinematicsRigAdmission, "named").mockImplementation((staging) => {
      const before = reads;
      const result = named(staging);
      nameReads += reads - before;
      return result;
    });
    const drawn: boolean[] = [];
    reads = 0;
    const result = compileStagingMotion({
      passes: bindPasses(),
      staging: {
        ...TRIAL_SETTING, id: "shared", bodies, clearance: null, end: atMoment("end"),
        statements: [
          momentAt("begin", 0), momentAt("end", 1),
          {
            type: "meeting", id: "clear", during: spanOf(atMoment("begin"), atMoment("end")),
            a: { bodies: ["box-3"] },
            b: { bodies: bodies.slice(4).map(({ id }) => id) },
            law: { type: "clear" },
          },
        ],
      },
      continues: null,
      rig: (_, options) => {
        drawn.push(options?.drawn ?? false);
        return { success: true, value: cube };
      },
    });
    assert.ok(result.success);
    assert.deepEqual(drawn, [true, false, false, ...Array<boolean>(count).fill(true)]);
    assert.equal(names.mock.calls.length, 1);
    assert.equal(reads - nameReads, 1);
  });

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

  test("public play A -> localized edit reuses unchanged clearance intervals across editions and matches cold ordered results", (): void => {
    const cubeRig = (id: string) =>
      createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
    // Build a 3-body staging with two distinct clearance intervals [0, 1] and [1, 2]
    // (split by a meeting rule change on [1, 2]). Editing only `slider`'s x position in [1, 2]
    // leaves [0, 1] bit-for-bit unchanged across editions.
    const atX = (x: number) => ({
      place: { position: { x, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
    });
    const makeStaging = (lateX: number): IAutoMovieStaging => ({
      ...TRIAL_SETTING,
      id: "cross-edition-clearance",
      end: atMoment("end"),
      clearance: { margin: 0.1 },
      bodies: [
        placeBody("a", cubeRig("a"), atX(0), true),
        placeBody("b", cubeRig("b"), atX(0.25), true),
        placeBody("slider", cubeRig("slider"), atX(0.52), true),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("mid", 1),
        momentAt("end", 2),
        {
          type: "meeting",
          id: "late-clear",
          during: spanOf(atMoment("mid"), atMoment("end")),
          a: { bodies: ["a"] },
          b: { bodies: ["b"] },
          law: { type: "clear", margin: 0.08 },
        },
        {
          type: "path",
          id: "slide",
          during: spanOf(atMoment("mid"), atMoment("end")),
          pace: { type: "eased" },
          course: {
            type: "points",
            frame: onBody("slider"),
            in: TRIAL_WORLD,
            attitude: { type: "free" },
            points: [
              { place: { x: 0.52, y: 0.1, z: 0 } },
              { place: { x: lateX, y: 0.1, z: 0 } },
            ],
          },
        },
      ],
    });
    const runPublic = (
      staging: IAutoMovieStaging,
      before?: AutoMovieKinematicsStagingPlaying.IPlayed | null,
    ) => {
      const base = bindPasses();
      const provedIntervals: { readonly start: number; readonly end: number }[] = [];
      const passes = {
        ...base,
        measureClearances(
          unit: string,
          props: Parameters<typeof base.measureClearances>[1],
        ) {
          const ground = props.ground;
          if (!ground) return base.measureClearances(unit, props);
          ground.open(props.pieces);
          const pairs = ground.pairs;
          return base.measureClearances(unit, {
            ...props,
            ground: {
              ...ground,
              pairs: {
                ...pairs,
                shapes: {
                  ...pairs.shapes,
                  proveOver(bodies) {
                    const prove = pairs.shapes.proveOver(bodies);
                    return (asked) => {
                      provedIntervals.push({
                        start: asked.domain[0]!.from,
                        end: asked.domain[0]!.to,
                      });
                      return prove(asked);
                    };
                  },
                },
              },
            },
          });
        },
      };
      const played = AutoMovieKinematicsStagingPlaying.play({
        before: before ?? null,
        passes,
        staging,
        continues: null,
        rig: () => assert.fail("inline rigs only"),
      });
      return { played, provedIntervals };
    };

    const editionA = runPublic(makeStaging(0.51));
    assert.ok(editionA.played.value !== null);
    assert.ok(
      editionA.provedIntervals.some((span) => span.start === 0 && span.end === 1),
      "cold edition A must prove [0, 1]",
    );
    assert.ok(
      editionA.provedIntervals.some((span) => span.start === 1 && span.end === 2),
      "cold edition A must prove [1, 2]",
    );

    // Independently rebuilt staging B editing only `slider` on [1, 2]:
    // public play reuses editionA's clearances for unchanged [0, 1], re-proves edited [1, 2],
    // and matches cold B's motion and ordered findings bit-for-bit.
    const warmB = runPublic(makeStaging(0.49), editionA.played.value);
    const coldB = runPublic(makeStaging(0.49));
    assert.ok(warmB.played.value !== null && coldB.played.value !== null);
    assert.equal(
      warmB.provedIntervals.some((span) => span.start === 0 && span.end === 1),
      false,
      `warm localized edit must reuse unchanged [0, 1] clearance proof, proved: ${JSON.stringify(warmB.provedIntervals)}`,
    );
    assert.equal(
      warmB.provedIntervals.some((span) => span.start === 1 && span.end === 2),
      true,
      `warm localized edit must re-prove changed [1, 2], proved: ${JSON.stringify(warmB.provedIntervals)}`,
    );
    assert.deepEqual(warmB.played.value.motion, coldB.played.value.motion);
    assert.deepEqual(warmB.played.value.findings, coldB.played.value.findings);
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
