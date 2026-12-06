import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { indexHumanPerformanceView } from "../../../../../tooling/test-runner/src/support/motions/indexHumanPerformanceView";
import { preparedMotion } from "../../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePosedHumanFrame } from "../frame-composition/preparePosedHumanFrame";
import { prepareHumanLimbReference } from "../mobility-aids/crutches/prepareHumanLimbReference";
import { composeHumanSegment } from "../part-composition/composeHumanSegment";
import { settleHumanSegments } from "./settleHumanSegments";

/** Film seconds of the placed action. */
const START: number = 1;
const DURATION: number = 0.005;

/**
 * A placed carrier whose one action spans a joint limit that counts its reads.
 * Only the first stage of segment composition reads a limit's joints (one read
 * per stage build here: the limit covers the whole action, so it has a single
 * limited piece), so the count is the number of stage builds.
 */
async function carrier(): Promise<{
  view: ReturnType<typeof indexHumanPerformanceView>;
  segment: IAutoMovieMotionHumanSegment;
  reads: { count: number };
}> {
  const { state, context } = await standingPerformanceState();
  const source: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const body: IAutoMovieMotionHumanBody = source.performer.body;
  const posture: IAutoMovieMotionHumanPosture = {
    ...source.initial,
    joints: {
      ...source.initial.joints,
      rightUpperArm: [0, 90, 0],
      rightLowerArm: [25, 0, 0],
      rightHand: [0, 0, 0],
    },
    limbs: {},
  };
  const at: IAutoMovieResolvedBones = body.poseResolution.prepareBones([
    "chest",
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
  ]).map(preparePosedHumanFrame(body)(posture));
  const chest: IAutoMovieResolvedBone = at[AutoMovieEngineBoneIndex.chest]!;
  const hand: IAutoMovieResolvedBone = at[AutoMovieEngineBoneIndex.rightHand]!;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    chest.worldRotation,
  );
  function local(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, chest.worldPosition),
    );
  }
  const reads: { count: number } = { count: 0 };
  const limit: IAutoMovieMotionHumanAuthoring.ILimit = {
    start: 0,
    end: DURATION,
    get joints(): IAutoMovieMotionHumanAuthoring.ILimit["joints"] {
      ++reads.count;
      return {};
    },
  };
  const segment: IAutoMovieMotionHumanSegment = {
    ...source.segments[0]!,
    context: { ...context, body, offset: START },
    offset: START,
    entryTime: START,
    end: START + DURATION,
    anchors: undefined,
    prepare: undefined,
    motion: {
      ...preparedMotion.of([
        {
          type: "posture",
          name: "carrier",
          slot: 0,
          over: false,
          start: 0,
          end: DURATION,
          channels: ["root", "trunk", "rightArm"],
          driven: [],
          read: () => posture,
        },
      ]),
      end: DURATION,
      limits: [limit],
    },
  };
  const person: IAutoMovieMotionHumanSegment.IPerson = {
    ...source,
    entered: undefined,
    segments: [segment],
    // The carry gives the action anchors, so settling composes it again.
    holds: [
      {
        side: "right",
        prop: "carried",
        fingers: {},
        start: 0,
        end: Infinity,
        carry: {
          frame: "chest",
          position: local(hand.worldPosition),
          elbow: local(at[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition),
          rotation: AutoMovieEngineQuaternion.multiply(
            inverse,
            hand.worldRotation,
          ),
          reference: prepareHumanLimbReference("rightArm")(
            preparePosedHumanFrame(body)(posture),
          ),
          digits: {},
        },
      },
    ],
  };
  segment.composed = composeHumanSegment(person, segment);
  return {
    view: indexHumanPerformanceView({
      ...state,
      people: [person],
      props: [],
      strikes: [],
    }),
    segment,
    reads,
  };
}

// Solving the action builds the first stage once, however many times its new
// anchors and transition re-run the last stage; the person's film-order
// recomposition after every action settles (`composeHumanPerson`) builds it
// once more. Composing whole segments per anchor and transition builds it on
// every re-run instead.
test("settling an anchored action builds its first composition stage once per pass", async () => {
  const { view, segment, reads } = await carrier();
  reads.count = 0;
  settleHumanSegments(view);
  assert.notEqual(segment.anchors, undefined);
  assert.equal(reads.count, 2);
});

test("reading the settled action builds no composition stage", async () => {
  const { view, segment, reads } = await carrier();
  settleHumanSegments(view);
  reads.count = 0;
  // Repeated, reversed and interleaved reads.
  for (const u of [0, 0.5, 1, 1, 0.5, 0, 0.25, 0.75])
    segment.composed.read(START + u * DURATION);
  for (const u of [1, 0, 0.5]) segment.composed.leaf(START + u * DURATION);
  assert.equal(reads.count, 0);
});
