import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionPlanting,
  AutoMovieEngineSound,
} from "@automovie/engine";
import type {
  AutoMovieAcousticMaterial,
  AutoMovieHumanoidBone,
  IAutoMovieCompiledShotSource,
  IAutoMovieFootPlant,
  IAutoMovieFootfall,
  IAutoMovieModel,
  IAutoMoviePinStanceTargets,
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { productionSoundCompiled } from "../../../../tooling/test-runner/src/support/engine/productionSoundCompiled";
import { productionSoundTimeline } from "../../../../tooling/test-runner/src/support/engine/productionSoundTimeline";
import { shotContractFixture } from "../../../../tooling/test-runner/src/support/engine/shotContractFixture";

/**
 * A footstep is a contact between the foot and the surface under it, as fast as
 * the stance planting saw the foot land.
 *
 * Scenarios:
 *
 * 1. A foot descending from swing into stance records its touchdown velocity as
 *    the displacement into the run's first sample over that step; a foot
 *    planted from the first sample records none.
 * 2. A walker in wooden heels steps on a stone patch and then on a wood patch:
 *    each planned footstep pairs the heel's `wood` with that surface's class,
 *    at the touchdown speed.
 * 3. A footfall off every patch meets the undeclared `soft` ground.
 */
export function test_engine_sound_contact_footstep(): void {
  const planted: IAutoMoviePinStanceTargets.IResult =
    AutoMovieEngineMotionPlanting.preparePinStanceTargets({
      legs: [
        { foot: "leftFoot", upper: "leftUpperLeg", lower: "leftLowerLeg" },
        { foot: "rightFoot", upper: "rightUpperLeg", lower: "rightLowerLeg" },
      ],
      times: [0, 0.1, 0.2, 0.3],
      groundAt: (): number => 0,
      tolerance: 0.02,
    })([
      sample({ x: 0, y: 0.3, z: 0 }, { x: 0.3, y: 0, z: 0 }),
      sample({ x: 0.1, y: 0.1, z: 0 }, { x: 0.3, y: 0, z: 0 }),
      sample({ x: 0.2, y: 0, z: 0 }, { x: 0.3, y: 0, z: 0 }),
      sample({ x: 0.2, y: 0, z: 0 }, { x: 0.3, y: 0, z: 0 }),
    ]);
  const [left, right]: IAutoMovieFootPlant[] = planted.plants;
  TestValidator.predicate(
    "the run entered from swing records the step into it",
    left?.foot === "leftFoot" &&
      left.start === 0.2 &&
      left.end === 0.3 &&
      left.touchdown !== undefined &&
      vclose(left.touchdown, { x: 1, y: -1, z: 0 }, 1e-9) &&
      right?.foot === "rightFoot" &&
      right.start === 0 &&
      right.touchdown === undefined,
  );

  // The performed shot's footfalls: a right touchdown on the stone patch at
  // 0.5 m/s, a left one on the wood patch at 1 m/s and a right one off every
  // patch at 2 m/s.
  const footfalls: IAutoMovieFootfall[] = [
    footfall(
      "rightFoot",
      0.3,
      { x: -1, y: 0, z: -3 },
      { x: 0, y: -0.3, z: 0.4 },
    ),
    footfall("leftFoot", 0.6, { x: 1, y: 0, z: -3 }, { x: 0, y: -0.8, z: 0.6 }),
    footfall("rightFoot", 0.95, { x: 5, y: 0, z: -3 }, { x: 0, y: -2, z: 0 }),
  ];

  const base: IAutoMovieCompiledShotSource = productionSoundCompiled();
  const compiled: IAutoMovieCompiledShotSource = {
    ...base,
    eventSamples: [],
    scene: {
      ...base.scene,
      nodes: [
        {
          id: "walker",
          model: "walker-model",
          transform: {
            translation: { x: 0, y: 0, z: -3 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          motion: null,
          pose: null,
        },
      ],
      space: {
        id: "yard",
        surfaces: [
          patch("paving", -2, 0, "stone"),
          patch("deck", 0, 2, "wood"),
        ],
        walkable: ["paving", "deck"],
      },
    },
    models: [walker("wood")],
    shot: { ...base.shot, footfalls },
  };
  const plan: IAutoMovieProductionSoundPlan =
    AutoMovieEngineSound.deriveProductionSoundPlan({
      timeline: productionSoundTimeline(),
      contracts: new Map([["sound-shot", shotContractFixture("sound-shot")]]),
      compiled: new Map([["sound-shot", compiled]]),
    });
  const steps: IAutoMovieProductionSoundEvent[] = footfalls.map(
    (footfall: IAutoMovieFootfall): IAutoMovieProductionSoundEvent =>
      plan.events.find(
        (event: IAutoMovieProductionSoundEvent): boolean =>
          event.event === footfall.id,
      )!,
  );
  TestValidator.predicate(
    "wooden heels on stone, then on wood, at the touchdown speeds",
    steps.every(
      (step: IAutoMovieProductionSoundEvent): boolean =>
        step.kind === "contact" &&
        step.contact!.participants[0]!.subject === "walker" &&
        step.contact!.participants[0]!.material === "wood",
    ) &&
      strikes(steps[0]!, "paving", "stone", 0.5) &&
      strikes(steps[1]!, "deck", "wood", 1),
  );
  TestValidator.predicate(
    "a foot off every patch meets the soft ground",
    strikes(steps[2]!, "ground", "soft", 2),
  );
}

/** The walker's footfall of one foot at a shot second. */
function footfall(
  foot: AutoMovieHumanoidBone,
  time: number,
  point: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
): IAutoMovieFootfall {
  return {
    id: `footfall:walker:${foot}:${time}`,
    node: "walker",
    foot,
    time,
    point,
    velocity,
  };
}

function sample(
  left: IAutoMovieVector3,
  right: IAutoMovieVector3,
): IAutoMovieResolvedBones {
  const bones: IAutoMovieResolvedBone[] = [];
  bones[AutoMovieEngineBoneIndex.leftFoot] = bone("leftFoot", left);
  bones[AutoMovieEngineBoneIndex.rightFoot] = bone("rightFoot", right);
  return bones;
}

function bone(
  name: AutoMovieHumanoidBone,
  worldPosition: IAutoMovieVector3,
): IAutoMovieResolvedBone {
  return {
    bone: name,
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition,
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  };
}

/** A level square floor patch spanning `[from, to]` on X and Z −5 to −1. */
function patch(
  id: string,
  from: number,
  to: number,
  acoustic: AutoMovieAcousticMaterial,
): IAutoMovieSurface {
  return {
    id,
    kind: "floor",
    polygon: [
      { x: from, y: 0, z: -5 },
      { x: to, y: 0, z: -5 },
      { x: to, y: 0, z: -1 },
      { x: from, y: 0, z: -1 },
    ],
    anchor: { x: 0, y: 0, z: 0 },
    acoustic,
  };
}

function walker(footwear: AutoMovieAcousticMaterial): IAutoMovieModel {
  return {
    id: "walker-model",
    name: null,
    origin: "generated",
    parts: [],
    skeleton: null,
    body: null,
    materials: [],
    asset: null,
    footwear,
  };
}

/** The footstep strikes `surface` of `material` at `speed` m/s, both 0.3 m. */
function strikes(
  event: IAutoMovieProductionSoundEvent,
  surface: string,
  material: AutoMovieAcousticMaterial,
  speed: number,
): boolean {
  const contact: IAutoMovieProductionSoundEvent.IContact = event.contact!;
  return (
    contact.participants.length === 2 &&
    contact.participants[1]!.subject === surface &&
    contact.participants[1]!.material === material &&
    contact.participants.every(
      (
        participant: IAutoMovieProductionSoundEvent.IContactParticipant,
      ): boolean => participant.sizeMeters === 0.3,
    ) &&
    nclose(contact.impactSpeed, speed, 1e-12)
  );
}
