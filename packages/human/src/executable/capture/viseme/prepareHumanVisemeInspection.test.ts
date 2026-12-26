import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { prepareHumanMasterSkin } from "../../../internal/test/skin-rig/prepareHumanMasterSkin";
import { useHumanTestSharedStore } from "../../../internal/test/skin-rig/useHumanTestSharedStore";
import { HUMAN_CAPTURE_VISEMES } from "./HUMAN_CAPTURE_VISEMES";
import type { IHumanVisemeInspection } from "./IHumanVisemeInspection";
import { prepareHumanVisemeInspection } from "./prepareHumanVisemeInspection";

describe("the sounds of a prepared person", (): void => {
  let inspection: IHumanVisemeInspection | undefined;
  useHumanTestSharedStore((): void => {
    inspection?.dispose();
  });

  beforeAll((): void => {
    inspection = prepareHumanVisemeInspection(
      prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman),
    );
  }, 900_000);

  test.each(HUMAN_CAPTURE_VISEMES)("%s keeps the tongue within the mouth", (sound): void => {
    assert.deepEqual(beyond(inspection!.measure(sound), "lip separation", false), []);
  });

  test.each([0, 0.13, 0.5, 1])("PP closes the lips with the jaw opened by %f", (jawOpen: number): void => {
    assert.deepEqual(beyond(inspection!.measure("PP", { jawOpen }), "lip separation", true), []);
  });
});

/**
 * A mouth of two rims from corner 0 to corner 3, one through 1 and the other through 2. Its lining runs back from the upper
 * lip to 6 and from the lower one to 7, so it stays open behind lips that touch.
 */
function inspectLips(
  lining: readonly number[], lower: number, tongue: readonly number[] = [],
): IAutoMovieInspectionDiagnostics.IFinding[] {
  const at = (y: number): number[] => [
    0, 0, -1, 0, 0, 0, 0, y, 0, 0, 0, 1,
    0, 1, 0, 0, -1, 0, -1, 0.5, 0, -1, -0.5, 0,
  ];
  const prepared = {
    bodyMesh: { positions: at(-0.02), indices: [0, 1, 4, 1, 3, 4, 2, 0, 5, 3, 2, 5, ...lining] },
    coordinates: Array.from({ length: 24 }, (_, i) => (i === 18 || i === 21 ? 1 : 0)),
    owners: ["head.mass", "mouth.sac"],
    instantiate: () => ({
      applyPose: () => ({ success: true }),
      positions: () => Float64Array.from(at(lower)),
      partPositions: () => Float64Array.from(tongue),
      dispose: () => {},
    }),
  } as unknown as IAutoMovieHumanPreparedSkin;
  return prepareHumanVisemeInspection(prepared).measure("PP");
}

/** The lining without its piece behind one half of the upper lip. */
const GAPPED: readonly number[] = [3, 1, 6, 0, 7, 6, 3, 6, 7, 0, 2, 7, 2, 3, 7];

test("PP measures how far the lips stand apart", (): void => {
  const lining: number[] = [1, 0, 6, ...GAPPED];
  // The lower lip lies on the upper one, then 0.01 m under it.
  for (const [lower, separation, code] of [
    [0, 0, "viseme.contact.measured"], [-0.01, 10, "viseme.contact.failed"],
  ] as const) {
    const [finding, ...more] = inspectLips(lining, lower);
    assert.deepEqual(more, []);
    assert.equal(finding!.code, code);
    assert.equal(finding!.witness.measurements!.find(({ name }) => name === "lip separation")!.value, separation);
  }
});

test("lips that cannot be told apart are a finding and no distance of 0", (): void => {
  // The lining lacks a piece at the upper lip, so the rim is no loop. Then it is missing whole.
  for (const lining of [GAPPED, []]) {
    const [tongue, lips, ...more] = inspectLips(lining, 0);
    assert.deepEqual(more, []);
    assert.equal(tongue!.code, "viseme.contact.measured");
    assert.deepEqual(tongue!.witness.measurements!.map(({ name }) => name), ["outside", "boundary", "penetration"]);
    assert.deepEqual([lips!.key, lips!.code, lips!.category], ["PP.lips", "viseme.lips.unavailable", "error"]);
    assert.deepEqual(lips!.witness, {});
  }
});

test("a tongue in a mouth without a lining is held by nothing", (): void => {
  const [tongue]: IAutoMovieInspectionDiagnostics.IFinding[] = inspectLips([], 0, [-0.5, 0, 0, -0.5, 0, 0.1]);
  assert.equal(tongue!.code, "viseme.contact.failed");
  assert.equal(tongue!.witness.measurements!.find(({ name }) => name === "boundary")!.value, 2);
});

/** The measurements beyond their limit, of the one named or of all others. */
function beyond(
  findings: readonly IAutoMovieInspectionDiagnostics.IFinding[],
  name: string,
  only: boolean,
): IAutoMovieInspectionDiagnostics.IMeasurement[] {
  const measured: IAutoMovieInspectionDiagnostics.IMeasurement[] =
    findings.flatMap(({ witness }) => witness?.measurements ?? [])
      .filter((one: IAutoMovieInspectionDiagnostics.IMeasurement): boolean => (one.name === name) === only);
  assert.ok(measured.length > 0);
  return measured.filter(({ value, limit }): boolean => Number(value) > Number(limit));
}
