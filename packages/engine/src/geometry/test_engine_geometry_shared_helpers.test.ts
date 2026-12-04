import {
  AutoMovieEngineLoftAdmissionError,
  AutoMovieEngineLoftChain,
  AutoMovieEngineLoftFrame,
  AutoMovieEngineSolidBody,
  AutoMovieEngineSolidMeshConstraints,
  AutoMovieEngineSolidVector,
  AutoMovieEngineStationHermite,
} from "@automovie/engine";
import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieSolidBody,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * The geometry helpers that other engine code shares.
 *
 * Scenarios:
 *
 * 1. `sum` adds any number of vectors, none giving zero; the distance between
 *    (0, 0, 0) and (2, 3, 6) is 7.
 * 2. A chart edge and its reverse share one key, with the cover turn; a loop
 *    edge's key keeps its turn's magnitude; a vertex pair's key drops order.
 * 3. A chart midpoint of two 1.7e308 coordinates does not overflow.
 * 4. An open chart has one image, 0; on a period of 10, a value of 9 meets an
 *    edge between 0 and 2 at the turns -2, -1 and 0.
 * 5. The horizontal frame's normal is up.
 * 6. A frame's nine numbers read back to the frame.
 * 7. One interpolated component equals that of the whole interpolation.
 * 8. A chain with a top pole is closed at its top only, and its end stations
 *    are its first and last layers'.
 * 9. A face is ended where one of its cycles bounds that end.
 * 10. A refusal throws the admission error with its message.
 */
export function test_engine_geometry_shared_helpers(): void {
  // 1.
  TestValidator.equals(
    "vectors add",
    [
      AutoMovieEngineSolidVector.sum(),
      AutoMovieEngineSolidVector.sum([1, 2, 3], [4, 5, 6], [7, 8, 9]),
    ],
    [
      [0, 0, 0],
      [12, 15, 18],
    ],
  );
  TestValidator.equals(
    "the distance is the norm of the difference",
    AutoMovieEngineSolidVector.distance([0, 0, 0], [2, 3, 6]),
    7,
  );

  // 2.
  TestValidator.equals(
    "an edge's key ignores its direction and keeps its turn",
    [
      AutoMovieEngineSolidMeshConstraints.key({ a: 4, b: 9, turn: 1 }),
      AutoMovieEngineSolidMeshConstraints.key({ a: 9, b: 4, turn: -1 }),
      AutoMovieEngineSolidMeshConstraints.turnKey(5, 5, -2),
      AutoMovieEngineSolidMeshConstraints.turnKey(5, 5, 2),
      AutoMovieEngineSolidMeshConstraints.pairKey(9, 4),
    ],
    ["4/9/1", "4/9/1", "5/5/2", "5/5/2", "4/9"],
  );

  // 3.
  TestValidator.equals(
    "an extreme midpoint stays finite",
    AutoMovieEngineSolidMeshConstraints.midpoint([1.7e308, 0], [1.7e308, 4]),
    [1.7e308, 2],
  );

  // 4.
  TestValidator.equals(
    "an open chart has one image",
    AutoMovieEngineSolidMeshConstraints.images(9, 0, 2, undefined),
    [0],
  );
  TestValidator.equals(
    "a periodic chart has three",
    AutoMovieEngineSolidMeshConstraints.images(9, 0, 2, 10),
    [-2, -1, 0],
  );

  // 5.
  const frame: IAutoMovieLoftSectionFrame =
    AutoMovieEngineLoftFrame.horizontal(5);
  TestValidator.equals(
    "a horizontal frame faces up",
    AutoMovieEngineLoftFrame.normal(frame),
    [0, 1, 0],
  );

  // 6.
  TestValidator.equals(
    "a frame reads back from its numbers",
    AutoMovieEngineStationHermite.unflat(
      AutoMovieEngineStationHermite.flat(frame),
    ),
    frame,
  );

  // 7. At u = 1/2 a cubic over H = 2 weighs the values 1/2 and the slopes 1/4
  // and -1/4: 1/2 * 1 + 1/4 * 4 - 1/4 * 0 + 1/2 * 3.
  TestValidator.equals(
    "one component is the whole interpolation's",
    AutoMovieEngineStationHermite.component(
      { value: [0, 1], slope: [0, 4] },
      { value: [0, 3], slope: [0, 0] },
      [0.5, 0.25, 0, 0, -0.25, 0.5],
      1,
    ),
    3,
  );

  // 8.
  const chain: IAutoMovieLoftChain = {
    layers: [{ y: 2 }, { y: 5 }, { y: 9 }],
    pole: { end: "top" },
  } as unknown as IAutoMovieLoftChain;
  TestValidator.equals(
    "a pole closes its own end",
    [
      AutoMovieEngineLoftChain.closed(chain, "bottom"),
      AutoMovieEngineLoftChain.closed(chain, "top"),
    ],
    [false, true],
  );
  TestValidator.equals(
    "the end stations are the end layers'",
    [
      AutoMovieEngineLoftChain.station(chain, "bottom"),
      AutoMovieEngineLoftChain.station(chain, "top"),
    ],
    [2, 9],
  );

  // 9.
  const body: IAutoMovieSolidBody.IBody = {
    faces: [{ cycles: [{ kind: "start" }] }],
  } as unknown as IAutoMovieSolidBody.IBody;
  TestValidator.equals(
    "a face is ended where a cycle bounds it",
    [
      AutoMovieEngineSolidBody.ended(body, 0, "start"),
      AutoMovieEngineSolidBody.ended(body, 0, "end"),
    ],
    [true, false],
  );

  // 10.
  let refused: unknown;
  try {
    AutoMovieEngineLoftAdmissionError.refuse("no reach");
  } catch (error: unknown) {
    refused = error;
  }
  TestValidator.predicate(
    "a refusal throws the admission error",
    refused instanceof AutoMovieEngineLoftAdmissionError &&
      refused.message === "no reach",
  );
}
