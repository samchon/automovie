import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanStretching } from "../../../templates/activity/exercise/AutoMovieMotionHumanStretching";
import { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Stretches done on the floor. A fold out of the long sit reaches and holds for
 * the seconds asked, and a hurdler fold keeps one leg straight while the other
 * knee opens as far as the case states; the supine contract-relax stretch holds
 * the leg at the first angle and then at the deeper one.
 */
export function floorStretchFeatures(): readonly IMotionFeatureCase[] {
  const angle: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
  const sit = (): AutoMovieMotionHumanChain =>
    AutoMovieMotionHumanChain.subject("a").play({
      name: "sit",
      template: AutoMovieMotionHumanFloor.sitOnFloor,
      params: {},
    });
  return [
    {
      name: "floor-stretch-seated-fold",
      performers: [PERFORMER],
      composition: sit().play({
        name: "fold",
        template: AutoMovieMotionHumanStretching.seatedFold,
        params: { bend: BEND, ...TIMES },
      }).node,
      promises: [
        { type: "order", instants: [at("reached"), at("release")] },
        {
          type: "last",
          from: at("reached"),
          to: at("release"),
          minimum: TIMES.hold - AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        // Both legs stay straight through the fold.
        ...(["leftLowerLeg", "rightLowerLeg"] as const).map(
          (bone): IMotionFeaturePromise => ({
            type: "bend",
            bone,
            axis: "flexion",
            maximum: angle,
            during: { type: "at", instants: [at("reached")] },
          }),
        ),
        { type: "end", base: "seated" },
      ],
    },
    ...(["left", "right"] as const).map(
      (side): IMotionFeatureCase => {
        const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
        return {
          name: `floor-stretch-hurdler-${side}`,
          performers: [PERFORMER],
          composition: sit().play({
            name: "fold",
            template: AutoMovieMotionHumanStretching.hurdlerStretch,
            params: { bend: BEND, ...TIMES, side, bent: BENT },
          }).node,
          promises: [
            { type: "order", instants: [at("reached"), at("release")] },
            {
              type: "last",
              from: at("reached"),
              to: at("release"),
              minimum: TIMES.hold - AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
            },
            // The named leg stays straight and the other knee bends as stated.
            {
              type: "bend",
              bone: `${side}LowerLeg`,
              axis: "flexion",
              maximum: angle,
              during: { type: "at", instants: [at("reached")] },
            },
            {
              type: "bend",
              bone: `${other}LowerLeg`,
              axis: "flexion",
              minimum: BENT[2] - angle,
              maximum: BENT[2] + angle,
              during: { type: "at", instants: [at("reached")] },
            },
            { type: "end", base: "seated" },
          ],
        };
      },
    ),
    ...(["left", "right"] as const).map(
      (side): IMotionFeatureCase => ({
        name: `floor-stretch-pnf-hamstring-${side}`,
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a")
          .play({
            name: "lie",
            template: AutoMovieMotionHumanFloor.lieStill,
            params: { kind: "supine" },
          })
          .play({
            name: "pnf",
            template: AutoMovieMotionHumanStretching.pnfHamstring,
            params: { side, ...PNF },
          }).node,
        promises: [
          {
            type: "order",
            instants: [
              at("reachEnd1", "pnf"),
              at("contract", "pnf"),
              at("relax", "pnf"),
              at("reachEnd2", "pnf"),
              at("release", "pnf"),
            ],
          },
          // The straight leg is held at the first hip angle, then at the deeper
          // one, the knee straight.
          ...(
            [
              ["reachEnd1", PNF.initial],
              ["reachEnd2", PNF.relaxed],
            ] as const
          ).map(
            ([event, degrees]): IMotionFeaturePromise => ({
              type: "bend",
              bone: `${side}UpperLeg`,
              axis: "flexion",
              minimum: degrees - angle,
              maximum: degrees + angle,
              during: { type: "at", instants: [at(event, "pnf")] },
            }),
          ),
          {
            type: "bend",
            bone: `${side}LowerLeg`,
            axis: "flexion",
            maximum: angle,
            during: { type: "at", instants: [at("reachEnd2", "pnf")] },
          },
        ],
      }),
    ),
  ];
}

/** An event of the fold, or of the named action. */
function at(event: string, action: string = "fold"): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** Pelvis pitch, lumbar and thoracic flexion the case asks of the fold. */
const BEND = [40, 15, 10] as const;

/** Seconds the case asks to enter, hold and release a fold. */
const TIMES = { enter: 1.5, hold: 3, release: 1.5 } as const;

/** The bent leg's hip abduction, hip turn and knee flexion, degrees. */
const BENT = [45, 30, 100] as const;

/** The contract-relax cycle the case asks of the supine stretch. */
const PNF = {
  initial: 60,
  relaxed: 75,
  raise: 1.5,
  acquire: 0.5,
  contract: 1,
  deepen: 1,
  hold: 1.5,
  release: 1.5,
} as const;

const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};
