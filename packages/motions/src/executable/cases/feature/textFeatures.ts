import { AutoMovieArchetypePhone } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanFingerActs } from "../../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { region, siteAt, still, touches, workCase } from "./workCase";

const { FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

/**
 * A reply is typed with the right thumb on a phone in the left hand: the pad is on each
 * key at its tap and off the glass before the next, and the phone stays in its hand.
 */
export function textFeatures(): readonly IMotionFeatureCase[] {
  return [workCase({
    name: "finger-text-reply",
    props: [socialActCase.inHand("phone", AutoMovieArchetypePhone.create({ location: here(), id: "phone" }, 1), "left", "grip")],
    before: [AutoMovieMotionHumanHandling.bring({
      width: 0, hold: 0.2, approach: 0.5,
      hands: { left: { prop: "phone", site: "screen", target: { type: "world", transform: SCREEN } } },
    })],
    play: AutoMovieMotionHumanFingerActs.text({
      held: {
        prop: "phone", screen: "screen",
        wrist: { position: { x: 0.088, y: 0.035, z: 0.063 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      taps: [tap(0), tap(1), tap(2)], settle: 0.35,
    }),
    promises: [
      actingOrder("tap1", "tap1Released", "tap1Lifted", "tap2", "tap2Lifted", "tap3", "tap3Lifted"),
      ...KEYS.flatMap(({ x, z }, i): IMotionFeaturePromise[] => {
        const down = actingDuring(`tap${i + 1}`, `tap${i + 1}Released`);
        const off = { point: region("thumbPadRight"), of: siteAt("phone", "screen") } as const;
        return [
          // The screen faces the person, its right side is the person's and its keys lie low on it.
          { type: "past", ...off, along: RIGHT, minimum: x - SITE, maximum: x + SITE, during: down },
          { type: "past", ...off, along: DOWN, minimum: z - SITE, maximum: z + SITE, during: down },
          { type: "past", ...off, along: BACK, minimum: -SITE, maximum: SITE, during: down },
          {
            type: "past", ...off, along: BACK, minimum: HOVER - SITE, maximum: HOVER + SITE,
            during: actingAt(`tap${i + 1}Lifted`),
          },
        ];
      }),
      touches("left", "phone", true, actingDuring("start", "end")),
      still("phone", "screen", "start", "end"),
    ],
  })];
}

const RIGHT = { x: -1, y: 0, z: 0 } as const;
const DOWN = { x: 0, y: -1, z: 0 } as const;
const BACK = { x: 0, y: 0, z: -1 } as const;

/** The screen a forearm ahead of the chest, facing it. */
const SCREEN: IAutoMovieRigidTransform = {
  position: { x: 0.04, y: 1.22, z: 0.39 },
  rotation: AutoMovieGeometryMath.quaternionFromBasis(RIGHT, BACK, DOWN),
};

/** Metres of each key right of and below the middle of the screen. */
const KEYS = [{ x: 0.016, z: 0.016 }, { x: 0.001, z: 0.021 }, { x: 0.013, z: 0.031 }] as const;

/** Metres of the lifted pad over the glass. */
const HOVER = 0.012;

function tap(index: 0 | 1 | 2): AutoMovieMotionHumanFingerActs.IThumbTap {
  const { x, z } = KEYS[index];
  const over = (y: number) => ({
    type: "offset", of: { type: "site", entity: "phone", site: "screen" },
    transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  }) as const;
  return { side: "right", key: over(0), hover: over(HOVER), approach: 0.28, dwell: 0.09, lift: 0.15 };
}
