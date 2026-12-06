import type {
  IAutoMovieConstraintViolation,
  IAutoMoviePracticalSurfaceTrack,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import {
  appendPracticalSurfacesArtifact,
} from "./appendPracticalSurfacesArtifact";

test("an authored material cue must resolve to one model part on one placement", (): void => {
  const track: IAutoMoviePracticalSurfaceTrack = {
    node: "speaker",
    part: "lamp",
    keys: [
      { time: 0, material: "dark" },
      { time: 0.5, material: "lit" },
    ],
  };
  const models: NonNullable<
    Parameters<typeof appendPracticalSurfacesArtifact>[4]
  > = [
    {
      id: "radio",
      origin: "generated",
      skeleton: null,
      parts: [{ id: "lamp" }],
      materials: [{ id: "dark" }, { id: "lit" }],
    },
  ];
  const nodes: Parameters<typeof appendPracticalSurfacesArtifact>[1] = [
    { id: "speaker", model: "radio" },
    { id: "spare", model: "radio" },
  ];
  const violations: IAutoMovieConstraintViolation[] = [];
  appendPracticalSurfacesArtifact([track], nodes, 1, violations, models);
  assert.deepEqual(violations, [], "known target and materials");
  appendPracticalSurfacesArtifact(
    [
      track,
      { ...track, keys: [track.keys[0]!, { time: 1, material: "missing" }] },
    ],
    nodes,
    1,
    violations,
    models,
  );
  assert.deepEqual(
    violations.map(({ kind, path }) => [kind, path]),
    [
      ["type", "$input.practicalSurfaces[1].part"],
      ["range", "$input.practicalSurfaces[1].keys[1].time"],
      ["type", "$input.practicalSurfaces[1].keys[1].material"],
    ],
    "duplicate, time and material findings are located",
  );
});
