import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieArchetypeCraftTool } from "@automovie/archetypes";

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { FamilyCaseKit } from "../FamilyCaseKit";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * Two held needles are brought so that each tip arrives on its stated frame and
 * stays there for the hold.
 */
export function bringFeatures(): readonly IMotionFeatureCase[] {
  const measure = FamilyCaseKit.body("m-average").body.measure;
  const bench: number = measure.shoulderHeight - measure.upperArm - 0.15;
  const resting = needle("resting", { x: 0.25, y: bench, z: 0.3 });
  const working = needle("tool", { x: -0.25, y: bench, z: 0.3 });
  // The shafts cross at a right angle before the chest, at elbow height.
  const crossing: IAutoMovieVector3 = {
    x: 0,
    y: measure.shoulderHeight - measure.upperArm,
    z: 0.5,
  };
  const turn = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const opened: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    crossing,
    AutoMovieGeometryQuaternion.rotateVector(turn(-45), { x: 0.02, y: 0.03, z: -0.04 }),
  );
  const present = (
    tool: IAutoMovieMotionPerformance.IProp,
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): AutoMovieMotionHumanHandling.IBringHand => ({
    prop: tool.id,
    site: "tip",
    target: {
      type: "world",
      transform: {
        position,
        rotation: AutoMovieGeometryQuaternion.multiply(
          rotation,
          tool.affordances!.find((a) => a.id === "tip")!.frame.rotation,
        ),
      },
    },
  });
  const arrived: IMotionFeatureCase.IEvent = {
    type: "event",
    subject: "a",
    event: "brought",
    action: "bring",
  };
  const tipOn = (
    prop: string,
    point: IAutoMovieVector3,
  ): IMotionFeatureCase["promises"][number] => ({
    type: "meet",
    a: { type: "site", prop, site: "tip" },
    b: { type: "world", point },
    during: { type: "at", instants: [arrived, { type: "film", bound: "end" }] },
  });
  const take = (prop: string, hand: AutoMovieHumanSide) => ({
    id: "pickUp-" + hand,
    location: { file: "packages/motions/src/executable/cases/feature/bringFeatures.ts", line: 74, column: 5 },
    ...AutoMovieMotionHumanHandling.pickUp({
      prop,
      handle: "grip",
      hand,
      use: { tip: "tip", line: "forearm" as const },
    }),
  });
  return [
    {
      name: "handling-bring-needle-tips",
      location: { file: "packages/motions/src/executable/cases/feature/bringFeatures.ts", line: 85, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [resting, working],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "stand",
          location: { file: "packages/motions/src/executable/cases/feature/bringFeatures.ts", line: 91, column: 11 },
          ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
        })
        .play(take("resting", "left"))
        .play(take("tool", "right"))
        .play({
          id: "bring",
          location: { file: "packages/motions/src/executable/cases/feature/bringFeatures.ts", line: 98, column: 11 },
          ...AutoMovieMotionHumanHandling.bring({
            hands: {
              left: present(resting, crossing, turn(-45)),
              right: present(working, opened, turn(45)),
            },
            hold: 0.5,
          }),
        }),
      promises: [tipOn("resting", crossing), tipOn("tool", opened)],
    },
  ];
}

/** A stock knitting needle lying on the bench. */
function needle(
  subject: string,
  at: IAutoMovieVector3,
): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: subject,
    location: { file: "packages/motions/src/executable/cases/feature/bringFeatures.ts", line: 119, column: 5 },
    subject: requireArchetypeFixture(
      AutoMovieArchetypeCraftTool.create({ kind: "knittingNeedle" }),
    ),
    frame: { position: at, rotation: AutoMovieGeometryQuaternion.identity() },
  });
}
