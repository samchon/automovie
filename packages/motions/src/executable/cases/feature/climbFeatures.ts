import { AutoMovieArchetypePullUpBar } from "@automovie/archetypes";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanBar } from "../../../templates/activity/exercise/AutoMovieMotionHumanBar";
import { AutoMovieMotionHumanLadderTreeClimb } from "../../../templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb";
import { AutoMovieMotionHumanLedge } from "../../../templates/locomotion/climbing/AutoMovieMotionHumanLedge";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Hanging by the hands and letting go. A held hang keeps both grips on the
 * rim for its whole length and ends hanging; a drop keeps them until it
 * releases, then lands on both feet and stands.
 *
 * The rim is a bar the performer first takes and stays hanging from.
 */
export function climbFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "climb-ledge-hang",
      performers: [PERFORMER],
      props: [rim()],
      composition: hung().play({
        name: "hang",
        template: AutoMovieMotionHumanLedge.hang,
        params: { grips: GRIPS, hold: 1 },
      }).node,
      promises: [
        { type: "order", instants: ["hanging"] },
        ...HANDS.map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            kind: "grip",
            with: SUBJECT,
            open: true,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          }),
        ),
        { type: "end", base: "hanging" },
      ],
    },
    ...(["left", "right"] as const).map(
      (lead): IMotionFeatureCase => {
        const leadHand = lead === "left" ? "leftHand" : "rightHand";
        const followHand = lead === "left" ? "rightHand" : "leftHand";
        return {
          name: `climb-ledge-shimmy-${lead}`,
          performers: [PERFORMER],
          props: [rim()],
          composition: hung().play({
            name: "shimmy",
            template: AutoMovieMotionHumanLedge.shimmy,
            params: {
              grips: GRIPS,
              next: { left: ALONG, right: ALONG },
              lead,
              shift: 0.3,
              leadReach: 0.6,
              transfer: 0.3,
              followReach: 0.6,
              hold: 0.5,
            },
          }).node,
          promises: [
            {
              type: "order",
              instants: ["leadRelease", "leadGrip", "followRelease", "arrived"],
            },
            {
              // The leading hand lets go and reaches the next grip, so it travels.
              type: "travel",
              point: { type: "joint", bone: leadHand },
              from: "leadRelease",
              to: "leadGrip",
              minimum: AutoMovieCoreFilmTolerance.REFINEMENT,
            },
            {
              type: "travel",
              point: { type: "joint", bone: followHand },
              from: "followRelease",
              to: "arrived",
              minimum: AutoMovieCoreFilmTolerance.REFINEMENT,
            },
            ...HANDS.map(
              (part): IMotionFeaturePromise => ({
                type: "contact",
                part,
                kind: "grip",
                with: SUBJECT,
                open: true,
                during: { type: "at", instants: ["arrived"] },
              }),
            ),
            {
              // The following hand stays on its old grip until it lets go.
              type: "contact",
              part: followHand,
              kind: "grip",
              with: SUBJECT,
              open: true,
              during: { type: "at", instants: ["leadRelease"] },
            },
            { type: "end", base: "hanging" },
          ],
        };
      },
    ),
    ...(
      [
        [
          "ledge-drop-down",
          (): ReturnType<typeof hung> => hung(),
          AutoMovieMotionHumanLedge.dropDown,
        ],
        [
          "branch-drop",
          (): ReturnType<typeof hung> => hung(),
          AutoMovieMotionHumanLadderTreeClimb.dropFromBranch,
        ],
      ] as const
    ).map(
      ([label, start, template]): IMotionFeatureCase => ({
        name: `climb-${label}`,
        performers: [PERFORMER],
        props: [rim()],
        composition: start().play({
          name: "drop",
          template,
          params: { holdSeconds: 0.5 },
        }).node,
        promises: [
          { type: "order", instants: ["release", "land", "arrive"] },
          ...HANDS.map(
            (part): IMotionFeaturePromise => ({
              type: "contact",
              part,
              kind: "grip",
              with: SUBJECT,
              open: true,
              during: { type: "between", from: "hang", to: "release" },
            }),
          ),
          ...(["leftFoot", "rightFoot"] as const).map(
            (part): IMotionFeaturePromise => ({
              type: "contact",
              part,
              kind: "plant",
              open: true,
              during: { type: "at", instants: ["arrive"] },
            }),
          ),
          { type: "end", base: "standing" },
        ],
      }),
    ),
  ];
}

/** The performer takes the rim and stays hanging from it. */
function hung() {
  return AutoMovieMotionHumanChain.subject("a").play({
    name: "takeRim",
    template: AutoMovieMotionHumanBar.pullUp,
    params: { bar: RIM, count: 1, stay: true },
  });
}

function rim(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    SUBJECT,
    requireArchetypeFixture(AutoMovieArchetypePullUpBar.create({ kind: "gym" })),
    { at: { x: 0, y: 0, z: 0 }, yaw: 0, fixed: true },
  );
}

/** The rim prop's subject. */
const SUBJECT: string = "apparatus";

const RIM = { type: "site", entity: SUBJECT, site: "bar" } as const;

/** Both hands keep the rim where the performer took it. */
const GRIPS = { left: RIM, right: RIM } as const;

/**
 * The next grip: the rim's place moved 0.2 m along the world's x axis, the
 * direction the bar runs across the performer.
 */
const ALONG = {
  type: "offset",
  of: RIM,
  transform: {
    position: { x: 0.2, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  axes: "world",
} as const;

const HANDS = ["leftHand", "rightHand"] as const;

const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};
