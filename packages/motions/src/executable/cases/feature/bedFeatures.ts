import { AutoMovieArchetypeBlanket } from "@automovie/archetypes";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanClothInteraction as Cloth } from "../../../templates/everyday/household/AutoMovieMotionHumanClothInteraction";
import { AutoMovieMotionHumanBed as Bed } from "../../../templates/everyday/tasks/AutoMovieMotionHumanBed";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanSeatedTransitions } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { SOFT_SOLVER } from "../internal/SOFT_SOLVER";
import { socialActCase } from "../internal/socialActCase";
import { stageBedside } from "../internal/stageBedside";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { ONE, at, siteOf, world } = socialActCase;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/bedFeatures.ts",
  line: 1,
  column: 1,
};
const PULL = { approach: 0.6, pullSeconds: 1.2, holdSeconds: 0.6, withdraw: 0.6 } as const;

/** Rising from a bed and drawing its blanket over. */
export function bedFeatures(): readonly IMotionFeatureCase[] {
  return [
    bedside("bed-wake-and-rise", "a", {
      order: [["onto", "settled"], ["pause", "pause"], ["stand", "standing"]],
      composition: () => {
        const [onto, pause, stand] = Bed.wakeAndRise({
          manner: "groggy",
          pauseSeconds: Bed.WAKE_MANNERS.groggy.pauseSeconds,
          rise: { prop: "bed", edge: "rightSide", stage: 0.8, position: "supine", hold: 0.3 },
          stand: { seatOff: 0.9, standing: 2.15, seconds: 2.5 },
        });
        return [
          inBed("a", 1)
            .play({ id: "onto", ...onto })
            .play({ id: "pause", ...pause })
            .play({ id: "stand", ...stand }),
        ];
      },
    }),
    // Lying on the back with the head toward -Z, the left hand is on the +X side.
    bedside("bed-pull-blanket-self", "a", {
      order: [["act", "gripped"], ["act", "drawn"]],
      blanket: true,
      composition: () => [inBed("a", 1).play({ id: "act", ...pull({
        grasp: { left: corner(0), right: corner(4) },
        to: { left: world(1, 0.65, -0.3), right: world(0.6, 0.65, -0.3) },
      }) })],
    }),
    // The one who covers kneels at the far side of the bed, facing it.
    bedside("bed-pull-blanket-cover", "b", {
      order: [["act", "gripped"], ["act", "drawn"]],
      blanket: true,
      others: [{ subject: "a", body: "m-average", at: { x: 1.6, y: 0, z: 0 }, yaw: -90 }],
      composition: () => [
        AutoMovieMotionHumanChain.subject("a", LOCATION)
          .play({ id: "wait", ...AutoMovieMotionHumanEveryday.stand({ hold: 5 }) })
          .play({ id: "kneel", ...AutoMovieMotionHumanEveryday.kneel({
            kind: "both", knee: "right", step: 0.5, lower: 0.7, settle: 0.4, hold: 0.3,
            rise: false, posture: "entered",
          }) })
          .play({ id: "act", ...pull({
            partner: "b",
            grasp: { left: corner(1), right: corner(0) },
            to: { left: world(0.92, 0.65, -0.3), right: world(1.1, 0.65, -0.3) },
          }) }),
        inBed("b", 10),
      ],
    }),
  ];
}

/** Sit on the bed's edge, then lie down on the back and stay for these seconds. */
function inBed(who: string, hold: number): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject(who, LOCATION)
    .play({ id: "sit", ...AutoMovieMotionHumanSeatedTransitions.sit({
      seat: siteOf("bed", "rightSide"), descent: 0.9, forward: 0.6, settle: 0.5, hold: 0,
    }) })
    .play({ id: "lie", ...AutoMovieMotionHumanFloor.lieOnSurface({
      prop: "bed", edge: "rightSide", stage: 1.5, position: "supine", rise: false, hold,
    }) });
}

type Pull = Pick<Cloth.IPullBlanket, "grasp" | "partner" | "to">;

function pull(props: Pull): IAutoMovieMotionHumanPlay {
  return Cloth.pullBlanketOver({ ...PULL, ...props, blanket: "blanket" });
}

/**
 * The blanket lies over the legs with its top edge at the hips. No body holds
 * cloth up here, so a level plane at the height of the legs does.
 */
const BLANKET = { x: 0.8, y: 0.6, z: 0.55, width: 0.7, length: 1, columns: 5, rows: 7 } as const;

/** A particle of the top edge, counted from +X, and its place there. */
function corner(particle: number): Cloth.IPullBlanket["grasp"]["left"] {
  const { columns, length, width, x, y, z } = BLANKET;
  return { particle, at: world(x + width * (0.5 - particle / (columns - 1)), y, z - length / 2) };
}

function blanket(): IAutoMovieMotionPerformance.IProp {
  const { columns, length, rows, width, x, y, z } = BLANKET;
  return AutoMovieMotionHumanObject.textile({
    id: "blanket", location: LOCATION, frame: at(x, y, z),
    subject: AutoMovieArchetypeBlanket.create({
      location: LOCATION, id: "blanket", kind: "throw", width, length, thickness: 0.02, arealMass: 0.4,
    }),
  }, {
    columns, rows, friction: 0.4, solver: SOFT_SOLVER,
    colliders: [{ kind: "plane", id: "legs", normal: { x: 0, y: 1, z: 0 }, offset: y }],
  });
}

/** A case beside a bed that `sleeper` gets into; the bed is measured when the case is played. */
function bedside(name: string, sleeper: string, props: {
  /** Events of the first performer's actions in the order they come. */
  order: readonly (readonly [action: string, event: string])[];
  composition: () => readonly AutoMovieMotionHumanChainCore[];
  blanket?: boolean;
  others?: readonly IMotionFeatureCase.IPerformer[];
}): IMotionFeatureCase {
  let staged: ReturnType<typeof stageBedside> | undefined;
  function stage(): ReturnType<typeof stageBedside> {
    staged ??= stageBedside({
      model: { location: LOCATION, height: 0.39, mass: 40, thickness: 0.2 }, seed: 1,
      performer: { ...ONE[0]!, subject: sleeper },
    });
    return staged;
  }
  return {
    name,
    location: LOCATION,
    get performers() { return [...(props.others ?? []), stage().performer]; },
    get props() { return [stage().bed, ...(props.blanket === true ? [blanket()] : [])]; },
    get composition() { return props.composition(); },
    promises: [{
      type: "order",
      instants: props.order.map(([action, event]) => ({ type: "event" as const, subject: "a", action, event })),
    }],
  };
}
