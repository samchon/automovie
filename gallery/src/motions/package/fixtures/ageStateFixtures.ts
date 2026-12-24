import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import { AutoMovieMotionHumanAgeState as Age } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act, person, to }: typeof SceneBuild = SceneBuild;
const { AHEAD, UP, at, fixture, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/ageStateFixtures.ts", line: 1, column: 1,
};

/** The careful movements of old people and the playful ones of children. */
export function ageStateFixtures(): readonly MotionFixture[] {
  const armrests = { left: siteOf("chair", "leftArm"), right: siteOf("chair", "rightArm") } as const;
  const armchair = () => fixture("chair", AutoMovieArchetypeSeat.create({
    location: LOCATION, id: "chair", kind: "armchair", mass: 20, seatWidth: 0.48,
  }, 1), at(0, 0, -0.3));
  const { hop, tugSleeve, twirl } = Age.PLAYFUL;
  return [
    work({
      props: [armchair()],
      before: [act("seatedTransitionsSit", { seat: siteOf("chair", "seat"), descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5 })],
      play: act("elderlyCarefulTransitions", { ...Age.CAREFUL.rise, hands: armrests }),
    }),
    work({
      props: [armchair()],
      play: act("elderlyCarefulTransitions", { ...Age.CAREFUL.sit, hands: armrests, seat: { carrier: "chair", point: "seat" } }),
    }),
    work({ play: act("childPlayfulLocomotion", { ...hop, foot: "left", marks: [world(0.05, 0, 0.25), world(0.05, 0, 0.5), world(0.05, 0, 0.75)] }) }),
    work({ play: act("childPlayfulLocomotion", twirl) }),
    {
      // Someone small beside someone tall whose hand hangs within reach.
      name: "childPlayfulLocomotion",
      performers: [
        person("a", "f1", 0, 0, 0, [act("stand", { hold: 0.3 }), act("childPlayfulLocomotion", {
          ...tugSleeve, side: "right", approach: 0.7, cuff: {
            // The palm comes down on the cuff from the small one's side.
            type: "proportional", of: siteOf("b", "wristLeft"), axes: "world", facing: { y: UP, z: AHEAD },
          }, face: siteOf("b", "noseBridge"),
        })]),
        person("b", "m1", 0.1, 0.5, 180, [act("stand", { hold: 0.3 }), act("sleeveTugged", {
          tugs: tugSleeve.tugs, cycle: tugSleeve.cycle, recover: 0.8, give: { leftShoulder: [0, -5, 0], leftUpperArm: [8, 0, 0] },
        })]),
      ],
      props: [],
    },
    work({ play: act("toddlerWalk", { ...Age.TODDLER, to: to(0, 2) }) }),
    work({ play: act("plopDown", Age.PLOP) }),
  ];
}
