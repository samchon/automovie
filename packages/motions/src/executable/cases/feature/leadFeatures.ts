import { AutoMovieArchetypeDog } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanAnimalLeading } from "../../../templates/carrier/AutoMovieMotionHumanAnimalLeading";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A handler closes a hand on a dog's lead, keeps hold of it for the authored
 * time and lets it go; the hand closes for the authored time less its two
 * transitions, the grip only leads and carries nothing, and a lead the dog does
 * not have is refused on the `affordance` axis.
 */
export function leadFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...HOLDS.map(({ hand, duration, transition }): IMotionFeatureCase => {
      const side = hand === "right" ? "Right" : "Left";
      const grip = event("grip");
      const release = event("release");
      return {
        name: `lead-animal-hold-${hand}-${duration}s`,
        location: { file: "packages/motions/src/executable/cases/feature/leadFeatures.ts", line: 25, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        props: [dog(hand)],
        composition: lead({ on: "dog", hand, duration, transition }),
        promises: [
          { type: "order", instants: [grip, release] },
          // The hand holds from the grip to the release: the authored time
          // less the two transitions that close and open it.
          {
            type: "last",
            from: grip,
            to: release,
            minimum: duration - 2 * transition - ROUNDING,
            maximum: duration - 2 * transition + ROUNDING,
          },
          {
            type: "meet",
            a: { type: "site", prop: "dog", site: "lead" },
            b: { type: "socket", subject: "a", socket: `grip${side}` },
            during: { type: "between", from: grip, to: release },
          },
          {
            type: "contact",
            part: `${hand}Hand`,
            kind: "grip",
            with: "dog",
            open: true,
            during: { type: "between", from: grip, to: release },
          },
          {
            type: "contact",
            part: `${hand}Hand`,
            kind: "grip",
            with: "dog",
            open: false,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          },
        ],
      };
    }),
    {
      // The contract says `point` is the animal's affordance id for the lead,
      // and names no refusal axis. The refusal is on the affordance the author
      // gave: its value is that id, and the missing-affordance axis is the one
      // every grip service of the compiler uses.
      name: "lead-animal-without-the-lead",
      location: { file: "packages/motions/src/executable/cases/feature/leadFeatures.ts", line: 71, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [dog("right")],
      composition: lead({ on: "dog", hand: "right", point: "absent", duration: 2, transition: 0.5 }),
      promises: [{ type: "refuse", axis: "groups[0][0].props.affordance", value: "absent" }],
    },
  ];
}

/** The hands, how long each leads and how long its hand takes to close. */
const HOLDS: readonly {
  hand: "right" | "left";
  duration: number;
  transition: number;
}[] = [
  { hand: "right", duration: 2, transition: 0.5 },
  { hand: "right", duration: 3, transition: 0.75 },
  { hand: "left", duration: 2, transition: 0.5 },
];

/** Seconds of float rounding in a sum of phase lengths: the root of epsilon. */
const ROUNDING: number = Math.sqrt(Number.EPSILON);

/** An event of the lead. */
function event(name: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event: name, action: "leadAnimal" };
}

/** Stand, then lead the dog by the right hand. */
function lead(
  params: Parameters<typeof AutoMovieMotionHumanAnimalLeading.leadAnimal>[0]["params"],
): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/leadFeatures.ts", line: 106, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "leadAnimal",
      location: { file: "packages/motions/src/executable/cases/feature/leadFeatures.ts", line: 111, column: 7 },
      ...AutoMovieMotionHumanAnimalLeading.leadAnimal(params),
    });
}

/**
 * A collared dog with a straight lead, standing beside the handler on the side
 * of the leading hand with the lead running toward it: the dog's left is the
 * lead's side, so it faces the handler's way (right hand) or the opposite way
 * (left hand), the lead's 1.2 m length reaching the hand.
 */
function dog(hand: "right" | "left"): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "dog",
    location: { file: "packages/motions/src/executable/cases/feature/leadFeatures.ts", line: 125, column: 5 },
    subject: AutoMovieArchetypeDog.create({
        location: { file: "packages/motions/src/executable/cases/feature/leadFeatures.ts", line: 127, column: 9 },
        mass: AutoMovieArchetypeDog.REFERENCE.mass,
        collar: { width: 0.03, thickness: 0.005, leadLength: 1.2, leadRadius: 0.005 },
      }),
    frame: hand === "right"
      ? { position: { x: -0.75, y: 0, z: 0.05 }, rotation: AutoMovieGeometryQuaternion.identity() }
      : { position: { x: 0.75, y: 0, z: 0.05 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
  });
}
