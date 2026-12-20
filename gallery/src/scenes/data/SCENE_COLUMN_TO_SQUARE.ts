import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, person, scene, to }: typeof SceneBuild = SceneBuild;

/**
 * Floor marks and counts use the 30-inch step and 120 steps per minute of
 * TC 3-21.5. The column and line marks are two steps apart. The guides
 * have three eight-count phrases to reach the line. Each turn has the
 * five-second window of the SDK's turnInPlace study.
 */
const STEP: number = 0.762;
const BEAT: number = 60 / 120;
const LINE: number = 24 * BEAT;

/**
 * Each company has one guide. They fan out from the column and leave the
 * line together. The inner pair continue past the outer pair before turning
 * out. A count at rest closes the walking stride before the pivot. The
 * front pair settle their feet again before dropping to one knee.
 */
function guide(
  subject: string,
  body: string,
  rank: 0 | 1 | 2 | 3,
  side: 1 | -1,
): SceneBuild.Performer {
  const front: boolean = rank < 2;
  const start: number = -2 * rank * STEP;
  const lane: number = side * (front ? 1 : 3) * STEP;
  const line = to(lane, 2 * STEP);
  const yaw: number = AutoMovieGeometryVector3.heading(to(lane, line.z - start));
  const wait: number = (4 - rank) * BEAT;
  return person(subject, body, 0, start, yaw, [
    act("travel", {
      mode: "walk",
      wait,
      seconds: LINE - wait,
      path: [line],
    }),
    act("walk", {
      to: to(side * 4 * STEP, (front ? 12 : 4) * STEP),
    }),
    act("stand", { hold: BEAT }),
    act("turnInPlace", {
      facing: { type: "yaw", yaw: side * (front ? 45 : 135) },
      seconds: 5,
    }),
    act("stand", { hold: front ? BEAT : 4 * BEAT }),
    ...(front
      ? [
          act("kneel", {
            kind: "one",
            knee: side > 0 ? "right" : "left",
            step: BEAT,
            lower: BEAT,
            settle: BEAT,
            rise: false,
            hold: 4 * BEAT,
            posture: {},
          }),
        ]
      : []),
  ]);
}

/** The four company guides mark the changing outline from above. */
export const SCENE_COLUMN_TO_SQUARE: IScene = scene(
  {
    id: "column-to-square",
    title: "Column deploys, square forms",
    summary:
      "Four company guides open a column into a line, the farthest stepping off first. They form an outward-facing square against cavalry and the front rank kneels.",
    setting: "troops",
    roles: {
      ada: "company guide",
      ben: "company guide",
      cy: "company guide",
      dia: "company guide",
    },
    view: "top",
    needs: [],
  },
  "column-to-square",
  [
    guide("ada", "f1", 0, 1),
    guide("ben", "m1", 1, -1),
    guide("cy", "m2", 2, 1),
    guide("dia", "f2", 3, -1),
  ],
);
