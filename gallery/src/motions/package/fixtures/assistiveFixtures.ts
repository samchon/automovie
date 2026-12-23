import { AutoMovieArchetypeLongCane, AutoMovieArchetypeWheelchair } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionPerformance } from "@automovie/interface";
import { AutoMovieMotionHumanAssistive as Assistive } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { at, chair, fixture, inHand, sit, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/assistiveFixtures.ts", line: 1, column: 1,
};

/** The performer moves from a dining chair to a locked wheelchair at the left, then lets the brakes off; and walks with a long cane. */
export function assistiveFixtures(): readonly MotionFixture[] {
  const gained = act("wheelchairIndependentTransfer", {
    wheelchair: "wheelchair", direction: "intoChair", transferSide: "left", edge: 0.14, lift: 0.04, ...Assistive.TRANSFER,
    stance: { left: world(0.35, 0, 0.42), right: world(0.12, 0, 0.42) },
    destination: {
      seat: siteOf("chair", "seat"),
      hand: { type: "proportional", of: siteOf("chair", "seat"), axes: "of", x: { metres: -0.12 }, z: { metres: -0.1 } },
    },
  });
  return [
    work({ props: [chair(), wheelchair()], before: [sit("chair")], play: gained }),
    work({
      props: [chair(), wheelchair()], before: [sit("chair"), gained],
      play: act("wheelchairSelfPropel", {
        mode: "releaseLocks", wheelchair: "wheelchair", travel: 22, order: "together",
        seconds: { reach: 0.8, throw: 0.3, settle: 0.2, withdraw: 0.7 },
      }),
    }),
    work({
      props: [inHand("cane", AutoMovieArchetypeLongCane.create({
        location: LOCATION, id: "cane", length: 1.32, diameter: 0.012, mass: 0.25, gripLength: 0.2, gripDiameter: 0.026,
      }, 1), "right", "grip")],
      play: act("whiteCaneSweepWalk", {
        cane: "cane", hand: "right", technique: "constantContact", lead: "left", aheadMetres: 0.9,
        steps: [0.45, 1, 1.55, 1.55].map((z) => world(0, 0, z)), seconds: { ready: 0.8, step: 0.6, settle: 0.4 },
      }),
    }),
  ];
}

/** Its brakes are on, its near armrest is off the sockets and it is turned toward the other chair. */
function wheelchair(): IAutoMovieMotionPerformance.IProp {
  return {
    ...fixture("wheelchair", AutoMovieArchetypeWheelchair.create({
      location: LOCATION, id: "wheelchair", kind: "selfPropelled", model: "ergo3-410-7",
      wheelLocks: true, swingAwayFootplates: true, removableArmrests: true,
    }, 1), at(0.68, 0, -0.05, -20)),
    travels: { leftWheelLock: 22, rightWheelLock: 22, rightArmRelease: 0.1 },
  };
}
