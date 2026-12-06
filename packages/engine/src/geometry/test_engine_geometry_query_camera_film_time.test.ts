import type {
  IAutoMovieFilmTime,
  IAutoMovieFilmTimeline,
  IAutoMovieFilmTimelineSegment,
  IAutoMovieGeometryQuery,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { cameraGeometryQueryFixture } from "../../../../tooling/test-runner/src/support/engine/cameraGeometryQueryFixture";
import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

const { camera, shot: look, measure: measureCameraGeometry } =
  cameraGeometryQueryFixture;

function segment(
  props: Pick<
    IAutoMovieFilmTimelineSegment,
    | "shot"
    | "sourceInFrame"
    | "startFrame"
    | "endFrame"
    | "transitionIn"
    | "transitionOut"
  >,
): IAutoMovieFilmTimelineSegment {
  return {
    ...props,
    sourceOutFrame: props.sourceInFrame + props.endFrame - props.startFrame,
    headHandleFrames: 0,
    tailHandleFrames: 0,
  };
}

/** Shot a plays frames 0 to 24; shot b dissolves in over a's last six frames. */
function timeline(
  segments: IAutoMovieFilmTimelineSegment[],
): Pick<IAutoMovieFilmTimeline, "id" | "fps" | "totalFrames" | "segments"> {
  return {
    id: "film",
    fps: 24,
    totalFrames: 48,
    segments,
  };
}

const OPENING: IAutoMovieFilmTimelineSegment = segment({
  shot: "a",
  sourceInFrame: 0,
  startFrame: 0,
  endFrame: 24,
  transitionIn: { kind: "cut" },
  transitionOut: { kind: "dissolve", durationFrames: 6 },
});
const CLOSING: IAutoMovieFilmTimelineSegment = segment({
  shot: "b",
  sourceInFrame: 12,
  startFrame: 18,
  endFrame: 48,
  transitionIn: { kind: "dissolve", durationFrames: 6 },
  transitionOut: { kind: "cut" },
});

/**
 * Camera and film-time queries report hand-computable projection and frame
 * facts, and refuse what they cannot place.
 *
 * With the camera at the origin looking down -Z, a 90 degree field of view and
 * a two-to-one frame, a root five metres ahead on the axis projects to the
 * centre, one fifteen metres to the right projects at 1.5 across and is out of
 * frame, one five metres behind has negative depth, and one two hundred metres
 * ahead is past the far plane. The film timeline is two segments whose dissolve
 * overlaps frames 18 to 23; the later segment owns an overlapped frame.
 *
 * Scenarios:
 *
 * 1. Five subjects, one of them absent, resolve four roots: two inside the depth
 *    range, one of those inside the frame, and a least margin of -0.5 from the
 *    wide root; occlusion is reported as not measured.
 * 2. Only absent subjects resolve no roots and report a margin of -1.
 * 3. A camera query refuses an absent shot, an absent contract, a time outside the
 *    shot, an empty or repeated subject list, an absent camera, and a
 *    production without a frame format.
 * 4. Frame 20, inside the dissolve, belongs to shot b at source frame 14; half a
 *    second is frame 12 of shot a; frame 47 is shot b's source frame 41.
 * 5. A film time off the frame grid, before the first frame, at or past the last,
 *    or too large to be an exact frame is refused; a frame no segment covers is
 *    refused; and a film-time query without a timeline is refused.
 * 6. The earlier untagged second selector, half a second, resolves the same frame
 *    12.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the actual geometry dispatcher over authored compiled roots/camera and timeline segments, observing projection counts/margins, explicit unmeasured occlusion, latest overlap ownership and correction-bearing query refusals.
 * @evidence contracts/development/testing.md#independent-expectations A 90-degree vertical pinhole lens, aspect two and literal root positions determine the projection oracle; literal half-open segment intervals and source offsets determine film/source frames independently of the query. Existing tolerances cover derived projection/seconds, while directly carried floating fields retain zero-tolerance comparisons.
 * @evidence contracts/development/common.md#meaningful-documentation Mixed present and absent subjects exercise camera margin, including an empty resolved set. Dissolve frame selection and invalid or off-grid times exercise the film clock.
 */
export function test_engine_geometry_query_camera_film_time(): void {
  const framed: ReturnType<typeof measure> = measure({
    request: camera(["front", "wide", "behind", "distant", "absent"]),
  });
  const nothing: ReturnType<typeof measure> = measure({
    request: camera(["absent"]),
  });
  TestValidator.equals(
    "a camera query counts projected subject roots by hand geometry",
    namedFacts([
      [
        "requested",
        (): boolean =>
          framed.requestedSubjects === 5 && framed.missingSubjects === 1,
      ],
      ["resolved", (): boolean => framed.resolvedSubjectRootPoints === 4],
      [
        "inDepth",
        (): boolean =>
          framed.inDepthRangeRootPoints === 2 &&
          framed.clippedOrBehindRootPoints === 2,
      ],
      [
        "inFrame",
        (): boolean =>
          framed.inFrameRootPoints === 1 && framed.outsideFrameRootPoints === 1,
      ],
      [
        "margin",
        (): boolean =>
          nclose(framed.minimumRootPointMargin as number, -0.5, 1e-12),
      ],
      [
        "occlusion",
        (): boolean =>
          nclose(framed.maxAllowedOcclusionRatio as number, 0.25, 0) &&
          framed.occlusionMeasured === false,
      ],
      ["time", (): boolean => nclose(framed.sampledTime as number, 1, 0)],
      [
        "noRoots",
        (): boolean =>
          nothing.resolvedSubjectRootPoints === 0 &&
          nclose(nothing.minimumRootPointMargin as number, -1, 0),
      ],
    ]),
    {
      requested: true,
      resolved: true,
      inDepth: true,
      inFrame: true,
      margin: true,
      occlusion: true,
      time: true,
      noRoots: true,
    },
  );

  TestValidator.equals(
    "a camera query refuses what it cannot project",
    namedFacts([
      [
        "absentShot",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> =>
              measure({ request: camera(["front"], 1, "gone") }),
            'Shot "gone" is not current compiled output',
          ),
      ],
      [
        "absentContract",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> =>
              measure({ request: camera(["front"]), contracts: new Map() }),
            'Shot "look" is not current compiled output',
          ),
      ],
      [
        "late",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> =>
              measure({ request: camera(["front"], 5) }),
            'Camera sample time 5 is outside shot "look" duration 0..4',
          ),
      ],
      [
        "early",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> =>
              measure({ request: camera(["front"], -1) }),
            "Camera sample time -1 is outside",
          ),
      ],
      [
        "empty",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> => measure({ request: camera([]) }),
            "non-empty list of unique compiled scene-node ids",
          ),
      ],
      [
        "repeated",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> =>
              measure({ request: camera(["front", "front"]) }),
            "non-empty list of unique compiled scene-node ids",
          ),
      ],
      [
        "absentCamera",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> =>
              measure({
                request: camera(["front"]),
                compiled: new Map([["look", look("gone")]]),
              }),
            'Shot "look" references missing camera "gone"',
          ),
      ],
      [
        "noProduction",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> =>
              measure({ request: camera(["front"]), production: null }),
            "requires current production frame format",
          ),
      ],
    ]),
    {
      absentShot: true,
      absentContract: true,
      late: true,
      early: true,
      empty: true,
      repeated: true,
      absentCamera: true,
      noProduction: true,
    },
  );

  const dissolve: ReturnType<typeof measure> = measure({
    request: at({ type: "frame", frame: 20 }),
  });
  const halfSecond: ReturnType<typeof measure> = measure({
    request: at({ type: "seconds", seconds: 0.5 }),
  });
  const last: ReturnType<typeof measure> = measure({
    request: at({ type: "frame", frame: 47 }),
  });
  TestValidator.equals(
    "a film time resolves to the segment that owns its frame",
    namedFacts([
      [
        "dissolveShot",
        (): boolean =>
          dissolve.shot === "b" &&
          dissolve.globalFrame === 20 &&
          dissolve.film === "film",
      ],
      [
        "dissolveSource",
        (): boolean =>
          dissolve.sourceFrame === 14 &&
          nclose(dissolve.shotTime as number, 14 / 24, 1e-12),
      ],
      [
        "dissolveTime",
        (): boolean => nclose(dissolve.globalTime as number, 20 / 24, 1e-12),
      ],
      [
        "dissolveTransitions",
        (): boolean =>
          dissolve.transitionIn === "dissolve" &&
          dissolve.transitionOut === "cut",
      ],
      [
        "halfSecond",
        (): boolean =>
          halfSecond.shot === "a" &&
          halfSecond.globalFrame === 12 &&
          halfSecond.sourceFrame === 12,
      ],
      [
        "halfSecondTransitions",
        (): boolean =>
          halfSecond.transitionIn === "cut" &&
          halfSecond.transitionOut === "dissolve",
      ],
      ["last", (): boolean => last.shot === "b" && last.sourceFrame === 41],
    ]),
    {
      dissolveShot: true,
      dissolveSource: true,
      dissolveTime: true,
      dissolveTransitions: true,
      halfSecond: true,
      halfSecondTransitions: true,
      last: true,
    },
  );

  const unresolved: string =
    "Film-global time does not resolve to one current frame in 0..47";
  TestValidator.equals(
    "a film time that names no current frame is refused",
    namedFacts([
      [
        "offGrid",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> =>
              measure({ request: at({ type: "frame", frame: 1.5 }) }),
            unresolved,
          ),
      ],
      [
        "offGridSeconds",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> =>
              measure({ request: at({ type: "seconds", seconds: 1 / 48 }) }),
            unresolved,
          ),
      ],
      [
        "beforeFirst",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> =>
              measure({ request: at({ type: "frame", frame: -1 }) }),
            unresolved,
          ),
      ],
      [
        "pastLast",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> =>
              measure({ request: at({ type: "frame", frame: 48 }) }),
            unresolved,
          ),
      ],
      [
        "notExact",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> =>
              measure({ request: at({ type: "frame", frame: 2 ** 60 }) }),
            unresolved,
          ),
      ],
      [
        "uncovered",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> =>
              measure({
                request: at({ type: "frame", frame: 30 }),
                timeline: timeline([OPENING]),
              }),
            "Film-global frame 30 has no owning video segment",
          ),
      ],
      [
        "noTimeline",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof measure> =>
              measure({
                request: at({ type: "frame", frame: 0 }),
                timeline: null,
              }),
            "Film-time measurement requires the canonical film timeline of the current compile",
          ),
      ],
    ]),
    {
      offGrid: true,
      offGridSeconds: true,
      beforeFirst: true,
      pastLast: true,
      notExact: true,
      uncovered: true,
      noTimeline: true,
    },
  );

  const legacy: unknown = { seconds: 0.5 };
  TestValidator.equals(
    "an old second selector resolves the same frame",
    measure({ request: at(legacy as IAutoMovieFilmTime) }).globalFrame,
    12,
  );
}

function measure(
  props: Parameters<typeof measureCameraGeometry>[0],
): ReturnType<typeof measureCameraGeometry> {
  return measureCameraGeometry({
    ...props,
    timeline:
      props.timeline === undefined
        ? timeline([OPENING, CLOSING])
        : props.timeline,
  });
}

function at(value: IAutoMovieFilmTime): IAutoMovieGeometryQuery {
  return {
    query: "film-time",
    at: value,
  };
}
