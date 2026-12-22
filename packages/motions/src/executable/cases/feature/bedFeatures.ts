import { AutoMovieMotionHumanBed as Bed } from "../../../templates/everyday/tasks/AutoMovieMotionHumanBed";
import { AutoMovieMotionHumanClothInteraction as Cloth } from "../../../templates/everyday/household/AutoMovieMotionHumanClothInteraction";
import { AutoMovieMotionHumanSeatedTransitions } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { ONE, prop } = socialActCase;

const LOCATION = {
  file: "packages/motions/src/executable/cases/feature/bedFeatures.ts",
  line: 1,
  column: 1,
} as const;
const SIT = { descent: 0.5, forward: 0.5, settle: 0.5 } as const;

const bed = prop("bed", { x: 0, y: 0.45, z: -0.3 }, {
  rightSide: { x: 0, y: 0, z: 0 },
});
const bedding = prop("blanket", { x: 0, y: 0.55, z: 0.1 }, {
  left: { x: 0.25, y: 0, z: 0 }, right: { x: -0.25, y: 0, z: 0 },
});

/** Rising from a bed and drawing its blanket over. */
export function bedFeatures(): readonly IMotionFeatureCase[] {
  const rise = () => Bed.wakeAndRise({
    manner: "groggy",
    pauseSeconds: Bed.WAKE_MANNERS.groggy.pauseSeconds,
    rise: { prop: "bed", edge: "rightSide", stage: 0.8, position: "supine", hold: 0.3 },
    stand: { seatOff: 0.9, standing: 2.15, seconds: 2.5 },
  });
  const pull = (mode: "selfInBed" | "coverPartner") => Cloth.pullBlanketOver({
    mode, blanket: "blanket", edges: { left: "left", right: "right" },
    to: {
      left: { type: "site", entity: "bed", site: "rightSide" },
      right: { type: "site", entity: "bed", site: "rightSide" },
    },
    approach: 0.6, pullSeconds: 1.2, withdraw: 0.6,
  });
  return [
    {
      name: "bed-wake-and-rise",
      location: LOCATION,
      performers: ONE,
      props: [bed],
      get composition() {
        const [onto, pause, stand] = rise();
        return AutoMovieMotionHumanChain.subject("a", LOCATION)
          .play({ id: "sit", ...AutoMovieMotionHumanSeatedTransitions.sit({
            ...SIT, seat: { type: "site", entity: "bed", site: "rightSide" }, hold: 0,
          }) })
          .play({ id: "lie", ...AutoMovieMotionHumanFloor.lieOnSurface({
            prop: "bed", edge: "rightSide", stage: 0.8, position: "supine",
            rise: false, hold: 1,
          }) })
          .play({ id: "onto", ...onto })
          .play({ id: "pause", ...pause })
          .play({ id: "stand", ...stand });
      },
      promises: [{
        type: "order",
        instants: [{ type: "event", subject: "a", action: "pause", event: "pause" }],
      }],
    },
    socialActCase({
      name: "bed-pull-blanket-self", performers: ONE, order: ["gripped", "drawn"],
      props: [bedding, bed],
      tracks: [["a", "act", () => pull("selfInBed")]],
    }),
    socialActCase({
      name: "bed-pull-blanket-cover", performers: ONE, order: ["gripped", "drawn"],
      props: [bedding, bed],
      tracks: [["a", "act", () => pull("coverPartner")]],
    }),
  ];
}
