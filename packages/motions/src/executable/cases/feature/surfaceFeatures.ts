import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSurfaceTasks } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSurfaceTasks";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A hand wiping a counter goes round the stated number of times at the stated
 * distance from the middle of the patch and at the stated speed, and stays on its
 * top from the first stroke to the last, with both feet planted. Beyond the arm the
 * trunk leans to help it, or the wiping is refused where the body may not help.
 */
export function surfaceFeatures(): readonly IMotionFeatureCase[] {
  const stroking: IMotionFeatureCase.IBetween = {
    type: "between",
    from: "strokeStart",
    to: "strokeEnd",
  };
  const palm = { type: "region", region: "palmRight" } as const;
  /** The same wiping on a patch beyond the arm of somebody who stands upright. */
  const beyond = (name: string, more: Pick<AutoMovieMotionHumanSurfaceTasks.IWipe, "recourse">, promises: IMotionFeatureCase["promises"]): IMotionFeatureCase => ({
    name,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "wipe",
      location: here(),
      ...AutoMovieMotionHumanSurfaceTasks.wipe({
        ...more, radius: RADIUS, speed: SPEED, approachSeconds: 0.5, recoverSeconds: 0.5, hand: "right", count: CIRCLES,
        on: { type: "world", transform: { position: { ...PATCH, z: 0.6 }, rotation: AutoMovieGeometryQuaternion.identity() } },
      }),
    }),
    promises,
  });
  return [
    beyond("surface-wipe-leans", {}, [
      { type: "height", bones: ["rightHand"], during: stroking, minimum: COUNTER - AutoMovieGeometryFilmToleranceOperations.FILM_SITE, maximum: COUNTER + AutoMovieGeometryFilmToleranceOperations.FILM_SITE },
      // The trunk comes over the counter by some degrees at least.
      {
        type: "past", as: "share", point: { type: "region", region: "sternum" }, of: { type: "joint", bone: "hips" },
        along: { x: 0, y: 0, z: 1 }, during: stroking, minimum: 0.2,
      },
      { type: "end", base: "standing" },
    ]),
    beyond("surface-wipe-refuses-beyond-the-arm", { recourse: [] }, [{ type: "refuse", axis: "frame" }]),
    {
      name: "surface-wipe-counter",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "wipe",
          location: here(),
          ...AutoMovieMotionHumanSurfaceTasks.wipe({
            radius: RADIUS,
            speed: SPEED,
            approachSeconds: 0.5,
            recoverSeconds: 0.5,
            hand: "right",
            on: {
              type: "world",
              transform: { position: PATCH, rotation: AutoMovieGeometryQuaternion.identity() },
            },
            count: CIRCLES,
          }),
        });
      },
      promises: [
        { type: "order", instants: ["strokeStart", "strokeEnd"] },
        // The whole way round at the stated speed, with a tenth for the start and the stop.
        {
          type: "last", from: "strokeStart", to: "strokeEnd",
          minimum: (0.9 * CIRCLES * 2 * Math.PI * RADIUS) / SPEED, maximum: (1.1 * CIRCLES * 2 * Math.PI * RADIUS) / SPEED,
        },
        { type: "circles", point: palm, along: { x: 0, y: -1, z: 0 }, count: CIRCLES, during: stroking },
        {
          type: "apart", a: palm, b: { type: "world", point: PATCH }, during: stroking,
          minimum: RADIUS - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          maximum: RADIUS + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "height",
          bones: ["rightHand"],
          during: stroking,
          minimum: COUNTER - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          maximum: COUNTER + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        ...(["leftFoot", "rightFoot"] as const).map((part) => ({
          type: "contact" as const,
          part,
          kind: "plant" as const,
          open: true,
          during: stroking,
        })),
      ],
    },
  ];
}

/** The counter's top, metres. */
const COUNTER: number = 0.87;

/** The middle of the patch that is wiped, ahead of the right hand. */
const PATCH: IAutoMovieVector3 = { x: -0.15, y: COUNTER, z: 0.4 };

/** Metres from the middle of the patch to the palm that goes round it. */
const RADIUS: number = 0.08;

/** Metres a second of the palm. */
const SPEED: number = 0.4;

/** How many times the palm goes round. */
const CIRCLES: number = 3;
