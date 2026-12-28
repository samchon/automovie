import type {
  AutoMovieViseme,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieRigPose,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { prepareHumanMasterSkin } from "../../../internal/test/skin-rig/prepareHumanMasterSkin";
import { useHumanTestSharedStore } from "../../../internal/test/skin-rig/useHumanTestSharedStore";
import { AutoMovieHumanSounds } from "../../../skeleton/rig/AutoMovieHumanSounds";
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
 * Pose an eight-vertex mouth. Its two rims meet at the corners and its
 * lining faces the air inside. Channel values come through the actual
 * inspection path. The fixture moves in metres and reports in millimetres.
 */
function prepareMouth() {
  let expected: Record<string, number> = {};
  const body = (gap: number): number[] => [
    0, 0, -0.025, 0, 0, 0, 0, -gap, 0, 0, 0, 0.025,
    0, 0.01, 0, 0, -0.02, 0, -0.04, 0.02, 0, -0.04, -0.02, 0,
  ];
  let channels: Record<string, number> = {};
  let poses: number = 0;
  let tongues: number = 0;
  let starts: number = 0;
  let positions: number = 0;
  let closed: number = 0;
  const prepared = {
    bodyMesh: {
      positions: body(0.002),
      indices: [
        0, 1, 4, 1, 3, 4, 2, 0, 5, 3, 2, 5,
        0, 1, 6, 1, 3, 6, 7, 0, 6, 6, 3, 7, 2, 0, 7, 3, 2, 7,
      ],
    },
    coordinates: Array.from({ length: 24 }, (_, i) => (i === 18 || i === 21 ? 1 : 0)),
    owners: ["head.mass", "mouth.sac"],
    instantiate: () => {
      ++starts;
      return {
        applyPose: ({ root, values }: IAutoMovieRigPose) => {
          ++poses;
          assert.equal(root, null);
          channels = Object.fromEntries(values.map(({ coordinate, value }) => [coordinate.of, value]));
          assert.equal(values.length, Object.keys(expected).length);
          assert.deepEqual(channels, expected);
          return { success: true };
        },
        positions: () => {
          ++positions;
          const gap: number = (0.002 + 0.01 * (channels.jawOpen ?? 0)) * (1 - (channels.mouthClose ?? 0));
          return Float64Array.from(body(gap));
        },
        partPositions: (part: string) => {
          assert.equal(part, "mouth.tongue");
          ++tongues;
          return Float64Array.of(-0.024 + 0.008 * (channels.tongueOut ?? 0), 0.003 * (channels.tongueTipUp ?? 0), 0.002);
        },
        dispose: () => { ++closed; },
      };
    },
  } as unknown as IAutoMovieHumanPreparedSkin;
  const inspection: IHumanVisemeInspection = prepareHumanVisemeInspection(prepared);
  return {
    measure(sound: AutoMovieViseme, beside: Record<string, number> = {}) {
      expected = {
        ...Object.fromEntries(AutoMovieHumanSounds[sound].map(({ of, value }) => [of, value])),
        ...beside,
      };
      return inspection.measure(sound, beside);
    },
    finish(count: number): void {
      inspection.dispose();
      assert.deepEqual([starts, poses, positions, tongues, closed], [1, count, count, count, 1]);
    },
  };
}

describe("the sounds of a prepared mouth", (): void => {
  test("each pose replaces the last on one mouth, including after a wide PP", (): void => {
    const probe = prepareMouth();
    const sounds = Object.keys(AutoMovieHumanSounds) as AutoMovieViseme[];
    assert.deepEqual(HUMAN_CAPTURE_VISEMES, sounds);
    const first = probe.measure("PP", { jawOpen: 1 });
    for (const sound of sounds.reverse()) {
      const findings = probe.measure(sound);
      assert.deepEqual(beyond(findings, "lip separation", false), [], sound);
      assert.deepEqual(findings[0]!.witness.measurements!.slice(0, 3).map(({ name, value, unit }) => [name, value, unit]),
        [["outside", 0, "vertices"], ["boundary", 0, "vertices"], ["penetration", 0, "mm"]], sound);
    }
    for (const jawOpen of [1, 0.5, 0.13, 0]) {
      const findings = jawOpen === 1 ? first : probe.measure("PP", { jawOpen });
      assert.deepEqual(beyond(findings, "lip separation", true), []);
      const gap = findings[0]!.witness.measurements!.find(({ name }) => name === "lip separation")!;
      assert.deepEqual([gap.value, gap.unit], [0, "mm"]);
    }
    probe.finish(sounds.length + 4);
  });

  test("a different mouth reports a missing seal in millimetres, then closes", (): void => {
    const probe = prepareMouth();
    for (const [jawOpen, distance] of [[0, 2], [1, 12]] as const) {
      const findings = probe.measure("PP", { jawOpen, mouthClose: 0 });
      const [gap] = beyond(findings, "lip separation", true);
      assert.deepEqual([gap!.value, gap!.unit, findings[0]!.code], [distance, "mm", "viseme.contact.failed"]);
    }
    assert.deepEqual(beyond(probe.measure("PP"), "lip separation", true), []);
    probe.finish(3);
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
  const inspection: IHumanVisemeInspection = prepareHumanVisemeInspection(prepared);
  try {
    return inspection.measure("PP");
  } finally {
    inspection.dispose();
  }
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
  assert.ok(measured.length > 0, `Nothing was measured: ${findings.map(({ code, message }) => `${code}: ${message}`).join("; ")}`);
  return measured.filter(({ value, limit }): boolean => Number(value) > Number(limit));
}
