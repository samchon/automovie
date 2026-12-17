import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanMat } from "../../../templates/activity/exercise/AutoMovieMotionHumanMat";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * The mat exercises: the body goes down from standing into the front support,
 * each repetition reaches its bottom and its top in turn, and the body ends
 * standing.
 */
export function matFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...VARIANTS.map((variant): IMotionFeatureCase => {
      const props: IAutoMovieMotionHumanProp[] =
        variant === "incline"
          ? [bench(INCLINE_EDGE, 180)]
          : variant === "decline"
            ? [bench(DECLINE_EDGE, 0)]
            : [];
      return {
        name: `mat-push-up-${variant}`,
        performers: [PERFORMER],
        ...(props.length === 0 ? {} : { props }),
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "pushUp",
          template: AutoMovieMotionHumanMat.pushUp,
          params: {
            count: 2,
            variant,
            ...(props.length === 0 ? {} : { on: BENCH }),
          },
        }).node,
        promises: [
          {
            type: "order",
            instants: [
              ...DOWN,
              "bottom1",
              "top1",
              "bottom2",
              "top2",
            ],
          },
          { type: "end", base: "standing" },
        ],
      };
    }),
    ...(["left", "right"] as const satisfies readonly AutoMovieHumanSide[]).map(
      (side): IMotionFeatureCase => ({
        name: `mat-side-plank-${side}`,
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "sidePlank",
          template: AutoMovieMotionHumanMat.sidePlank,
          params: { hold: 2, side },
        }).node,
        promises: [
          { type: "order", instants: [...DOWN, "sided", "held"] },
          { type: "end", base: "standing" },
        ],
      }),
    ),
    {
      name: "mat-sun-salutation",
      performers: [PERFORMER],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "sunSalutation",
        template: AutoMovieMotionHumanMat.sunSalutation,
        params: { hold: 1 },
      }).node,
      promises: [
        {
          type: "order",
          instants: [
            "raised",
            ...DOWN,
            "lowered",
            "upward",
            "downward",
            "folded",
            "reached",
          ],
        },
        { type: "end", base: "standing" },
      ],
    },
  ];
}

/**
 * A backless bench with its seat's front edge `edge` metres along the
 * performer's facing, the edge toward the performer; `yaw` 180 turns the front
 * toward a performer behind the bench.
 */
function bench(edge: number, yaw: number): IAutoMovieMotionHumanProp {
  const model = requireArchetypeFixture(
    AutoMovieArchetypeSeat.create({ kind: "backlessBench" }),
  );
  const seat: IAutoMovieAffordance | undefined = model.affordances.find(
    (affordance: IAutoMovieAffordance): boolean => affordance.id === "seat",
  );
  if (seat === undefined) throw new Error("A backless bench declares its seat");
  // The seat's front edge lies `forward` ahead of the bench's origin in its own
  // frame; turned by `yaw`, it lies that far toward the performer.
  const forward: number = seat.frame.translation.z;
  return AutoMovieMotionHumanObject.prop(SUBJECT, model, {
    at: { x: 0, y: 0, z: yaw === 0 ? edge - forward : edge + forward },
    yaw,
  });
}

/** The push-up variants. */
const VARIANTS = [
  "standard",
  "wide",
  "pike",
  "incline",
  "decline",
] as const satisfies readonly AutoMovieMotionHumanMat.PushUpVariant[];

/**
 * The events of the way down from standing into the front support: the palms
 * laid down, one foot stepped back and the other set beside it.
 */
const DOWN: readonly string[] = ["palms", "stepBack", "plank"];

/** The one person, standing at the origin. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};

/** The bench prop's subject id. */
const SUBJECT: string = "bench";

/** The bench's seat, the raised surface an incline or decline set bears on. */
const BENCH: IAutoMovieMotionTarget = {
  kind: "prop",
  subject: SUBJECT,
  point: "seat",
};

/** Metres ahead of the performer to the incline bench's front edge. */
const INCLINE_EDGE: number = 0.9;

/** Metres to the decline bench's front edge, behind the performer. */
const DECLINE_EDGE: number = -1;
