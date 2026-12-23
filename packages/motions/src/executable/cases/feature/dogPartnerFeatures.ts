import { AutoMovieArchetypeDog } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import type { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanScene } from "../../../templates/scene/AutoMovieMotionHumanScene";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IDogPartnerStage {
  gap?: number;
  pat?: Omit<AutoMovieMotionHumanEveryday.IPatSurface, "target">;
}

/**
 * On a cue the partner walks up to a standing dog, stops the stated gap before the
 * named site and, when a touch is asked, pats that site.
 */
export function dogPartnerFeatures(stage: IDogPartnerStage = {}): readonly IMotionFeatureCase[] {
  const gap = stage.gap ?? 0.5;
  const pat = stage.pat ?? DEFAULT_PAT;
  /** One approach that starts when the cue sounds and ends the gap away. */
  function approaching(
    name: string,
    answer: { touch: false } | { touch: true; pat: typeof pat },
    promises: readonly IMotionFeaturePromise[],
  ): IMotionFeatureCase {
    return {
      name,
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      props: [
        AutoMovieMotionHumanObject.prop({
          id: "dog",
          location: here(),
          subject: AutoMovieArchetypeDog.create(
            {
              location: here(),
              mass: AutoMovieArchetypeDog.REFERENCE.mass,
              collar: { width: 0.03, thickness: 0.005, leadLength: 1.2, leadRadius: 0.005 },
            },
            1,
          ),
          // Two metres ahead, facing the partner.
          frame: { position: { x: 0, y: 0, z: 2 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
        }),
      ],
      cues: { call: [{ name: "go", time: CALL }] },
      composition: AutoMovieMotionHumanScene.approachOnCue(
        AutoMovieMotionHumanChain.subject("a"),
        {
          location: here(),
          prop: "dog",
          cue: { type: "cue", track: "call", event: "go", index: 0 },
          // The lead's handle, the one site the stock dog offers a hand.
          site: "lead",
          gap,
          ...answer,
        },
      ),
      promises: [
        {
          type: "last", from: { type: "film", bound: "start" }, to: on("approach", "start"),
          minimum: CALL - FILM_REFINEMENT, maximum: CALL + FILM_REFINEMENT,
        },
        // The walk ends the gap away from the site, as every approach does.
        {
          type: "apart", on: "floor",
          a: { type: "region", subject: "a", region: "sternum" }, b: LEAD,
          during: { type: "at", instants: [on("approach", "arrive")] }, minimum: gap - NEAR, maximum: gap + NEAR,
        },
        ...promises,
      ],
    };
  }
  return [
    approaching("scene-dog-partner-touch", { touch: true, pat }, [
      { type: "meet", a: PALM, b: LEAD, during: { type: "at", instants: [on("touch", "ready")] } },
      // The hand comes down on it once a pat.
      {
        type: "touches", a: PALM, b: LEAD, count: pat.count,
        during: { type: "between", from: on("touch", "start"), to: on("touch", "end") },
      },
    ]),
    // Nobody who only comes up to it lays a hand on it.
    approaching("scene-dog-partner-stand", { touch: false }, (["leftHand", "rightHand"] as const).map((part) => ({
      type: "contact", part, with: "dog", open: false,
      during: { type: "between", from: on("approach", "start"), to: { type: "film", bound: "end" } },
    }))),
  ];
}

const { FILM_REFINEMENT } = AutoMovieGeometryFilmToleranceOperations;

/** Seconds of the film at which the call sounds. */
const CALL = 0.5;

/** Metres by which a stop may miss the gap, as for the approaches of a gait. */
const NEAR = 0.02;

const LEAD: IMotionFeaturePoint = { type: "site", prop: "dog", site: "lead" };
const PALM: IMotionFeaturePoint = { type: "region", subject: "a", region: "palmRight" };

/** An instant of one of the partner's actions. */
function on(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", action, event };
}

const DEFAULT_PAT: NonNullable<IDogPartnerStage["pat"]> = {
  hand: "right",
  above: {
    type: "offset",
    of: { type: "site", entity: "dog", site: "lead" },
    axes: "world",
    transform: { position: { x: 0, y: 0.08, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  },
  count: 2,
  cycleSeconds: 0.4,
  hold: 0.3,
};
