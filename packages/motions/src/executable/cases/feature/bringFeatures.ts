import { AutoMovieArchetypeCraftTool } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryTransform } from "@automovie/geometry";

import type {
  AutoMovieHumanSide,
  IAutoMovieModelDeclaration,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { needleBench } from "./needleBench";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * Two held needles are brought so that each tip arrives on its stated frame and
 * stays there for the hold.
 */
export function bringFeatures(input?: {
  model: IAutoMovieModelDeclaration;
  lift: Record<AutoMovieHumanSide, number>;
}): readonly IMotionFeatureCase[] {
  const turn = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  function prepare() {
    const { model, lift } = input ?? {
      model: AutoMovieArchetypeCraftTool.create({
        location: { file: "packages/motions/src/executable/cases/feature/bringFeatures.ts", line: 27, column: 11 },
        kind: "knittingNeedle",
      }),
      lift: { left: 0.08, right: 0.08 },
    };
    const { elbow, needle } = needleBench(model);
    const tip = needleBench.tip(model);
    const crossing = { x: 0, y: elbow, z: 0.5 };
    const opened = AutoMovieGeometryTransform.compose(
      AutoMovieGeometryTransform.of(crossing, turn(-45)),
      AutoMovieGeometryTransform.of({ x: 0.02, y: 0.03, z: -0.04 }, AutoMovieGeometryQuaternion.identity()),
    ).translation;
    return { crossing, opened, tip, lift, props: [needle("resting", 0.25), needle("tool", -0.25)] };
  }
  let prepared: ReturnType<typeof prepare> | undefined;
  function resolve() {
    if (prepared === undefined) prepared = prepare();
    return prepared;
  }
  const present = (
    prop: string,
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): AutoMovieMotionHumanHandling.IBringHand => ({
    prop,
    site: "tip",
    target: {
      type: "world",
      transform: { position, rotation: AutoMovieGeometryQuaternion.multiply(rotation, resolve().tip) },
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
    mark: "crossing" | "opened",
  ): IMotionFeatureCase["promises"][number] => ({
    type: "meet",
    a: { type: "site", prop, site: "tip" },
    b: { type: "world", get point() { return resolve()[mark]; } },
    during: { type: "at", instants: [arrived, { type: "film", bound: "end" }] },
  });
  const take = (prop: string, hand: AutoMovieHumanSide) => ({
    id: "pickUp-" + hand,
    location: { file: "packages/motions/src/executable/cases/feature/bringFeatures.ts", line: 67, column: 5 },
    ...AutoMovieMotionHumanHandling.pickUp({
      prop,
      handle: "grip",
      hand,
      lift: resolve().lift[hand],
      reach: 0.45,
      gripClosed: 0.12,
      liftOff: 0.2,
      lifted: 0.35,
      use: { tip: "tip", line: "forearm" as const },
    }),
  });
  return [
    {
      name: "handling-bring-needle-tips",
      location: { file: "packages/motions/src/executable/cases/feature/bringFeatures.ts", line: 79, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return resolve().props; },
      get composition() {
        return AutoMovieMotionHumanChain.subject("a")
          .play({
            id: "stand",
            location: { file: "packages/motions/src/executable/cases/feature/bringFeatures.ts", line: 86, column: 13 },
            ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
          })
          .play(take("resting", "left"))
          .play(take("tool", "right"))
          .play({
            id: "bring",
            location: { file: "packages/motions/src/executable/cases/feature/bringFeatures.ts", line: 93, column: 13 },
            ...AutoMovieMotionHumanHandling.bring({
              hands: {
                left: present("resting", resolve().crossing, turn(-45)),
                right: present("tool", resolve().opened, turn(45)),
              },
              width: 0,
              approach: 0.45,
              hold: 0.5,
            }),
          });
      },
      promises: [tipOn("resting", "crossing"), tipOn("tool", "opened")],
    },
  ];
}
