import type { IAutoMovieHumanPreparedSkin, IAutoMovieHumanSkinInstance } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import type { IHumanSelfContact } from "../self-contact/IHumanSelfContact";
import type { IHumanSelfContactVerdict } from "../self-contact/IHumanSelfContactVerdict";
import { judgeHumanSelfContact } from "../self-contact/judgeHumanSelfContact";
import { prepareHumanSelfContact } from "../self-contact/prepareHumanSelfContact";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { prepareHumanMasterPackedSurface } from "../test/skin-rig/prepareHumanMasterPackedSurface";
import { stateHumanValues } from "../test/skin-rig/stateHumanValues";
import { useHumanTestSharedStore } from "../test/skin-rig/useHumanTestSharedStore";
import { HUMAN_SKIN_ACCURACY } from "./HUMAN_SKIN_ACCURACY";
import { bindRegisteredHumanSkin } from "./bindRegisteredHumanSkin";

const { averageWoman, heavyMan } = HUMAN_TEST_PEOPLE;

/** Rest, and then usual positions of one region each, inside the ranges of the joints. */
const POSES: Readonly<Record<string, Parameters<typeof stateHumanValues>[0]>> = {
  rest: {},
  blink: { eyeBlinkLeft: 1, eyeBlinkRight: 1 },
  smile: { mouthSmileLeft: 1, mouthSmileRight: 1 },
  openJaw: { jawOpen: 1 },
  neckTurn: { neck: { twist: 25 }, head: { twist: 45 } },
  neckDown: { neck: { flexion: 30 }, head: { flexion: 25 } },
  neckBack: { neck: { flexion: -30 }, head: { flexion: -20 } },
  // Both arms hang straight down, as a person stands. The skin is bound with them held away.
  armDown: {
    leftUpperArm: { x: 0, y: 0, twist: 0 }, leftLowerArm: { flexion: 0 },
    rightUpperArm: { x: 0, y: 0, twist: 0 }, rightLowerArm: { flexion: 0 },
  },
  armForward: { rightUpperArm: { x: 90 } },
  armAside: { rightUpperArm: { y: 90 } },
  elbowBent: { rightLowerArm: { flexion: 140 } },
  forearmTurned: { rightLowerArm: { twist: 80 } },
  wristDown: { rightHand: { flexion: 60 } },
  wristUp: { rightHand: { flexion: -60 } },
  seated: { rightUpperLeg: { flexion: 90 }, rightLowerLeg: { flexion: 90 } },
  kneeBent: { rightLowerLeg: { flexion: 130 } },
  toesDown: { rightFoot: { flexion: -40 } },
  trunkBent: { spine: { flexion: 40 }, chest: { flexion: 25 } },
};

useHumanTestSharedStore();

describe.each(Object.entries({ averageWoman, heavyMan }))("the finished skin of the %s", (_name, person): void => {
  let skin: IAutoMovieHumanPreparedSkin;

  beforeAll((): void => {
    const surface: ReturnType<typeof prepareHumanMasterPackedSurface> = prepareHumanMasterPackedSurface(person);
    skin = bindRegisteredHumanSkin(
      { ...surface, options: { ...surface.options, contact: true } }, "human-realistic",
    ).prepared;
  }, 900_000);

  test("rests and bends with no part deeper in another than its tissue gives way, and returns to rest", (): void => {
    const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
    try {
      const contact: IHumanSelfContact = prepareHumanSelfContact(skin);
      const rest: Float64Array = contact.place(instance);
      const defectsOf = (): IHumanSelfContactVerdict[] => {
        const inspection: ReturnType<IHumanSelfContact["inspect"]> = contact.inspect(instance);
        assert.ok(inspection.kind === "placed");
        return judgeHumanSelfContact(
          inspection.measurement.pairs, [], (pair) => contact.tissue(pair, inspection.positions),
        ).filter(({ verdict }) => verdict === "defect");
      };
      // What is as deep at rest is a fault of the form, told there and not again by each pose.
      // Where neither the rest nor the pose has a depth, the number of crossings says whether it grew.
      const formed: Map<string, NonNullable<IHumanSelfContactVerdict["pair"]>> = new Map();
      const faults: unknown[] = [];
      for (const [pose, angles] of Object.entries(POSES)) {
        const { warnings = [] } = instance.applyPose({ root: null, values: stateHumanValues(angles) });
        const found: readonly IHumanSelfContactVerdict[] = defectsOf();
        const defects = found.flatMap(({ regions, pair, places, limit }) => {
          const { crossings, depth } = pair!;
          const before: IHumanSelfContactVerdict["pair"] = formed.get(regions.join()) ?? null;
          if (before !== null && (depth === null || before.depth === null
            ? depth === before.depth && crossings <= before.crossings
            : depth <= before.depth + HUMAN_SKIN_ACCURACY)) return [];
          const vertex: number | undefined = places?.[0].vertex;
          return [{
            regions, crossings, depth, limit, before: before && { crossings: before.crossings, depth: before.depth },
            at: vertex === undefined ? null : Array.from(rest.subarray(3 * vertex, 3 * vertex + 3)),
          }];
        });
        if (pose === "rest") for (const { regions, pair } of found) formed.set(regions.join(), pair!);
        const missed: ReturnType<IAutoMovieHumanSkinInstance["missed"]> = instance.missed();
        if (warnings.length || defects.length || missed.length) faults.push({ pose, warnings, missed, defects });
      }
      instance.applyPose({ root: null, values: [] });
      assert.deepEqual(contact.place(instance), rest);
      assert.equal(faults.length, 0, JSON.stringify(faults));
    } finally {
      instance.dispose();
    }
  }, 900_000);
});
